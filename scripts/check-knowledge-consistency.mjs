import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { loadContent } from "./load-content.mjs";
import { readKnowledgeBundle, CATALOG_PATH } from "./generate-knowledge.mjs";
import { parseKnowledge } from "./knowledge-data.mjs";

const data = loadContent();
const bundle = readKnowledgeBundle();
const catalog = JSON.parse(readFileSync(CATALOG_PATH, "utf8"));
const records = JSON.parse(readFileSync(new URL("../public/search-index.json", import.meta.url), "utf8"));
const sourceTypes = { journal: "Journal Article", conference: "Conference Paper", techreport: "Technical Report", preprint: "Preprint", patent: "Patent" };
const expected = new Map([
  ["profile", { type: "Person", title: data.profile.name, source: "/about" }],
  ["experience", { type: "Experience and Education", title: "Experience and education", source: "/about" }],
  ...data.projects.map((p) => [`projects/${p.slug}`, { type: "Project", title: p.title, source: `/projects/${p.slug}` }]),
  ...data.publications.map((p) => [`${p.type === "patent" ? "patents" : "publications"}/${p.id}`, {
    type: sourceTypes[p.type], title: p.title, source: "/research", year: p.year, venue: p.venue, authors: p.authors,
  }]),
  [`publications/${data.book.id}`, { type: "Book", title: data.book.title, source: "/research", year: data.book.year, venue: data.book.publisher, authors: data.book.authors }],
  ...data.posts.filter((p) => p.body?.trim()).map((p) => [`writing/${p.slug}`, {
    type: "Blog Post", title: p.title, source: `/blog/${p.slug}`, publishedOn: p.date,
  }]),
]);
const byId = new Map(catalog.map((entry) => [entry.id, entry]));
assert.equal(byId.size, catalog.length, "Catalog IDs must be unique");
assert.equal(byId.size, expected.size, "Catalog must cover exactly the complete source entries");
assert.equal(new Set(records.map((r) => r.id)).size, records.length, "Search IDs must be unique");

for (const [id, source] of expected) {
  const entry = byId.get(id);
  assert.ok(entry, `Missing catalog entry: ${id}`);
  for (const [key, value] of Object.entries(source)) {
    assert.equal(key === "source" ? new URL(entry.sourceUrl).pathname : entry[key], value, `${id}: ${key} differs from source`);
  }
  const raw = bundle.get(`${id}.md`);
  assert.ok(raw, `${id}: missing OKF file`);
  const { metadata } = parseKnowledge(raw);
  for (const key of ["title", "type", "description"]) assert.equal(entry[key], metadata[key], `${id}: catalog/OKF ${key}`);
  assert.ok(entry.topics.length, `${id}: assign editorial topics in content/knowledge-taxonomy.ts`);
  assert.deepEqual(entry.topics, Array.from(data.knowledgeTopicAssignments[id]), `${id}: topic assignment`);
  assert.deepEqual(entry.topics, metadata["x-burak-topics"], `${id}: catalog/OKF topics`);
  assert.ok(entry.topics.every((topic) => data.knowledgeTopics.includes(topic)), `${id}: unknown topic`);
  assert.equal(new Set(entry.topics).size, entry.topics.length, `${id}: duplicate topic`);
  assert.equal(entry.markdownUrl, `/knowledge/${id}.md`, `${id}: stable Markdown URL`);
  assert.equal(entry.publicationStatus, metadata["x-burak-publication-status"] ?? null, `${id}: status`);
  assert.equal(entry.deploymentStatus, metadata["x-burak-deployment-status"] ?? null, `${id}: deployment status`);
  assert.equal(entry.generatedAt, metadata.generated.at, `${id}: generation date`);
  assert.deepEqual(entry.sources, metadata.sources, `${id}: provenance`);
  assert.deepEqual(entry.referenceChecks, metadata["x-burak-reference-checks"], `${id}: scoped checks`);
  assert.deepEqual(entry.related.map((related) => `/${related}.md`), metadata["x-burak-related"], `${id}: relationships`);
  for (const related of entry.related) assert.ok(byId.get(related)?.related.includes(id), `${id}: missing relationship backlink: ${related}`);
  const passages = records.filter((record) => record.conceptId === id);
  assert.ok(passages.length, `${id}: absent from Ask AI search`);
  for (const record of passages) {
    assert.equal(record.knowledgeType, entry.type, `${record.id}: search type`);
    assert.deepEqual(record.topics, entry.topics, `${record.id}: search topics`);
    assert.deepEqual(record.provenance, entry.sources, `${record.id}: search provenance`);
    assert.equal(record.publicationStatus ?? null, entry.publicationStatus, `${record.id}: search status`);
    assert.equal(record.deploymentStatus ?? null, entry.deploymentStatus, `${record.id}: search deployment status`);
    assert.deepEqual(record.relatedConcepts, entry.related, `${record.id}: search relationships`);
    assert.equal(record.knowledgeUrl, entry.markdownUrl, `${record.id}: search OKF link`);
  }
}
for (const record of records) {
  if (record.conceptId) assert.ok(byId.has(record.conceptId), `${record.id}: dangling concept ID`);
  else assert.ok(record.section === "Contact" || record.contentStatus === "excerpt-only", `${record.id}: unexplained absence from OKF`);
}
for (const publication of data.publications) {
  const year = publication.bibtex?.match(/year\s*=\s*[{"]?(\d{4})/i)?.[1];
  const doi = publication.bibtex?.match(/doi\s*=\s*[{\"]([^}\"]+)/i)?.[1];
  if (year) assert.equal(Number(year), publication.year, `${publication.id}: BibTeX year`);
  if (doi && publication.doi) assert.equal(doi.toLowerCase(), publication.doi.toLowerCase(), `${publication.id}: BibTeX DOI`);
  if (publication.type === "techreport" && publication.venue === "arXiv") {
    assert.equal(publication.publicationStatus, "preprint", `${publication.id}: arXiv alone does not establish journal publication`);
  }
}

const typeCounts = catalog.reduce((counts, entry) => ({ ...counts, [entry.type]: (counts[entry.type] ?? 0) + 1 }), {});
console.log(`Consistent: ${catalog.length} knowledge entries and ${records.length} search passages; source types, topics, bibliographic fields, provenance, statuses, and relationships.`);
console.log(JSON.stringify(typeCounts));

if (process.argv.includes("--report")) {
  const lines = catalog.map((entry) => `| ${entry.title.replaceAll("|", "\\|")} | ${entry.type} | ${entry.topics.join(", ")} | ${entry.publicationStatus ?? entry.deploymentStatus ?? "—"} |`);
  writeFileSync(new URL("../evals/knowledge/consistency-audit.md", import.meta.url), `# Knowledge consistency audit — 2026-12-30

Reviewed all ${catalog.length} entries against the website's authored content, OKF files,
catalog, and ${records.length} Ask AI passages. This checks internal consistency;
it is not independent verification of every publication, patent, or project claim.

Corrected blog types, ambiguous publication types, the combined experience/education
label, keyword-based topic mistakes, missing topics, the arXiv report status,
missing blog source/related-report links, and dangling search concept IDs.
Bibliographic dates and DOIs agree with the available BibTeX. Two same-title DeepCAS
entries are separate journal/conference records, not accidental duplicates; their
types and venues now distinguish them. Citation statistics remain the reported
750+ lower bound. CineMind's pgvector version remains local development.

Known content gaps remain as previously requested: 15 patent records lack external
reference links, and one blog listing has no complete body. That blog stays outside
the OKF catalog; search labels it as excerpt-only. No missing text or patent URLs
were invented. Prior HTTP access errors remain inconclusive, not broken-link findings.

Explicit topic assignments now live in content/knowledge-taxonomy.ts. The automatic
consistency check runs with knowledge:check and production builds, and fails if a
new catalog entry has no topic assignment or the generated datasets disagree.

| Entry | Type | Topics | Status |
| --- | --- | --- | --- |
${lines.join("\n")}
`);
}
