"""Exercise failures against the actual endpoint without paid provider calls."""
import asyncio
import json
import logging
from contextlib import asynccontextmanager
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import httpx
import pytest
from pydantic_ai import ModelRetry
from pydantic_ai.exceptions import ModelHTTPError, UnexpectedModelBehavior
from pydantic_ai.messages import ModelResponse, ToolCallPart
from pydantic_ai.models.function import FunctionModel
from pydantic_ai.providers.openrouter import OpenRouterProvider

from api import ask

RECORD = ask.SearchRecord(id="cinemind-release", title="CineMind", section="Projects",
    url="https://burakdemirel.dev/projects/cinemind", conceptId="projects/cinemind",
    content="The next pgvector version is still in local development.", knowledgeUrl="/knowledge/projects/cinemind.md")
QUESTION = "Is CineMind's pgvector version deployed?"


@pytest.fixture(autouse=True)
def reset_limits():
    ask._memory_store.clear()


async def post(question=QUESTION):
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=ask.app), base_url="http://test") as client:
        return await client.post("/api/ask", json={"question": question})


def supported():
    return ask.GroundedAnswer(claims=[ask.SupportedClaim(text="The next version remains in local development.",
        evidence=[ask.Evidence(source_id=RECORD.id, quote=RECORD.content)])])


@pytest.mark.asyncio
@pytest.mark.parametrize("error", [TimeoutError(), ModelHTTPError(503, "test", {"secret": "private provider body"}),
    UnexpectedModelBehavior("invalid output with private model data"), ModelRetry("invalid quote"),
    ask.ConfigurationError("credential details must not leak")])
async def test_generation_failure_returns_real_sources_instead_of_an_answer(error, caplog):
    caplog.set_level(logging.INFO, logger="ask-ai")
    with patch.object(ask, "retrieve_records", AsyncMock(return_value=[RECORD])), patch.object(ask, "ask_agent", AsyncMock(side_effect=error)):
        response = await post()
    assert response.status_code == 200
    body = response.json()
    assert body["mode"] == "sources_only"
    assert body["parts"] == []
    assert body["answer"] != ask.ABSTENTION
    assert body["sources"][0]["excerpt"] == RECORD.content
    assert body["sources"][0]["knowledge_url"] == RECORD.knowledgeUrl
    assert "private provider body" not in response.text + caplog.text
    assert "private model data" not in response.text + caplog.text
    assert "credential details" not in response.text + caplog.text
    events = [json.loads(r.message) for r in caplog.records if r.name == "ask-ai"]
    assert {e["request_id"] for e in events} == {response.headers["x-request-id"]}
    assert all(QUESTION not in r.message for r in caplog.records)
    final = next(e for e in events if e["event"] == "request_completed")
    assert final["mode"] == "sources_only"
    assert {"retrieval", "generation", "context", "rate_limit"} <= final["timings_ms"].keys()
    assert body["request_id"] == response.headers["x-request-id"]
    assert response.headers["cache-control"] == "no-store"


@pytest.mark.asyncio
async def test_invalid_claims_are_not_leaked_when_falling_back():
    output = supported()
    output.claims[0].text = "Invented deployment claim"
    output.claims[0].evidence[0].quote = "Invented source quotation"
    with patch.object(ask, "retrieve_records", AsyncMock(return_value=[RECORD])), patch.object(ask, "ask_agent", AsyncMock(return_value=output)):
        response = await post()
    assert response.json()["mode"] == "sources_only"
    assert "Invented" not in response.text


@pytest.mark.asyncio
@pytest.mark.parametrize("reference", [{"source_id": "invented", "passage_id": "p1"},
                                      {"source_id": RECORD.id, "passage_id": "p999"}])
async def test_exhausted_real_pydantic_evidence_retries_degrade_to_sources(monkeypatch, caplog, reference):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-placeholder-no-network")
    attempts = []

    async def invalid_model(messages, info):
        attempts.append(messages)
        output = {"claims": [{"text": "The next version remains in local development.", "evidence": [reference]}]}
        return ModelResponse(parts=[ToolCallPart(info.output_tools[0].name, output)])

    agent = ask.create_agent([RECORD])
    with agent.override(model=FunctionModel(invalid_model)), patch.object(ask, "create_agent", return_value=agent), patch.object(ask, "retrieve_records", AsyncMock(return_value=[RECORD])):
        response = await post()
    assert len(attempts) == 2
    assert response.json()["mode"] == "sources_only"
    assert "invalid_model_output" in caplog.text


@pytest.mark.asyncio
@pytest.mark.parametrize("during_generation", [True, False])
async def test_overall_deadline_cancels_work_and_uses_only_available_evidence(monkeypatch, during_generation):
    monkeypatch.setattr(ask, "REQUEST_TIMEOUT", 0.02)
    cancelled = asyncio.Event()

    async def slow(*args):
        try:
            await asyncio.sleep(10)
        finally:
            cancelled.set()

    with patch.object(ask, "retrieve_records", AsyncMock(return_value=[RECORD]) if during_generation else slow), patch.object(ask, "ask_agent", slow):
        response = await post()
    assert cancelled.is_set()
    if during_generation:
        assert response.status_code == 200
        assert response.json()["mode"] == "sources_only"
    else:
        assert response.status_code == 504
        assert response.json()["code"] == "timeout"
        assert ask.ABSTENTION not in response.text


@pytest.mark.asyncio
async def test_retrieval_error_is_unavailability_not_no_evidence():
    with patch.object(ask, "retrieve_records", AsyncMock(side_effect=RuntimeError("private error"))):
        response = await post()
    assert response.status_code == 503
    assert "temporarily unavailable" in response.json()["detail"]
    assert ask.ABSTENTION not in response.text


@pytest.mark.asyncio
async def test_failed_semantic_lookup_without_keyword_hits_is_not_an_abstention():
    with patch.object(ask, "EMBEDDINGS", {RECORD.id: [1, 0]}), patch.object(ask, "lexical_search", return_value=[]), patch.object(ask, "semantic_search", AsyncMock(return_value=None)):
        response = await post()
    assert response.status_code == 503


@pytest.mark.asyncio
async def test_empty_successful_retrieval_does_not_invoke_model():
    with patch.object(ask, "retrieve_records", AsyncMock(return_value=[])), patch.object(ask, "ask_agent", AsyncMock()) as agent:
        response = await post("Will it rain tomorrow?")
    assert response.json()["mode"] == "no_evidence"
    assert response.json()["sources"] == []
    agent.assert_not_called()


@pytest.mark.asyncio
async def test_context_overflow_returns_retrieved_sources_instead_of_false_abstention():
    with patch.object(ask, "retrieve_records", AsyncMock(return_value=[RECORD])), patch.object(ask, "select_context", return_value=("[]", [])), patch.object(ask, "ask_agent", AsyncMock()) as agent:
        response = await post()
    assert response.json()["mode"] == "sources_only"
    assert response.json()["sources"][0]["excerpt"] == RECORD.content
    agent.assert_not_called()


@asynccontextmanager
async def fake_agent_context(agent):
    yield agent


@pytest.mark.asyncio
@pytest.mark.parametrize("status,expected_calls", [(503, 2), (401, 1), (429, 1)])
async def test_provider_retries_are_bounded_and_only_for_transient_failures(status, expected_calls):
    run = AsyncMock(side_effect=ModelHTTPError(status, "test", "private body"))
    with patch.object(ask, "create_agent", side_effect=lambda _, **kwargs: fake_agent_context(SimpleNamespace(run=run))):
        with pytest.raises(ModelHTTPError):
            await ask.ask_agent(QUESTION, "context", [RECORD])
    assert run.await_count == expected_calls


@pytest.mark.asyncio
async def test_provider_retry_can_recover():
    output = ask.ReferencedAnswer.model_validate({"claims": [{"text": supported().claims[0].text,
        "evidence": [{"source_id": RECORD.id, "passage_id": "p1"}]}]})
    run = AsyncMock(side_effect=[ModelHTTPError(503, "test"), SimpleNamespace(output=output)])
    with patch.object(ask, "create_agent", side_effect=lambda _, **kwargs: fake_agent_context(SimpleNamespace(run=run))):
        assert await ask.ask_agent(QUESTION, "context", [RECORD]) == supported()
    assert run.await_count == 2


@pytest.mark.asyncio
async def test_real_provider_transport_does_not_stack_sdk_retries(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-placeholder-no-network")
    requests = []

    async def unavailable(request):
        requests.append(request)
        return httpx.Response(503, json={"error": {"message": "test provider outage"}})

    async with httpx.AsyncClient(transport=httpx.MockTransport(unavailable)) as client:
        provider = OpenRouterProvider(api_key="test-placeholder-no-network", http_client=client)
        with patch.object(ask, "OpenRouterProvider", return_value=provider):
            with pytest.raises(ModelHTTPError):
                await ask.ask_agent(QUESTION, "context", [RECORD])
    assert len(requests) == 2


@pytest.mark.asyncio
async def test_generation_deadline_covers_retry_and_cleanup(monkeypatch):
    monkeypatch.setattr(ask, "GENERATION_TIMEOUT", 0.02)
    cancelled = asyncio.Event()

    async def slow_run(*args, **kwargs):
        try:
            await asyncio.sleep(10)
        finally:
            cancelled.set()

    with patch.object(ask, "create_agent", side_effect=lambda _, **kwargs: fake_agent_context(SimpleNamespace(run=slow_run))):
        with pytest.raises(TimeoutError):
            await ask.ask_agent(QUESTION, "context", [RECORD])
    assert cancelled.is_set()


def test_fallback_deduplicates_concepts_and_keeps_excerpts_verbatim():
    more = [RECORD.model_copy(update={"id": str(i), "title": str(i), "conceptId": str(i), "content": "pgvector " * 100}) for i in range(5)]
    response = ask.source_fallback(QUESTION, [RECORD, RECORD, *more])
    assert len(response.sources) == 3
    assert len({s.title for s in response.sources}) == 3
    for source in response.sources:
        assert len(source.excerpt) <= 600
        assert any(source.excerpt in r.content for r in [RECORD, *more])


@pytest.mark.asyncio
async def test_failed_distributed_rate_limit_uses_local_limit(monkeypatch):
    monkeypatch.setattr(ask, "_UPSTASH_URL", "https://unused.test")
    monkeypatch.setattr(ask, "_UPSTASH_TOKEN", "test")
    with patch.object(ask, "_check_rate_limit_upstash", AsyncMock(return_value=None)):
        assert all([not await ask.check_rate_limit("test") for _ in range(ask._RATE_LIMIT)])
        assert await ask.check_rate_limit("test")


@pytest.mark.asyncio
async def test_validation_errors_also_have_a_request_id():
    response = await post("")
    assert response.status_code == 422
    assert len(response.headers["x-request-id"]) == 32


@pytest.mark.asyncio
async def test_concurrent_requests_keep_evidence_and_diagnostics_separate():
    async def retrieve(question):
        await asyncio.sleep(0)
        return [RECORD.model_copy(update={"id": question, "title": question, "content": f"Original content for {question}."})]

    with patch.object(ask, "retrieve_records", side_effect=retrieve), patch.object(ask, "ask_agent", AsyncMock(side_effect=TimeoutError)):
        first, second = await asyncio.gather(post("first"), post("second"))
    assert first.headers["x-request-id"] != second.headers["x-request-id"]
    assert first.json()["sources"][0]["title"] == "first"
    assert second.json()["sources"][0]["title"] == "second"
