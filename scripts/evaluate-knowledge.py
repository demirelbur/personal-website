"""Reproducible retrieval benchmark; optional live answer checks require API credentials."""
import argparse
import asyncio
import json
import statistics
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from api import ask  # noqa: E402 -- Direct script execution needs the repository import path.


async def evaluate(live=False):
    cases = json.loads((ROOT / "evals/knowledge/questions.json").read_text())
    rows = []
    for case in cases:
        start = time.perf_counter()
        records = ask.lexical_search(case["question"], ask.RECORDS, top_k=6)
        context, included = ask.select_context(records)
        source_matches = [any(urlparse(record.url).path == source["url"] and
                              (not source.get("title") or record.title == source["title"])
                              for record in included) for source in case["sources"]]
        source_hit = bool(source_matches) and (all(source_matches) if case.get("requireAllSources") else any(source_matches))
        evidence = all(any(fact.casefold() in context.casefold() for fact in alternatives)
                       for alternatives in case["facts"])
        row = {"id": case["id"], "answerable": case["answerable"], "sourceHit": source_hit,
               "evidenceHit": evidence if case["answerable"] else None,
               "abstained": not records, "retrievalMs": round((time.perf_counter() - start) * 1000, 3),
               "retrieved": [{"id": r.id, "title": r.title, "url": r.url} for r in records]}
        if live:
            if not hasattr(ask, "answer_question"):
                raise RuntimeError("Live benchmark requires the structured answer pipeline")
            live_start = time.perf_counter()
            answer = await ask.answer_question(case["question"])
            row["answerLatencyMs"] = round((time.perf_counter() - live_start) * 1000, 3)
            row["answer"] = answer.model_dump()
            row["liveMode"] = answer.mode
            row["longestAnswerPartWords"] = max((len(part.text.split()) for part in answer.parts), default=0)
            row["liveAbstained"] = answer.answer == ask.ABSTENTION
            live_source_matches = [any(urlparse(actual.url).path == expected["url"] and
                (not expected.get("title") or actual.title == expected["title"])
                for actual in answer.sources) for expected in case["sources"]]
            row["liveExpectedSourceHit"] = bool(live_source_matches) and (
                all(live_source_matches) if case.get("requireAllSources") else any(live_source_matches))
            row["forbiddenClaimFound"] = any(claim.casefold() in answer.answer.casefold()
                                              for claim in case.get("forbiddenClaims", []))
            row["expectedAnswer"] = case["expectedAnswer"]
            row["reviewRequired"] = True  # String matching cannot establish factual correctness.
        rows.append(row)
    answerable = [r for r in rows if r["answerable"]]
    unknown = [r for r in rows if not r["answerable"]]
    return {"measuredAt": datetime.now(timezone.utc).isoformat(), "mode": "live" if live else "lexical-only",
            "limitations": "Offline metrics measure retrieval and context coverage, not model answer accuracy. Live answers still require human review. Timing excludes network/model calls.",
            "cases": len(rows), "sourceRecallAt6": sum(r["sourceHit"] for r in answerable) / len(answerable),
            "evidenceRecallAt6": sum(r["sourceHit"] and r["evidenceHit"] for r in answerable) / len(answerable),
            "unanswerableAbstention": sum(r["abstained"] for r in unknown) / len(unknown),
            "medianRetrievalMs": round(statistics.median(r["retrievalMs"] for r in rows), 3), "results": rows}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--live", action="store_true", help="Calls the configured model; incurs API usage")
    args = parser.parse_args()
    if args.live and not ask.os.environ.get("OPENROUTER_API_KEY"):
        parser.error("--live requires OPENROUTER_API_KEY in the process environment; do not put credentials in the repository")
    report = asyncio.run(evaluate(args.live))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps({key: value for key, value in report.items() if key != "results"}, indent=2))
