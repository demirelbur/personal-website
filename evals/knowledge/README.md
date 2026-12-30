# Knowledge evaluation

`questions.json` contains 24 answerable questions and four intentionally unsupported
questions. Each records expected source pages, required fact alternatives, and a
reference answer. Release-status and citation-count questions also identify claims
that must not be made. This is a small development regression set, not a held-out
benchmark; retrieval was tuned against it. Add new, independently authored questions
before drawing broader conclusions.

`baseline.json` was captured from the previous keyword retrieval/context pipeline
before implementation. `current.json` measures the updated lexical fallback on the
same questions. Both runs found expected evidence for all 24 answerable questions.
The baseline returned irrelevant results for all four unsupported questions; the
updated fallback returns none for all four. This is retrieval abstention, not a
measurement of the previous or new LLM's willingness to abstain.

The source metric checks that an expected source is in the selected context. Fact
coverage uses case-insensitive strings in that context, not logical entailment.
The earlier baseline checked source presence in retrieved results and fact presence
in its context. Timings are local single-run measurements, excluding model/network
latency; they do not establish an end-to-end speed improvement. Reports show the
retrieved passages so individual results can be inspected.

No live embedding/answer comparison was performed locally: the API credential is
configured in Vercel, not this environment. The `--live` harness additionally runs
the actual answer pipeline, saves answers, cited sources, latency, abstentions, and
expected-source/forbidden-phrase flags for manual review. Its top-level retrieval
metrics still describe the lexical benchmark. Record answer factuality, unsupported
claims, citation relevance, completeness, and latency separately. A quoted source
can be real but fail to support a claim. Provider/model changes require a fresh run.

`link-checks.json` records an HTTP audit of 59 distinct external references: 49 were
reachable and 10 had access/server errors. None returned 404/410. An access error
does not establish that a link is broken. These are HTTP checks, not fact reviews.
Scoped checks actually read against source content live in `content/knowledge.ts`;
they do not grant whole-entry verification.
