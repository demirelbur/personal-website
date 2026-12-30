"""Exercise the complete-answer contract and safe output diagnostics."""
import json
import logging
from unittest.mock import patch

import httpx
import pytest
from pydantic_ai import ModelRetry
from pydantic_ai.exceptions import UnexpectedModelBehavior
from pydantic_ai.messages import ModelResponse, ToolCallPart
from pydantic_ai.models.function import FunctionModel
from pydantic_ai.providers.openrouter import OpenRouterProvider

from api import ask

QUESTION = "What projects has Burak worked on? Briefly summarize each and cite your sources."


def project_claims(records):
    return [{"text": f"{r.title}: {r.content.split('. ', 1)[0]}.",
             "evidence": [{"source_id": r.id, "passage_id": "p1"}]} for r in records]


@pytest.mark.asyncio
@pytest.mark.parametrize("first_error", [None, "incomplete_project_overview", "unknown_passage"])
async def test_real_provider_requests_one_output_and_recovers_invalid_references(monkeypatch, first_error, caplog):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-placeholder-no-network")
    records = ask.project_overview_records(QUESTION, ask.RECORDS, 6)
    requests = []

    async def completion(request):
        body = json.loads(request.content)
        requests.append(body)
        assert body["parallel_tool_calls"] is False
        schema = json.dumps(body["tools"][0]["function"]["parameters"])
        assert '"passage_id"' in schema
        assert '"quote"' not in schema
        claims = project_claims(records)
        if len(requests) == 1:
            if first_error == "incomplete_project_overview":
                claims = claims[:1]
            elif first_error == "unknown_passage":
                claims[0]["evidence"][0]["passage_id"] = "p999"
        return httpx.Response(200, json={
            "id": "test-completion", "created": 0, "object": "chat.completion", "model": body["model"], "provider": "OpenAI",
            "choices": [{"index": 0, "finish_reason": "tool_calls", "message": {
                "role": "assistant", "content": None, "tool_calls": [{"id": "result", "type": "function", "function": {
                    "name": body["tools"][0]["function"]["name"], "arguments": json.dumps({"claims": claims})}}]}}],
        })

    async with httpx.AsyncClient(transport=httpx.MockTransport(completion)) as client:
        provider = OpenRouterProvider(api_key="test-placeholder-no-network", http_client=client)
        with patch.object(ask, "OpenRouterProvider", return_value=provider):
            result = await ask.ask_agent(QUESTION, ask.build_context(records), records)
    assert len(result.claims) == len(records) == 4
    assert [claim.evidence[0].quote for claim in result.claims] == [r.content for r in records]
    assert len(requests) == (2 if first_error else 1)
    if first_error:
        assert first_error in caplog.text
        correction = json.dumps(requests[-1]["messages"])
        assert ("Missing source IDs" if first_error == "incomplete_project_overview" else "Each passage_id") in correction
    event = next(json.loads(record.message) for record in caplog.records
                 if record.name == "ask-ai" and json.loads(record.message)["event"] == "model_output")
    assert event["output_call_counts"] == [1] * len(requests)


@pytest.mark.parametrize("abstain", [False, True])
def test_catalog_validation_rejects_partial_answers_and_false_abstention(abstain):
    records = ask.project_overview_records(QUESTION, ask.RECORDS, 6)
    output = ask.GroundedAnswer(insufficient_evidence=True) if abstain else ask.resolve_answer(
        ask.ReferencedAnswer.model_validate({"claims": project_claims(records[:1])}), records)
    with pytest.raises(ModelRetry):
        ask.validate_grounded_answer(output, records, required_source_ids={r.id for r in records})
    # Completeness is only required for the unqualified catalog question.
    assert ask.validate_grounded_answer(output, records) == output


@pytest.mark.asyncio
async def test_parallel_partial_outputs_cannot_silently_return_the_first_project(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-placeholder-no-network")
    records = ask.project_overview_records(QUESTION, ask.RECORDS, 6)

    async def model(messages, info):
        return ModelResponse(parts=[ToolCallPart(info.output_tools[0].name, {"claims": [claim]}, tool_call_id=str(i))
                                    for i, claim in enumerate(project_claims(records))])

    agent = ask.create_agent(records, require_all_projects=True)
    with agent.override(model=FunctionModel(model)), pytest.raises(UnexpectedModelBehavior):
        await agent.run(QUESTION)


@pytest.mark.asyncio
async def test_invalid_schema_logs_codes_without_model_or_question_content(monkeypatch, caplog):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-placeholder-no-network")
    records = ask.project_overview_records(QUESTION, ask.RECORDS, 6)
    secret = "PRIVATE-OUTPUT-NEVER-LOG-THIS"

    async def model(messages, info):
        return ModelResponse(parts=[ToolCallPart(info.output_tools[0].name, {"claims": [{
            "text": secret * 100, "evidence": [{"source_id": records[0].id, "passage_id": "p1"}]}]})])

    agent = ask.create_agent(records)
    with agent.override(model=FunctionModel(model)), patch.object(ask, "create_agent", return_value=agent):
        with pytest.raises(UnexpectedModelBehavior):
            await ask.ask_agent(QUESTION, ask.build_context(records), records)
    events = [json.loads(record.message) for record in caplog.records if record.name == "ask-ai"]
    output = next(event for event in events if event["event"] == "model_output")
    assert output["schema_errors"] == [{"type": "string_too_long", "loc": ["claims", 0, "text"]}]
    assert output["response_count"] == 2
    assert secret not in caplog.text
    assert QUESTION not in caplog.text
    assert all(record.content not in caplog.text for record in records)


def test_diagnostics_survive_a_preconfigured_server_root_logger(caplog):
    caplog.handler.setLevel(logging.NOTSET)
    with patch.object(logging.getLogger(), "level", logging.ERROR):
        ask.log_event("diagnostic_test", runtime_versions=ask.RUNTIME_VERSIONS)
    event = next(json.loads(record.message) for record in caplog.records if record.name == "ask-ai")
    assert event["event"] == "diagnostic_test"
    assert set(event["runtime_versions"]) == {"pydantic-ai-slim", "pydantic", "openai"}
