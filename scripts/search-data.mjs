import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { loadContent } from "./load-content.mjs";
import { buildKnowledgeBundle, buildKnowledgeConcepts, parseKnowledge } from "./knowledge-data.mjs";
import { readKnowledgeBundle } from "./generate-knowledge.mjs";
export { loadContent };

export const DEFAULT_EMBEDDING_MODEL = "openai/text-embedding-3-small";
export const INDEX_PATH = new URL("../public/search-index.json", import.meta.url);
export const EMBEDDINGS_PATH = new URL("../public/search-index.embeddings.json", import.meta.url);

function slug(text) {
  return text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function plainText(text = "") {
  return text.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/```[^\n]*\n|```/g, "")
    .replace(/[*`]/g, "").replace(/\s+/g, " ").trim();
}

function text(...parts) {
  return parts.filter(Boolean).map(plainText).join(" ");
}

// Keep headings and paragraphs together; only split oversized paragraphs at words.
export function chunkMarkdown(body, maxChars = 2400) {
  const sections = [];
  let heading = "Overview", lines = [], fenced = false;
  const flush = () => { if (lines.join("\n").trim()) sections.push({ heading, body: lines.join("\n") }); lines = []; };
  for (const line of body.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    // Keep a section's smaller subsections with their parent (e.g. code + explanation).
    const match = !fenced && line.match(/^#{1,2}\s+(.+)/);
    if (match) { flush(); heading = match[1]; } else lines.push(line);
  }
  flush();
  const chunks = [];
  for (const section of sections) {
    let buffer = "";
    const emit = () => { if (buffer) chunks.push({ heading: section.heading, content: buffer }); buffer = ""; };
    for (const paragraph of section.body.split(/\n\s*\n/).map(plainText).filter(Boolean)) {
      let remaining = paragraph;
      if (buffer && buffer.length + remaining.length + 1 > maxChars) emit();
      while (remaining.length > maxChars) {
        let end = remaining.lastIndexOf(" ", maxChars);
        if (end < 1) end = maxChars;
        chunks.push({ heading: section.heading, content: remaining.slice(0, end) });
        remaining = remaining.slice(end).trimStart();
      }
      if (remaining) buffer = buffer ? `${buffer} ${remaining}` : remaining;
    }
    emit();
  }
  // Short adjacent sections belong together; retain headings as breadcrumbs.
  const packed = [];
  for (const chunk of chunks) {
    const previous = packed.at(-1);
    if (previous && previous.content.length + chunk.heading.length + chunk.content.length + 3 <= maxChars) {
      previous.content += ` ${chunk.heading}: ${chunk.content}`;
      previous.heading += ` / ${chunk.heading}`;
    } else packed.push({ ...chunk });
  }
  return packed;
}

export function buildSearchIndex(data) {
  const { profile, experience, education, projects, projectCards, publications, book, posts, copy } = data;
  const concepts = buildKnowledgeConcepts(data);
  const bundle = buildKnowledgeBundle(data, readKnowledgeBundle());
  const byId = new Map(concepts.map((entry) => [entry.id, entry]));
  const records = [];
  function add(record, conceptId) {
    const concept = byId.get(conceptId);
    const metadata = concept ? parseKnowledge(bundle.get(concept.file)).metadata : {};
    const base = {
      ...record, conceptId: concept?.id ?? "",
      knowledgeType: concept?.metadata.type ?? record.knowledgeType ?? null,
      topics: concept?.topics ?? [],
      tags: [...new Set([...(record.tags ?? []).map((tag) => tag.toLowerCase()), ...(concept?.metadata.tags ?? [])])],
      knowledgeUrl: concept ? `/knowledge/${concept.file}` : undefined,
      provenance: metadata.sources ?? [{ id: "website", resource: `https://burakdemirel.dev${record.url}`, title: record.title }],
      generatedAt: metadata.generated?.at,
      verified: metadata.verified ? (Array.isArray(metadata.verified) ? metadata.verified : [metadata.verified]) : [],
      staleAfter: metadata.stale_after,
      lifecycleStatus: metadata.status ?? "stable",
      publicationStatus: concept?.publicationStatus,
      deploymentStatus: concept?.deploymentStatus,
      referenceChecks: concept?.referenceChecks ?? [],
      relatedConcepts: concept?.related ?? [],
    };
    const headings = new Map();
    for (const [index, chunk] of chunkMarkdown(record.content).entries()) {
      const key = slug(chunk.heading) || "section";
      const occurrence = (headings.get(key) ?? 0) + 1;
      headings.set(key, occurrence);
      records.push({ ...base, ...chunk, id: index === 0 ? record.id : `${record.id}-${key}-${occurrence}` });
    }
  }
  add({ id: "home-hero", title: `${profile.name} — ${profile.role}`, section: "Home", url: "/",
    tags: ["profile", "publications", "patents", "citations"],
    content: text(profile.summary, profile.signalLine, `${profile.stats.papers} publications. ${profile.stats.patents} patents. ${profile.stats.citations} citations.`, data.knowledgeEvidence?.statistics.note),
  }, "profile");
  add({ id: "profile-bio", title: `About ${profile.name}`, section: "About", url: "/about", tags: ["profile", "background"], content: profile.bio }, "profile");
  for (const job of experience) add({
    id: `experience-${slug(`${job.company}-${job.role}`)}`, title: `${job.role} at ${job.company}`, section: "Experience", url: "/about",
    tags: [job.company, job.role], content: text(job.role, job.company, job.period, job.location, ...job.highlights),
  }, "experience");
  for (const degree of education) add({
    id: `education-${slug(`${degree.degree}-${degree.institution}`)}`, title: `${degree.degree} — ${degree.institution}`, section: "Education", url: "/about",
    tags: [degree.degree, degree.institution], content: text(degree.degree, degree.institution, degree.period, degree.location, degree.detail),
  }, "experience");
  for (const project of projects) {
    const concept = byId.get(`projects/${project.slug}`);
    const card = projectCards.find((item) => item.href === `/projects/${project.slug}`);
    add({ id: `project-${project.slug}`, title: project.title, section: "Projects", url: `/projects/${project.slug}`, tags: project.tech,
      content: [text(project.description, `Year: ${project.year}.`, project.problem, project.solution, project.outcome,
        project.productionLine, ...(project.metrics ?? []).map((m) => `${m.label}: ${m.value}.`),
        ...(card?.details ?? []).map((d) => `${d.label}: ${d.text}`)), project.body,
        `## Deployment and evidence scope\n\n${concept.deploymentStatus ?? "Not recorded"}. ${data.knowledgeEvidence?.projects[project.slug]?.note ?? ""}`,
        concept.related.length ? `## Related publications\n\n${concept.related.map((id) => byId.get(id).metadata.title).join("; ")}.` : "",
      ].filter(Boolean).join("\n\n"),
    }, concept.id);
  }
  for (const publication of publications) {
    const id = `${publication.type === "patent" ? "patents" : "publications"}/${publication.id}`;
    const concept = byId.get(id);
    add({ id: `pub-${publication.id}`, title: publication.title, section: concept.section, url: "/research", tags: [publication.type, String(publication.year)], content: concept.searchBody }, id);
  }
  const bookConcept = byId.get(`publications/${book.id}`);
  add({ id: `pub-${book.id}`, title: book.title, section: "Book", url: "/research", tags: ["book"], content: bookConcept.searchBody }, bookConcept.id);
  for (const post of posts) add({ id: `writing-${post.slug}`, title: post.title, section: "Blog", url: `/blog/${post.slug}`, tags: ["blog"], knowledgeType: "Blog Post",
    contentStatus: post.body?.trim() ? "complete website post" : "excerpt-only",
    content: [post.body?.trim() ? `Published: ${post.date}. ${post.excerpt}` : `Blog listing dated ${post.date}. Only an excerpt is available on the website; the full post is not available. ${post.excerpt}`, post.body].filter(Boolean).join("\n\n"),
  }, `writing/${post.slug}`);
  add({ id: "contact-collaboration", title: "Contact and Collaboration", section: "Contact", knowledgeType: "Contact", url: "/contact", tags: ["contact", "collaboration", "consulting", "email"],
    content: text(copy.pages.contact.subtitle, `Email: ${profile.email}.`),
  }, "contact");
  if (new Set(records.map((record) => record.id)).size !== records.length) throw new Error("Search record IDs must be unique.");
  return records;
}

export function embeddingText(record) {
  return [record.title, record.section, record.heading, record.tags.join(" "), record.knowledgeType, record.contentStatus, record.publicationStatus, record.deploymentStatus, record.content].filter(Boolean).join(" ");
}

export function contentHash(record) {
  return createHash("sha256").update(embeddingText(record), "utf8").digest("hex");
}

export function readEmbeddingCache() {
  try {
    const cache = JSON.parse(readFileSync(EMBEDDINGS_PATH, "utf8"));
    return cache && Array.isArray(cache.records) ? cache : { records: [] };
  } catch (error) {
    if (error.code === "ENOENT" || error instanceof SyntaxError) return { records: [] };
    throw error;
  }
}

export function currentEmbeddings(records, cache, model) {
  if (cache.model !== model) return [];
  const hashes = new Map(records.map((record) => [record.id, contentHash(record)]));
  return cache.records.filter((item) => hashes.get(item.id) === item.contentHash
    && Array.isArray(item.embedding) && item.embedding.length > 0
    && item.embedding.every(Number.isFinite));
}
