"""Regressions for quote-copying failures without weakening citation boundaries."""
import json
from unittest.mock import AsyncMock, patch

import httpx
import pytest
from pydantic import ValidationError
from pydantic_ai import ModelRetry
from pydantic_ai.messages import ModelResponse, ToolCallPart
from pydantic_ai.models.function import FunctionModel

from api import ask

RECORD = ask.SearchRecord(id="latency", title="AI-Native Link Adaptation", section="Projects",
    url="/projects/ai-native-link-adaptation",
    content="Production AI system for real-time 5G link adaptation under sub-30μs latency constraints.")
PARAPHRASE = "The system performs 5G link adaptation with latency below 30 microseconds."


def referenced(source_id=RECORD.id, passage_id="p1"):
    return ask.ReferencedAnswer.model_validate({"claims": [{"text": PARAPHRASE,
        "evidence": [{"source_id": source_id, "passage_id": passage_id}]}]})


@pytest.mark.asyncio
async def test_paraphrased_answer_uses_server_quotation_end_to_end(monkeypatch):
    # This represents the observed failure category: a paraphrase is not a quote.
    with pytest.raises(ModelRetry, match="verbatim"):
        ask.validate_grounded_answer(ask.GroundedAnswer.model_validate({"claims": [{"text": PARAPHRASE,
            "evidence": [{"source_id": RECORD.id, "quote": PARAPHRASE}]}]}), [RECORD])

    monkeypatch.setenv("OPENROUTER_API_KEY", "test-placeholder-no-network")
    calls = []

    async def model(messages, info):
        calls.append(messages)
        prompt = next(part.content for message in reversed(messages) for part in message.parts
                      if getattr(part, "part_kind", None) == "user-prompt")
        context = json.loads(prompt.split("Website records (JSON data):\n", 1)[1].split("\n\nQuestion:\n", 1)[0])
        assert context[0]["passages"] == {"p1": RECORD.content}
        # The model sends the paraphrase as a claim, and only IDs as evidence.
        return ModelResponse(parts=[ToolCallPart(info.output_tools[0].name, referenced().model_dump())])

    agent = ask.create_agent([RECORD])
    with agent.override(model=FunctionModel(model)), patch.object(ask, "create_agent", return_value=agent), \
            patch.object(ask, "retrieve_records", AsyncMock(return_value=[RECORD])), \
            patch.object(ask, "check_rate_limit", AsyncMock(return_value=False)):
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=ask.app), base_url="http://test") as client:
            response = await client.post("/api/ask", json={"question": "How fast is link adaptation?"})
    body = response.json()
    assert response.status_code == 200
    assert body["mode"] == "answer"
    assert body["answer"] == PARAPHRASE
    assert body["sources"][0]["excerpt"] == RECORD.content
    assert len(calls) == 1


def test_model_cannot_supply_a_replacement_quotation():
    with pytest.raises(ValidationError):
        ask.EvidenceReference(source_id=RECORD.id, passage_id="p1", quote="An invented quotation.")


def test_corpus_passages_are_bounded_verbatim_and_preserve_every_word():
    for record in ask.RECORDS:
        passages = ask.evidence_passages(record)
        assert passages
        assert all(12 <= len(passage) <= 600 and passage in record.content for passage in passages.values())
        assert " ".join(" ".join(passages.values()).split()) == " ".join(record.content.split())


@pytest.mark.parametrize("content", ["x" * 601, "x" * 1201, "word " * 400,
    "A complete first sentence.\n\n" * 35 + "End.", "x" * 600 + " " * 100 + "End."])
def test_long_passages_keep_original_text_and_short_tails(content):
    passages = ask.evidence_passages(RECORD.model_copy(update={"content": content}))
    assert len(passages) > 1
    assert all(12 <= len(text) <= 600 and text in content for text in passages.values())
    assert next(iter(passages.values())).startswith(content[:12])
    assert list(passages.values())[-1].endswith(content.strip()[-12:].lstrip())


def test_only_context_records_and_their_own_passages_can_be_cited():
    other = RECORD.model_copy(update={"id": "long", "content": "A detailed source sentence. " * 35})
    context, included = ask.select_context([RECORD, other])
    assert "p2" in json.loads(context)[1]["passages"]
    # p2 exists in another source, but is not authorized for this source.
    with pytest.raises(ModelRetry, match="passage_id"):
        ask.resolve_answer(referenced(passage_id="p2"), included)
    # Nor may a known source be cited after it was omitted from the prompt.
    context, included = ask.select_context([RECORD, other], max_chars=800)
    assert [entry["id"] for entry in json.loads(context)] == [RECORD.id]
    with pytest.raises(ModelRetry, match="source_id"):
        ask.resolve_answer(referenced(source_id=other.id), included)


def test_reference_resolution_uses_request_local_content():
    updated = RECORD.model_copy(update={"content": "This request contains a different original source passage."})
    first = ask.resolve_answer(referenced(), [RECORD])
    second = ask.resolve_answer(referenced(), [updated])
    assert first.claims[0].evidence[0].quote == RECORD.content
    assert second.claims[0].evidence[0].quote == updated.content


def test_missing_facts_can_still_produce_an_abstention():
    output = ask.resolve_answer(ask.ReferencedAnswer(insufficient_evidence=True), [RECORD])
    assert ask.validate_grounded_answer(output, [RECORD]).insufficient_evidence
