"""Targeted date-inference regressions; these do not prove general factuality."""
from unittest.mock import AsyncMock, patch

import pytest
from pydantic_ai import ModelRetry
from pydantic_ai.messages import ModelResponse, ToolCallPart
from pydantic_ai.models.function import FunctionModel

from api import ask

RECORD = next(r for r in ask.project_overview_records("List all projects", ask.RECORDS, 6)
              if r.id == "project-cinemind")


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
