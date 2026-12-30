# Knowledge evaluation

`questions.json` contains 31 answerable questions and six intentionally unsupported
questions. Each records expected source pages, required fact alternatives, and a
reference answer. Release-status, project-date, and citation-count questions also identify claims
that must not be made. This is a small development regression set, not a held-out
benchmark; retrieval was tuned against it. Add new, independently authored questions
before drawing broader conclusions.

`baseline.json` is a historical report on the original 28-question set, captured
before the knowledge retrieval implementation. It found evidence for the original
24 answerable questions but returned irrelevant results for the four unsupported
questions. `current.json` is regenerated against the current question set and
must not be treated as a like-for-like comparison with that historical report.

The expanded set includes the project-overview failure reported in the UI,
alternative overview wording, an education question with citation instructions,
unsupported questions with the same formatting requests, and three questions that
must not turn a listed project year into a completion or launch date. These include
the exact multi-part CineMind question that previously lost its named project below
the keyword coverage cutoff. The current offline
run finds expected evidence for all 31 answerable cases and returns no records for
the six unsupported cases. This is retrieval/context coverage, not measured LLM
answer accuracy. The four-project endpoint regression uses a local model fixture
through the real Pydantic AI validation pipeline; it is not a live model test.
The named-project endpoint regression likewise uses a model fixture: it checks
retrieval, citation resolution, and partial-answer acceptance, not whether a live
model follows the updated abstention instructions.

The source metric checks that an expected source is in the selected context.
Cases marked `requireAllSources` (the project overviews) require every listed
project source, including in the live answer's citation check. Fact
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
`liveMode` distinguishes generated answers from source-only fallbacks;
`longestAnswerPartWords` helps review the overview's 25–35-word prompt target.
Forbidden phrases are a partial regression check, not an exhaustive factuality test.

`link-checks.json` records an HTTP audit of 59 distinct external references: 49 were
reachable and 10 had access/server errors. None returned 404/410. An access error
does not establish that a link is broken. These are HTTP checks, not fact reviews.
Scoped checks actually read against source content live in `content/knowledge.ts`;
they do not grant whole-entry verification.
