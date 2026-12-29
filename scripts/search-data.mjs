import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

export const DEFAULT_EMBEDDING_MODEL = "openai/text-embedding-3-small";
export const INDEX_PATH = new URL("../public/search-index.json", import.meta.url);
export const EMBEDDINGS_PATH = new URL("../public/search-index.embeddings.json", import.meta.url);

// The content modules contain static TypeScript exports. Use the project's
// compiler so this script also works on Node versions without TS support.
export function loadContent() {
  return Object.assign({}, ...[
    "profile", "experience", "projects", "projectCards", "publications", "blog", "copy",
  ].map((name) => {
    const source = readFileSync(new URL(`../content/${name}.ts`, import.meta.url), "utf8");
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    });
    const context = { exports: {} };
    runInNewContext(outputText, context, { filename: `${name}.ts`, timeout: 1000 });
    return context.exports;
  }));
}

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

export function buildSearchIndex(data) {
  const { profile, experience, education, projects, projectCards, publications, book, posts, copy } = data;
  const records = [
    {
      id: "home-hero", title: `${profile.name} — ${profile.role}`, section: "Home", url: "/",
      tags: ["profile", "publications", "patents", "citations"],
      content: text(profile.summary, profile.signalLine,
        `${profile.stats.papers} publications. ${profile.stats.patents} patents. ${profile.stats.citations} citations.`),
    },
    {
      id: "profile-bio", title: `About ${profile.name}`, section: "About", url: "/about",
      tags: ["about", "background", "focus areas"], content: plainText(profile.bio),
    },
    ...experience.map((job) => ({
      id: `experience-${slug(`${job.company}-${job.role}`)}`,
      title: `${job.role} at ${job.company}`, section: "Experience", url: "/about",
      tags: [job.company, job.role],
      content: text(job.role, job.company, job.period, job.location, ...job.highlights),
    })),
    ...education.map((degree) => ({
      id: `education-${slug(`${degree.degree}-${degree.institution}`)}`,
      title: `${degree.degree} — ${degree.institution}`, section: "Education", url: "/about",
      tags: [degree.degree, degree.institution],
      content: text(degree.degree, degree.institution, degree.period, degree.location, degree.detail),
    })),
    ...projects.map((project) => {
      const card = projectCards.find((item) => item.href === `/projects/${project.slug}`);
      return {
        id: `project-${project.slug}`, title: project.title, section: "Projects", url: `/projects/${project.slug}`,
        tags: [...new Set([...project.tech, ...(card?.stack ?? [])])],
        content: text(project.description, `Year: ${project.year}.`, project.problem, project.solution,
          project.outcome, project.productionLine,
          ...(project.metrics ?? []).map((metric) => `${metric.label}: ${metric.value}.`),
          ...(project.summaryMetrics ?? []).map((metric) => `${metric.label}: ${metric.value}.`),
          ...(card?.details ?? []).map((detail) => `${detail.label}: ${detail.text}`),
          ...(project.architecture ?? []), project.body),
      };
    }),
    ...publications.map((publication) => {
      const categories = copy.pages.research.categories;
      const sections = {
        journal: categories.journal, conference: categories.conference,
        preprint: "Preprint Publications", techreport: categories.techreports,
        patent: categories.patents, book: categories.book,
      };
      return {
        id: `pub-${publication.type}-${slug(publication.title)}`,
        title: publication.title, section: sections[publication.type], url: "/research",
        tags: [publication.type, String(publication.year), ...(publication.topics ?? [])],
        content: text(publication.authors, publication.venue, `Year: ${publication.year}.`,
          publication.volume && `Volume: ${publication.volume}.`,
          publication.pages && `Pages: ${publication.pages}.`,
          publication.doi && `DOI: ${publication.doi}.`,
          publication.summary, publication.abstract || publication.description),
      };
    }),
    {
      id: `pub-book-${slug(book.title)}`, title: book.title, section: "Book", url: "/research",
      tags: ["book", ...(book.topics ?? [])],
      content: text(book.authors, book.publisher, `Year: ${book.year}. ISBN: ${book.isbn}.`,
        book.summary, book.description),
    },
    ...posts.map((post) => ({
      id: `writing-${post.slug}`, title: post.title, section: "Blog", url: `/blog/${post.slug}`,
      tags: ["blog"], content: text(`Published: ${post.date}.`, post.excerpt, post.body),
    })),
    {
      id: "contact-collaboration", title: "Contact and Collaboration", section: "Contact", url: "/contact",
      tags: ["contact", "collaboration", "consulting", "email"],
      content: text(copy.pages.contact.subtitle, `Email: ${profile.email}.`),
    },
  ];

  // Keep long posts/projects searchable without exceeding the API context budget.
  const chunks = records.flatMap((record) => {
    const result = [];
    let remaining = record.content;
    while (remaining) {
      let end = remaining.length > 2400 ? remaining.lastIndexOf(" ", 2400) : remaining.length;
      if (end <= 0) end = 2400;
      result.push({ ...record, id: result.length ? `${record.id}-part-${result.length + 1}` : record.id,
        content: remaining.slice(0, end) });
      remaining = remaining.slice(end).trimStart();
    }
    return result;
  });
  if (new Set(chunks.map((record) => record.id)).size !== chunks.length) {
    throw new Error("Search record IDs must be unique.");
  }
  return chunks;
}

export function embeddingText(record) {
  return [record.title, record.section, record.tags.join(" "), record.content].filter(Boolean).join(" ");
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
