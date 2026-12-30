"""Evidence boundaries, fallback behavior, and the fixed retrieval evaluation set."""
import json
from pathlib import Path
from unittest.mock import AsyncMock, patch
from urllib.parse import urlparse

import pytest
from pydantic_ai import ModelRetry
from pydantic_ai.messages import ModelResponse, ToolCallPart, RetryPromptPart
from pydantic_ai.models.function import FunctionModel

from api import ask

CASES = json.loads((Path(__file__).parents[2] / "evals/knowledge/questions.json").read_text())
RECORD = ask.SearchRecord(id="example", title="Example", section="Projects", url="/projects/example",
                          content="The newer pgvector version is still local development.")


def grounded(source_id=RECORD.id, quote=RECORD.content):
    return ask.GroundedAnswer.model_validate({"claims": [{"text": "The newer version is local development.",
        "evidence": [{"source_id": source_id, "quote": quote}]}]})


@pytest.mark.parametrize("question", [
    "What kind of reinforcement learning work has Burak done?",
    "What is Burak's research about?",
    "What projects has Burak worked on?",
    "What is Burak's experience in AI-native networks?",
])
def test_suggested_questions_retrieve_work_evidence(question):
    context, included = ask.select_context(ask.lexical_search(question, ask.RECORDS, top_k=6))
    assert included
    assert any(urlparse(record.url).path in {"/", "/about", "/research"} or "/projects/" in record.url for record in included)
    if "projects" in question:
        assert any(record.section == "Projects" for record in included)
    assert "reinforcement" in context.casefold() or "research" in context.casefold()


@pytest.mark.parametrize("case", CASES, ids=lambda case: case["id"])
def test_fixed_retrieval_cases(case):
    results = ask.lexical_search(case["question"], ask.RECORDS, top_k=6)
    context, included = ask.select_context(results)
    if not case["answerable"]:
        assert results == []
        return
    matches = [any(urlparse(record.url).path == source["url"] and
                   (not source.get("title") or record.title == source["title"])
                   for record in included) for source in case["sources"]]
    assert all(matches) if case.get("requireAllSources") else any(matches)
    assert all(any(fact.casefold() in context.casefold() for fact in alternatives)
               for alternatives in case["facts"])


def test_context_budget_omits_whole_records_and_does_not_authorize_omitted_ids():
    huge = RECORD.model_copy(update={"id": "too-big", "content": "x" * 10000})
    context, included = ask.select_context([huge, RECORD], max_chars=1200)
    assert len(context) <= 1200
    assert [entry["id"] for entry in json.loads(context)] == [RECORD.id]
    with pytest.raises(ModelRetry):
        ask.validate_grounded_answer(grounded(source_id="too-big"), included)


@pytest.mark.parametrize("output", [grounded(source_id="invented"), grounded(quote="The version is already deployed."),
    ask.GroundedAnswer(), ask.GroundedAnswer(insufficient_evidence=True, claims=grounded().claims)])
def test_invalid_or_invented_evidence_requires_a_retry(output):
    with pytest.raises(ModelRetry):
        ask.validate_grounded_answer(output, [RECORD])


def test_current_review_and_freshness_are_independent():
    record = RECORD.model_copy(update={"generatedAt": "2026-12-30", "verified": [{"by": "human:editor", "at": "2026-01-01"}]})
    assert ask.review_state(record)["tier"] == "unverified"
    record.verified.append({"by": "human:editor", "at": "2026-12-30"})
    record.staleAfter = "2020-01-01"
    assert ask.review_state(record) == {"tier": "human-reviewed", "freshness": "review overdue"}


@pytest.mark.asyncio
async def test_no_evidence_does_not_call_the_answer_model():
    with patch("api.ask.retrieve_records", new_callable=AsyncMock, return_value=[]), patch("api.ask.ask_agent", new_callable=AsyncMock) as model:
        response = await ask.answer_question("Unrelated question")
    assert response.answer == ask.ABSTENTION
    assert response.sources == []
    model.assert_not_called()


@pytest.mark.asyncio
async def test_sources_include_only_cited_records():
    other = RECORD.model_copy(update={"id": "uncited", "title": "Uncited", "url": "/other"})
    with patch("api.ask.retrieve_records", new_callable=AsyncMock, return_value=[other, RECORD]), patch("api.ask.ask_agent", new_callable=AsyncMock, return_value=grounded()):
        response = await ask.answer_question("Release status?")
    assert [source.title for source in response.sources] == [RECORD.title]
    assert response.sources[0].excerpt == RECORD.content


@pytest.mark.asyncio
async def test_agent_retries_invalid_evidence_with_installed_pydantic_ai(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-placeholder-no-network")
    attempts = []

    async def model(messages, info):
        attempts.append(messages)
        output = {"claims": [{"text": "The newer version is local development.", "evidence": [
            {"source_id": "invented" if len(attempts) == 1 else RECORD.id, "passage_id": "p1"}]}]}
        return ModelResponse(parts=[ToolCallPart(info.output_tools[0].name, output)])

    agent = ask.create_agent([RECORD])
    with agent.override(model=FunctionModel(model)):
        result = await agent.run("What is the release status?")
    assert ask.resolve_answer(result.output, [RECORD]) == grounded()
    assert len(attempts) == 2
    assert any(isinstance(part, RetryPromptPart) for message in attempts[-1] for part in message.parts)


@pytest.mark.asyncio
async def test_semantic_cutoff_and_keyword_fallback(monkeypatch):
    monkeypatch.setenv("ASK_MIN_SIMILARITY", "0.4")
    with patch("api.ask.EMBEDDINGS", {RECORD.id: [0, 1]}), patch("api.ask.embed_text", new_callable=AsyncMock, return_value=[1, 0]):
        assert await ask.semantic_search("irrelevant", [RECORD]) == []
    with patch("api.ask.semantic_search", new_callable=AsyncMock, return_value=None), patch("api.ask.lexical_search", return_value=[RECORD]):
        assert await ask.retrieve_records("local version") == [RECORD]


@pytest.mark.asyncio
async def test_rank_fusion_prefers_agreement_without_duplicating_passages():
    other = RECORD.model_copy(update={"id": "other", "conceptId": "other"})
    with patch("api.ask.semantic_search", new_callable=AsyncMock, return_value=[RECORD]), patch("api.ask.lexical_search", return_value=[other, RECORD]):
        assert await ask.retrieve_records("release") == [RECORD, other]
