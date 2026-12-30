"""Search index integration and embedding-cache freshness regressions."""

import json
import sys
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx
import pytest

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from api.ask import (
    app, RECORDS, SearchRecord, load_embeddings, record_content_hash,
    lexical_search, semantic_search, GroundedAnswer,
)

MODEL = "openai/text-embedding-3-small"
TITLE = "Agentic AI for Intent Management and Control in Autonomous Communication Networks"


def test_current_publication_is_retrievable():
    results = lexical_search(TITLE, RECORDS)
    assert results[0].title == TITLE
    assert results[0].section == "Journal Publications"
    assert "accepted for publication" in results[0].content
    assert not any(record.section == "Preprint Publications" for record in RECORDS)
    assert "750+ citations" in next(r.content for r in RECORDS if r.id == "home-hero")


def test_content_hash_matches_javascript():
    record = SearchRecord(id="unicode", title="AI – Güvenç", section="Research", url="/research",
                          tags=["RL", "5G"], content="Latency ≤ 30µs.")
    assert record_content_hash(record) == "bf4b6b124cc6c01bb192f896aef4d0cc9348318e37b82d9cc98d5f98e3860921"


def test_cache_ignores_changed_removed_and_invalid_vectors(tmp_path, monkeypatch):
    monkeypatch.delenv("OPENROUTER_EMBEDDING_MODEL", raising=False)
    current, changed, invalid = RECORDS[:3]
    cache = {"model": MODEL, "records": [
        {"id": current.id, "contentHash": record_content_hash(current), "embedding": [1, 0]},
        {"id": changed.id, "contentHash": "old-content", "embedding": [0, 1]},
        {"id": invalid.id, "contentHash": record_content_hash(invalid), "embedding": ["bad"]},
        {"id": "deleted", "contentHash": "old", "embedding": [0, 1]},
    ]}
    path = tmp_path / "embeddings.json"
    path.write_text(json.dumps(cache))
    assert load_embeddings(RECORDS, path) == {current.id: [1, 0]}
    monkeypatch.setenv("OPENROUTER_EMBEDDING_MODEL", "different-model")
    assert load_embeddings(RECORDS, path) is None


@pytest.mark.parametrize("data", [[], {"model": MODEL, "records": []}, "bad", None])
def test_missing_or_unversioned_cache_uses_keyword_fallback(tmp_path, data):
    path = tmp_path / "embeddings.json"
    path.write_text(json.dumps(data))
    assert load_embeddings(RECORDS, path) is None
    path.write_text("malformed json")
    assert load_embeddings(RECORDS, path) is None


@pytest.mark.asyncio
async def test_empty_cache_does_not_request_query_embedding():
    with patch("api.ask.EMBEDDINGS", None), patch("api.ask.embed_text", new_callable=AsyncMock) as embed:
        assert await semantic_search("agentic AI", RECORDS) is None
        embed.assert_not_called()


@pytest.mark.asyncio
async def test_mismatched_vector_dimensions_use_keyword_fallback():
    with patch("api.ask.EMBEDDINGS", {RECORDS[0].id: [1, 0, 0]}), patch(
        "api.ask.embed_text", new_callable=AsyncMock, return_value=[1, 0]
    ):
        assert await semantic_search("agentic AI", RECORDS) is None


@pytest.mark.asyncio
async def test_endpoint_uses_updated_context_and_deduplicates_passage_sources():
    paper = next(record for record in RECORDS if record.title == TITLE)
    passage = paper.model_copy(update={"id": paper.id + "-part-2"})
    with patch("api.ask.semantic_search", new_callable=AsyncMock, return_value=None), patch(
        "api.ask.lexical_search", return_value=[paper, passage]
    ), patch("api.ask.ask_agent", new_callable=AsyncMock, return_value=GroundedAnswer.model_validate({
        "claims": [{"text": "Accepted journal article.", "evidence": [
            {"source_id": paper.id, "quote": "accepted for publication"},
            {"source_id": passage.id, "quote": "Publication status: accepted."},
        ]}],
    })) as agent:
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            response = await client.post("/api/ask", json={"question": TITLE})
        assert response.status_code == 200
        assert "accepted for publication" in agent.call_args.args[1]
        assert len(response.json()["sources"]) == 1
        assert response.json()["parts"][0]["source_numbers"] == [1]
        assert response.json()["parts"][0]["title"] is None
        assert response.json()["parts"][0]["recorded_status"] is None
        assert response.json()["sources"][0]["title"] == TITLE
        assert "accepted for publication" in response.json()["sources"][0]["excerpt"]
        assert "Publication status: accepted." in response.json()["sources"][0]["excerpt"]
