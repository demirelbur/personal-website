# Personal Website

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Ask AI search data

Edit the website's `content/*.ts` files, then run `npm run search:generate`.
Do not edit `public/search-index.json` by hand. The index includes profile details,
experience, education, projects, publications, the book, blog posts, and contact
information. Long content is split into searchable passages.

`npm run dev` and `npm run build` regenerate the index automatically. Use
`npm run search:check` to detect an outdated checked-in index before committing.
After changing content during an existing local session, regenerate the index
and restart the Python API so it loads the new records.

Production builds also refresh embeddings with `OPENROUTER_API_KEY` from the
build environment (including Vercel). The optional `OPENROUTER_EMBEDDING_MODEL`
defaults to `openai/text-embedding-3-small`; use the same value at build and runtime.
Only changed or missing passages are sent to the embedding API. The cache stores
the model and a hash of each passage so removed or edited content cannot reuse
stale vectors. API failures fail the build without overwriting the previous cache.

Without a local API key, builds keep only valid cached embeddings and retrieval
falls back to keyword search. Generating new vectors requires the key; answering
questions still requires the existing Ask AI backend configuration.
Run `npm run search:embeddings` to refresh vectors explicitly. The previous Python
script remains available and delegates to this command.

`next start` serves the frontend only. Use the existing Python API alongside
`npm run dev` for local Ask AI requests; Vercel runs `api/ask.py` in deployment.

Runtime dependencies are pinned in `pyproject.toml` and `uv.lock` to the versions
used by the backend tests. `requirements.txt` is an export of the same locked
runtime dependency tree, so requirements-based builds do not silently install a
different Pydantic AI or provider SDK. After an intentional dependency update,
regenerate it with:

```bash
uv export --frozen --no-dev --no-hashes --no-emit-project --no-annotate --output-file requirements.txt
```

## Images

The navigation logos and About portrait use `next/image` with responsive sizes
and static imports, so browsers receive small WebP variants and versioned URLs.
Keep the original files in `public/`; Next.js creates the display variants.

Register new local Markdown illustrations in the `postImages` map in
`components/ui/PostBody.tsx` to give them dimensions and versioned URLs. Blog
images load lazily. SVGs stay vector-based; remove editor metadata before adding
large exports. The latency chart has been stripped of Illustrator data and
checked for identical rendering. Unregistered images still use native lazy loading.

## Sharing previews and CV

Page metadata and social previews share the definitions in `lib/site-metadata.ts`.
Project and blog previews take their titles and descriptions from the content files.
The build renders 1200 × 630 PNG images under `/og/`; `lib/social-image.tsx` controls
their layout. Open Graph and Twitter use the same image, with page-specific URLs,
titles, descriptions, and image alt text. Rebuild after changing content.
With a production preview running, use `npm run site:check -- http://127.0.0.1:3001`
to check page metadata, generated images, internal links, CV downloads, and 404s.

The About and Contact pages offer `public/burak-demirel-cv.pdf` as a download.
Replace that file to update the CV; its URL is configured in `content/profile.ts`.
Check that the PDF is intended for public download before replacing it.

## Open Knowledge Format export

The footer links to `/knowledge`, where the “Open OKF index” button opens
`/knowledge/index.md`, an OKF v0.3 bundle generated from the same `content/*.ts`
files as the website. It contains the public profile,
experience, project case studies, publication, patent, and book summaries, and
completed blog posts. `/knowledge` offers text, topic, and type filters and keeps
access to the raw OKF export alongside the knowledge it describes.
The optional Map view lazy-loads React Flow 13.1.0 and shows a focus entry plus
its explicitly linked neighbors. Topic overlap never creates an edge. Filters
choose the focus entry; linked entries outside those filters remain visible for
context. Nodes support keyboard selection, with a matching text connection list.
The map uses the generated catalog and makes no additional API requests.
Markdown files are served as UTF-8 plain text so browsers can display them inline.
Publication entries retain acceptance wording and link to source pages and
available DOI/publisher/preprint URLs. Full papers and CV contents are not copied.

Run `npm run knowledge:generate` after editing content. Development startup and
production builds also generate the bundle. `npm run knowledge:check` validates
YAML, index conventions, source footnotes, internal links, and synchronization.
This checks the website's generated export, not every possible OKF feature.

Generation timestamps change only when an entry's exported knowledge changes;
whitespace changes and link repairs do not reset them.
They describe the export, not independent verification of its claims. No human
verification, review deadline, or content license is invented. Existing bundle
frontmatter, verification history, and extension metadata are preserved when
regenerating. Review metadata can be recorded in a concept's frontmatter after a
real review; update descriptive content in `content/`, not the generated body.
Keep the bundle's `okf_version` at `0.3` until the generator is migrated.

The exporter makes no API calls and needs no credentials. It adds static files
to the existing Vercel deployment. Ask AI continues to use `search-index.json`.
The shared generator now includes OKF provenance, generation/review metadata,
canonical topics, domain status, and relationships in those prepared records.
It does not parse Markdown or rebuild embeddings for each question.

## Knowledge maintenance and evaluation

Publication `id` fields are permanent identifiers. Keep an existing ID when
correcting its title, year, or publication status so external OKF links remain valid.
Explicit topic assignments for each stable concept ID live in
`content/knowledge-taxonomy.ts`. Add an assignment for every new knowledge entry;
the consistency check rejects missing assignments. Topics are editorial labels,
not guesses from ambiguous words such as “control” or “latency”.
`scripts/knowledge-metadata.mjs` maps source publication types to Journal Article,
Conference Paper, Technical Report, Preprint, and Patent. Blog content uses Blog
Post; the combined career/education entry uses Experience and Education.
Relationships follow explicit project and blog reference URLs, with backlinks.
`content/knowledge.ts` records scoped source checks and release-status evidence.
Only mark a whole entry `verified` after reviewing all of its current knowledge,
including the richer search passages (publication abstracts and book descriptions).
Changing those passages advances the concept generation timestamp too; earlier
review events remain history and are not treated as current by the answer service.
Checks of one reference never imply blanket verification. Citation statistics are
website figures, with their observation date recorded; the live Scholar count is unknown.

The generator writes `public/knowledge-catalog.json` for the readable page as well
as the OKF bundle. Use `npm run search:generate` to synchronize all three outputs.
Use `npm run knowledge:check` and `npm run search:check` before committing.
Run `npm run knowledge:links` to refresh `evals/knowledge/link-checks.json`.
This checks HTTP availability only. Access errors and timeouts are inconclusive,
and even a successful response does not establish that a factual claim is correct.

`knowledge:check` also cross-checks all catalog, OKF, and search entries for types,
topics, source fields, statuses, links, and relationships. The audit inventory is
`evals/knowledge/consistency-audit.md`; regenerate it with
`node scripts/check-knowledge-consistency.mjs --report`. The audit preserves the
previously deferred patent links and unfinished blog. The unfinished blog is
identified as excerpt-only in search and has no invented OKF link.

Retrieval packs nearby Markdown sections into passages of at most 2,400 characters,
uses weighted keyword coverage to reject unrelated results, and combines eligible
keyword/semantic rankings using reciprocal rank fusion. Up to six passages fit in
a 10,000-character JSON context; complete passages that do not fit are omitted.
Retrieval removes answer-format phrases such as "cite your sources" before
matching keywords or embedding the query. Unqualified project-overview questions
use the project catalog directly: one verbatim description of at most 600 characters
per active project, with its source and deployment metadata, up to six projects.
This avoids an embedding call and prevents related-publication passages from
crowding out project descriptions. Questions with technology, employer, date, or
other qualifiers continue through normal retrieval. The original question still
reaches the answer model.
Embeddings must match the text hash and configured model. `ASK_MIN_SIMILARITY`
(default `0.4`) is a provisional semantic cosine cutoff; calibrate it using live
evaluation for the embedding model before claiming semantic improvements.

The answer context divides each included record into numbered, verbatim passages
of at most 600 characters. The model returns structured claims with `source_id`
and `passage_id` references, rather than copying quotations. The server resolves
each reference to the original passage text for the citation excerpt. Unknown
source IDs, unknown passage IDs, and references to records omitted from the context
are rejected; invalid references trigger the existing bounded model correction.
The model's evidence schema does not accept a replacement quotation, avoiding the
need to reproduce exact source wording. A final check still ensures that resolved
quotes belong to their source. Successful answers allow up to six claims and six
source records so a project overview can
cite each project separately. Project descriptions remain excerpts of the existing
index; this does not add a separately maintained summary or regenerate embeddings.
The provider is asked for one output tool call containing the entire claims array,
with parallel tool calls disabled. Project-overview validation requires evidence
from every supplied project; an incomplete list or false abstention receives the
existing bounded correction attempt. This prevents a single-project answer from
silently passing as a complete overview. Citation validation remains in place.
Answers show only cited sources and their excerpts. Quote validation proves the evidence
exists; it does not prove that the model's claim logically follows from it.
Empty retrieval avoids an answer-model call and returns an explicit abstention.

Project overviews aim for 25–35 words per project. The API also returns `parts`
with per-claim source numbers; the panel displays project headings, source links
beside each claim, and the website's recorded deployment status. Titles and status
labels come from the selected records, not the model. The plain `answer` string
remains available for older clients. Numbered citations move keyboard focus to the
matching source card within that answer.

A project `Year:` label is a catalog year, not a completion, launch, start, or
deployment date. Instructions distinguish those meanings and preserve version
qualifiers such as a live app with a newer version still in local development.
When a question names a full project title, keyword retrieval keeps its matching
records eligible even if extra question wording falls below the usual coverage
cutoff. Other records retain that cutoff. A name match identifies relevant context,
not evidence that the requested feature or event exists. If the context provides
only a catalog year, the answer should cite that year and explain that the supplied
passages do not specify the requested milestone date. It should abstain only when
no part of the question can be answered, rather than discard a supported partial answer.
A targeted validator rejects project claim years absent from their cited passages,
and requires neutral attribution (for example, "listed project year: 2026") when
the only evidence for a year is a catalog label. It uses the existing one-retry
budget. This catches the observed completion-date inference, but is not general
semantic verification: dates appearing in other cited prose still require review,
and undated status claims are not automatically proven by this check. Brevity is a
prompt target, not a reason to reject an otherwise valid answer.

### Ask AI reliability and diagnostics

Each POST to `/api/ask` receives an `X-Request-ID` header and `Cache-Control: no-store`.
Successful response bodies also include `request_id` and a `mode`: `answer`,
`no_evidence`, or `sources_only`. JSON log events share that ID and include the
Vercel request ID when available. They record stage durations, selected record IDs,
retrieval mode, retry attempts, and error categories. They exclude questions,
source text, credentials, and raw provider error bodies. Validation rejection
events distinguish unknown sources, unknown passages, quotation mismatches in the
final defensive check, and other output errors.
Internal-error locations include file names and line numbers without exception text.
`request_started` includes the installed Pydantic AI, Pydantic, and provider SDK
versions and `evidence_mode=passage_references`. `model_output` reports response
and output-call counts, finish reasons, schema error codes, and field paths.
It excludes invalid field values and model
text. The application logger explicitly enables these events even when the server
has already configured its root logger.

The request has a 25-second overall budget, below the configured 30-second Vercel
limit. Rate-limit checks get 2 seconds, query embeddings 3 seconds, and generation
18 seconds including retries. Provider HTTP operations use an 8-second timeout.
SDK automatic retries are disabled; one explicit retry handles transient connection
errors and HTTP 408/500/502/503/504 responses. Pydantic AI retains one correction
attempt for invalid output. Both retry mechanisms share the generation and request
deadlines. The browser cancels stalled requests after 30 seconds.

When generation or evidence validation fails after retrieval, the response uses
`sources_only`: up to three distinct entries with original excerpts, displayed as
**Search results**, with a notice that an AI answer could not be generated. This
is a degraded response, not a successful grounded answer; monitor its rate as well
as HTTP errors. If retrieval fails without usable evidence, return temporary
unavailability (503 or 504), not an unsupported-information response. If query
embeddings fail, keyword results remain usable; no keyword hits plus a failed
configured semantic lookup is also treated as temporary unavailability.
An unavailable Upstash limiter falls back to the existing per-process limit;
this fallback cannot enforce a global limit across multiple Vercel instances.

In Vercel Runtime Logs, filter `/api/ask` and correlate `request_started`,
`validation_rejected`, `answer_failed`, `source_fallback`, and `request_completed`
using `request_id`. Stage timings may overlap (for example embedding time is part
of retrieval time), so do not sum them to calculate total latency. The completion
event includes elapsed time and the response mode, even for HTTP 200 fallbacks.
Use the failure category and selected evidence to diagnose the original failure;
a fallback does not establish that the underlying provider problem was fixed.

Failure-injection tests cover deadlines and cancellation, bounded retries,
invalid citations, retrieval outages, concurrent request isolation, safe logs,
and source-only rendering. They use mocked providers and make no paid API calls.
Structured-output tests exercise the real OpenRouter adapter with a mocked HTTP
transport, including the single-output request setting and correction of an
incomplete project list or an unknown passage reference. Regression tests also
exercise a paraphrased claim with a server-supplied verbatim citation, corpus-wide
passage coverage and length bounds, omitted/cross-source references, and request
isolation. They also cover malformed output, parallel partial outputs, and log
filtering under a preconfigured server logger. These checks do
not establish live model answer quality; redeploy and repeat the live question
before marking a production generation failure resolved.

The 37-question evaluation set and before/after reports are in `evals/knowledge/`.
Project-overview cases require all four project sources and descriptions, rather
than accepting a match to just one project. Date-inference cases check that a
catalog year is not described as a completion or launch date, including the longer
year-clarification question that previously returned no keyword matches. Live reports expose
the response mode and longest answer-part word count for review; a source-only
fallback does not count as a generated answer.
Run `npm run knowledge:eval` for the offline lexical/context benchmark; it makes no
API calls. `npm run test:api` includes these cases and the citation/retry contracts.
For live semantic retrieval and answers, set the existing backend credentials and run:

```bash
uv run --group dev python scripts/evaluate-knowledge.py --live --output /tmp/knowledge-live.json
```

This invokes the configured model and incurs API usage. Review each answer against
the expected facts and sources; automated keyword checks alone do not measure
answer correctness. See `evals/knowledge/README.md` for the recorded limitations.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
