"""Targeted date-inference regressions; these do not prove general factuality."""
import json
from unittest.mock import AsyncMock, patch

import httpx
import pytest
from pydantic_ai import ModelRetry
from pydantic_ai.messages import ModelResponse, ToolCallPart
from pydantic_ai.models.function import FunctionModel

from api import ask

RECORD = next(r for r in ask.project_overview_records("List all projects", ask.RECORDS, 6)
              if r.id == "project-cinemind")
DATE_QUESTION = ("When was CineMind completed? Does its listed year of 2026 establish a completion "
                 "or launch date? Cite your sources.")


@pytest.mark.parametrize("question,project,year", [
    (DATE_QUESTION, "CineMind", "2026"),
    ("Does ‘CINEMIND’ have an actual launch date, or is the displayed year only catalog metadata?",
     "CineMind", "2026"),
    ("Was Agentic AI for Autonomous Networks completed or launched in its listed year, "
     "or does that label mean something else? Cite your sources.", "Agentic AI for Autonomous Networks", "2024"),
])
def test_named_project_date_questions_keep_the_original_year_evidence(question, project, year):
    records = ask.lexical_search(question, ask.RECORDS, top_k=6)
    context, included = ask.select_context(records)
    assert any(r.title == project and f"Year: {year}" in r.content for r in included)
    assert len(context) <= 10000


@pytest.mark.parametrize("name", ["CineMindful", "NotCineMind", "Cine"])
def test_partial_or_unknown_project_names_do_not_bypass_the_relevance_cutoff(name):
    assert ask.lexical_search(DATE_QUESTION.replace("CineMind", name), ask.RECORDS, top_k=6) == []


def test_named_project_lookup_excludes_retired_records():
    retired = RECORD.model_copy(update={"lifecycleStatus": "deprecated"})
    assert ask.lexical_search(DATE_QUESTION, [retired]) == []


@pytest.mark.asyncio
@pytest.mark.parametrize("supported", [True, False])
async def test_named_project_endpoint_can_clarify_a_year_or_abstain(monkeypatch, supported):
    """Exercise real retrieval and validation; the model is a deterministic fixture."""
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-placeholder-no-network")
    question = DATE_QUESTION if supported else "Does CineMind use quantum teleportation to recommend movies?"
    answer = ("The listed project year is 2026. That label does not establish a completion or launch date; "
              "the supplied passages do not specify those dates.")
    make_agent = ask.create_agent
    contexts = []

    def create_agent(records, **kwargs):
        agent = make_agent(records, **kwargs)

        async def model(messages, info):
            prompt = next(part.content for message in reversed(messages) for part in message.parts
                          if getattr(part, "part_kind", None) == "user-prompt")
            context = json.loads(prompt.split("Website records (JSON data):\n", 1)[1].split("\n\nQuestion:", 1)[0])
            contexts.append(context)
            assert any(entry["title"] == "CineMind" for entry in context)
            output = {"insufficient_evidence": True, "claims": []}
            if supported:
                entry, passage_id = next((entry, key) for entry in context if entry["title"] == "CineMind"
                                          for key, passage in entry["passages"].items() if "Year: 2026" in passage)
                output = {"claims": [{"text": answer, "evidence": [
                    {"source_id": entry["id"], "passage_id": passage_id}]}]}
            return ModelResponse(parts=[ToolCallPart(info.output_tools[0].name, output)])

        agent.model = FunctionModel(model)
        return agent

    with patch.object(ask, "create_agent", side_effect=create_agent), \
            patch.object(ask, "semantic_search", AsyncMock(return_value=None)), \
            patch.object(ask, "check_rate_limit", AsyncMock(return_value=False)):
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=ask.app), base_url="http://test") as client:
            response = await client.post("/api/ask", json={"question": question})
    assert response.status_code == 200
    assert len(contexts) == 1
    body = response.json()
    if supported:
        assert body["mode"] == "answer"
        assert body["answer"] == answer
        assert body["parts"][0]["source_numbers"] == [1]
        assert body["sources"][0]["title"] == "CineMind"
        assert "Year: 2026" in body["sources"][0]["excerpt"]
        assert any(body["sources"][0]["excerpt"] in r.content for r in ask.RECORDS)
    else:
        assert body["mode"] == "no_evidence"
        assert body["answer"] == ask.ABSTENTION
        assert body["sources"] == []


def claim(text, record=RECORD):
    return ask.SupportedClaim(text=text, evidence=[ask.Evidence(source_id=record.id, quote=record.content)])


@pytest.mark.parametrize("text", [
    "CineMind was completed in 2026.",
    "Burak finished CineMind during 2026.",
    "CineMind launched in 2026.",
    "CineMind's pgvector version was deployed in 2026.",
    "The project is live as of 2026.",
    "2026 marked the completion of CineMind.",
    "CineMind was completed in 2025.",
])
def test_catalog_year_cannot_be_promoted_to_a_milestone_date(text, caplog):
    with pytest.raises(ModelRetry):
        ask.validate_grounded_answer(ask.GroundedAnswer(claims=[claim(text)]), [RECORD])
    assert "unsupported_project_date" in caplog.text
    assert text not in caplog.text


@pytest.mark.parametrize("text", [
    "The website's listed project year is 2026; it does not provide a completion date.",
    "Listed project year: 2026. A launch date is not provided.",
    "The catalog year is 2026.",
    "CineMind turns natural-language movie preferences into recommendations.",
])
def test_catalog_attribution_and_date_free_summaries_remain_valid(text):
    output = ask.GroundedAnswer(claims=[claim(text)])
    assert ask.validate_grounded_answer(output, [RECORD]) == output


def test_explicit_milestone_evidence_is_not_blocked_by_catalog_guard():
    record = RECORD.model_copy(update={"content": "The first version of CineMind was released in 2026."})
    output = ask.GroundedAnswer(claims=[claim("The first version was released in 2026.", record)])
    assert ask.validate_grounded_answer(output, [record]) == output


def test_education_dates_do_not_use_project_year_rules():
    record = ask.SearchRecord(id="degree", title="Doctoral education", section="Education", url="/about",
                              knowledgeType="Experience", content="PhD at KTH, 2009–2015.")
    output = ask.GroundedAnswer(claims=[claim("Burak completed his PhD in 2015.", record)])
    assert ask.validate_grounded_answer(output, [record]) == output


@pytest.mark.asyncio
@pytest.mark.parametrize("correct_on_retry", [True, False])
async def test_real_agent_corrects_or_safely_rejects_completion_inference(monkeypatch, correct_on_retry, caplog):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-placeholder-no-network")
    attempts = []
    corrected = "The listed project year is 2026; the website does not specify a completion date."

    async def model(messages, info):
        attempts.append(messages)
        text = corrected if correct_on_retry and len(attempts) > 1 else "CineMind was completed in 2026."
        return ModelResponse(parts=[ToolCallPart(info.output_tools[0].name, {"claims": [{"text": text,
            "evidence": [{"source_id": RECORD.id, "passage_id": "p1"}]}]})])

    agent = ask.create_agent([RECORD])
    with agent.override(model=FunctionModel(model)), patch.object(ask, "create_agent", return_value=agent), \
            patch.object(ask, "retrieve_records", AsyncMock(return_value=[RECORD])):
        response = await ask.answer_question("When was CineMind completed?")
    assert len(attempts) == 2
    assert "unsupported_project_date" in caplog.text
    assert "was completed in 2026" not in response.answer
    if correct_on_retry:
        assert response.mode == "answer"
        assert response.answer == corrected
        assert response.parts[0].source_numbers == [1]
    else:
        assert response.mode == "sources_only"
        assert response.parts == []
