"""Regression coverage for broad project questions and answer-format requests."""
import json
from unittest.mock import AsyncMock, patch

import httpx
import pytest
from pydantic_ai import ModelRetry
from pydantic_ai.messages import ModelResponse, ToolCallPart
from pydantic_ai.models.function import FunctionModel

from api import ask

QUESTION = "What projects has Burak worked on? Briefly summarize each and cite your sources."
PROJECTS = {"projects/agentic-ai-networks", "projects/distributed-rl-training",
            "projects/ai-native-link-adaptation", "projects/cinemind"}


@pytest.mark.parametrize("question", [
    QUESTION,
    "What projects has Burak worked on?",
    "Give me an overview of Burak's projects with citations.",
    "Please list all projects and include sources.",
    "Briefly describe Burak's portfolio.",
])
def test_project_overview_context_covers_every_project(question):
    records = ask.lexical_search(question, ask.RECORDS, top_k=6)
    context, included = ask.select_context(records)
    assert len(included) == len(PROJECTS)
    assert {r.conceptId for r in included} == PROJECTS
    assert len(context) <= 10000
    original = {r.id: r for r in ask.RECORDS}
    for record in included:
        assert record.heading.startswith("Overview")
        assert 12 <= len(record.content) <= 600
        assert record.content in original[record.id].content
        assert record.url == original[record.id].url
        assert record.deploymentStatus == original[record.id].deploymentStatus
    assert "local development" in context  # CineMind's deployment qualifier survives.


@pytest.mark.parametrize("question", [
    "Which projects use pgvector?",
    "What projects did Burak work on at Scania?",
    "What projects did Burak build in 2026?",
    "What projects use quantum teleportation?",
    "What are the data sources for the CineMind project?",
])
def test_qualified_questions_do_not_receive_the_whole_project_catalog(question):
    assert ask.project_overview_records(question, ask.RECORDS, top_k=6) is None


def test_overview_excludes_retired_records_and_duplicate_chunks():
    record = next(r for r in ask.RECORDS if r.id == "project-cinemind")
    retired = record.model_copy(update={"id": "retired", "conceptId": "retired", "lifecycleStatus": "deprecated"})
    duplicate = record.model_copy(update={"id": "duplicate"})
    results = ask.lexical_search(QUESTION, [retired, record, duplicate])
    assert [r.id for r in results] == [record.id]


@pytest.mark.parametrize("base", [
    "How are actors, replay memory, and learners organized in the distributed RL project?",
    "Where did Burak complete his PhD and in what subject?",
    "What are the data sources for CineMind?",
    "What projects use quantum teleportation?",
    "What is Burak's private mobile phone number?",
])
def test_citation_requests_do_not_change_keyword_results(base):
    baseline = ask.lexical_search(base, ask.RECORDS, top_k=6)
    formatted = ask.lexical_search(f"{base} Briefly summarize and cite your sources.", ask.RECORDS, top_k=6)
    assert [r.id for r in formatted] == [r.id for r in baseline]


@pytest.mark.asyncio
async def test_overview_skips_embeddings_and_preserves_catalog_coverage():
    with patch("api.ask.semantic_search", new_callable=AsyncMock) as semantic:
        records = await ask.retrieve_records(QUESTION)
    semantic.assert_not_called()
    assert {r.conceptId for r in records} == PROJECTS


@pytest.mark.asyncio
async def test_project_overview_endpoint_with_real_structured_output_validation(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-placeholder-no-network")
    make_agent = ask.create_agent
    contexts = []

    def create_agent(records, **kwargs):
        agent = make_agent(records, **kwargs)

        async def model(messages, info):
            # Inspect the actual context reaching the installed Pydantic AI agent.
            prompt = next(part.content for message in reversed(messages) for part in message.parts
                          if getattr(part, "part_kind", None) == "user-prompt")
            context = json.loads(prompt.split("Website records (JSON data):\n", 1)[1].split("\n\nQuestion:", 1)[0])
            contexts.append(context)
            assert {entry["id"] for entry in context} == {record.id for record in records}
            claims = [{"text": f"{r.title}: {r.content.split('. ', 1)[0]}.",
                       "evidence": [{"source_id": r.id, "passage_id": "p1"}]} for r in records]
            return ModelResponse(parts=[ToolCallPart(info.output_tools[0].name, {"claims": claims})])

        agent.model = FunctionModel(model)
        return agent

    with patch("api.ask.create_agent", side_effect=create_agent), \
            patch("api.ask.check_rate_limit", new_callable=AsyncMock, return_value=False):
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=ask.app), base_url="http://test") as client:
            response = await client.post("/api/ask", json={"question": QUESTION})
    assert response.status_code == 200
    body = response.json()
    assert body["mode"] == "answer"
    assert len(contexts) == 1
    assert len(body["sources"]) == len(PROJECTS)
    assert len(body["parts"]) == len(PROJECTS)
    assert [part["source_numbers"] for part in body["parts"]] == [[1], [2], [3], [4]]
    for part, source in zip(body["parts"], body["sources"]):
        record = next(r for r in ask.RECORDS if r.title == source["title"])
        assert part["title"] == record.title
        assert part["recorded_status"] == record.deploymentStatus
    assert "pgvector version remains local development" in body["parts"][-1]["recorded_status"]
    assert {s["url"].removeprefix(ask.BASE_URL + "/") for s in body["sources"]} == PROJECTS
    for source in body["sources"]:
        assert source["title"] in body["answer"]
        assert any(source["excerpt"] in r.content and r.url == source["url"] for r in ask.RECORDS)


def test_answers_still_have_a_bounded_source_limit():
    records = [ask.SearchRecord(id=str(i), title=f"Source {i}", section="Projects", url=f"/{i}",
                               content=f"Original supporting evidence for source {i}.") for i in range(7)]
    claims = [ask.SupportedClaim(text="Supported claim.", evidence=[ask.Evidence(source_id=r.id, quote=r.content)
               for r in records[start:start + 3]]) for start in range(0, 7, 3)]
    with pytest.raises(ModelRetry, match="at most six"):
        ask.validate_grounded_answer(ask.GroundedAnswer(claims=claims), records)
