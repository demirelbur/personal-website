import { createHash } from "node:crypto";
import path from "node:path";
import { parseDocument, stringify } from "yaml";
import { enrichConcepts } from "./knowledge-metadata.mjs";

export const KNOWLEDGE_PATH = new URL("../public/knowledge/", import.meta.url);
export const KNOWLEDGE_GENERATOR = "personal-website-okf/1.0";
const siteUrl = "https://burakdemirel.dev";

const absoluteUrl = (value) => new URL(value, siteUrl).href;
const link = (label, url) => `[${label.replace(/([\\[\]])/g, "\\$1").replace(/\s+/g, " ")}](${encodeURI(url).replace(/%25(?=[a-f\d]{2})/gi, "%").replace(/[()]/g, (c) => c === "(" ? "%28" : "%29")})`;
const section = (heading, text) => text ? `## ${heading}\n\n${text}` : "";
const join = (...parts) => parts.filter(Boolean).join("\n\n");
const bullets = (items) => items.map((item) => `- ${item}`).join("\n");
const publicUrl = (value) => typeof value === "string" && /^https?:\/\//.test(value);

export function parseKnowledge(text) {
  text = text.replace(/\r\n/g, "\n");
  if (!text.startsWith("---\n")) return { metadata: {}, body: text };
  const end = text.indexOf("\n---\n", 4);
  if (end < 0) throw new Error("Unclosed YAML frontmatter");
  const doc = parseDocument(text.slice(4, end), { version: "1.2", schema: "core", uniqueKeys: true });
  if (doc.errors.length || doc.warnings.length) {
    throw new Error([...doc.errors, ...doc.warnings].map((issue) => issue.message).join("; "));
  }
  const metadata = doc.toJS({ maxAliasCount: 20 });
  if (!metadata || Array.isArray(metadata) || typeof metadata !== "object") {
    throw new Error("YAML frontmatter must be a mapping");
  }
  return { metadata, body: text.slice(end + 5).trimStart() };
}

export function serializeKnowledge(metadata, body) {
  const frontmatter = Object.keys(metadata).length
    ? `---\n${stringify(metadata, { lineWidth: 0 })}---\n\n` : "";
  return `${frontmatter}${body.trim()}\n`;
}

// Preserve extension keys, including those nested inside a source or generated event.
function mergeMetadata(previous, current) {
  const merged = { ...previous, ...current };
  for (const [key, value] of Object.entries(current)) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      merged[key] = mergeMetadata(previous?.[key], value);
    }
  }
  if (current.sources) {
    const oldSources = Array.isArray(previous?.sources) ? previous.sources : [previous?.sources];
    merged.sources = current.sources.map((source) => mergeMetadata(
      oldSources.find((old) => old?.id === source.id), source,
    ));
  }
  return merged;
}

function contentHash(entry) {
  // Whitespace and link repairs must not invalidate an otherwise current review.
  const normalize = (text) => text.replace(/\]\([^)]*\)/g, "]")
    .replace(/https?:\/\/[^\s\]]+/g, "[URL]").replace(/\s+/g, " ").trim();
  const { type, title, description, tags } = entry.metadata;
  return createHash("sha256").update(JSON.stringify([
    type, normalize(title), normalize(description), tags, normalize(entry.body), normalize(entry.searchBody ?? ""),
    entry.publicationStatus ?? null, entry.deploymentStatus ?? null, entry.publishedOn ?? null,
  ])).digest("hex");
}

function source(resource, title) {
  return { id: "website", resource: absoluteUrl(resource), title };
}

function concept(file, type, title, description, resource, tags, body, websiteSource) {
  return {
    file,
    metadata: { type, title, description, resource, tags, sources: [websiteSource] },
    body: join(`# ${title}`, `${description}[^website]`, body,
      `[^website]: ${link(websiteSource.title, websiteSource.resource)}`),
  };
}

export function buildKnowledgeConcepts(data) {
  const { profile, experience, education, projects, publications, book } = data;
  const about = source("/about", `About ${profile.name}`);
  const research = source("/research", `${profile.name}: research and publications`);
  const result = [
    concept("profile.md", "Person", profile.name, profile.summary, absoluteUrl("/about"),
      ["profile", "machine learning", "reinforcement learning", "agentic AI"], join(
        `**Role:** ${profile.role}`,
        profile.bio,
        section("Website statistics", bullets([
          `${profile.stats.papers} publications`, `${profile.stats.patents} patents`, `${profile.stats.citations} citations`,
        ]) + `\n\nThese are the figures reported on the ${link("homepage", `${siteUrl}/`)}; they are not live counters. ${data.knowledgeEvidence?.statistics.note ?? ""}`),
        section("Contact", link("Contact page", absoluteUrl("/contact"))),
        section("Related knowledge", link("Experience and education", "experience.md")),
      ), about),
    concept("experience.md", "Experience and Education", "Experience and education",
      `${profile.name}'s professional roles and education as described on the website.`, absoluteUrl("/about"),
      ["experience", "education"], join(
        ...experience.map((job) => section(`${job.role} — ${job.company}`, join(
          `${job.period} · ${job.location}`, bullets(job.highlights),
        ))),
        section("Education", education.map((degree) => join(
          `### ${degree.degree} — ${degree.institution}`,
          `${degree.period} · ${degree.location}`, degree.detail,
        )).join("\n\n")),
        section("Related knowledge", link(profile.name, "profile.md")),
      ), about),
  ];
  // The statistics come from the homepage rather than the About page.
  result[0].metadata.sources.push({ id: "homepage", resource: `${siteUrl}/`, title: `${profile.name}: homepage` });
  result[0].body = result[0].body.replace("they are not live counters.", "they are not live counters.[^homepage]")
    + `\n[^homepage]: ${link(`${profile.name}: homepage`, `${siteUrl}/`)}\n`;

  for (const project of projects) {
    const resource = absoluteUrl(`/projects/${project.slug}`);
    // Website-root links in authored Markdown are external to the OKF bundle.
    const body = project.body?.replace(/\]\(\/(?!\/)([^)]+)\)/g, (_, target) => `](${absoluteUrl(`/${target}`)})`);
    result.push(concept(`projects/${project.slug}.md`, "Project", project.title,
      project.description, resource, project.tech, join(
        `**Year:** ${project.year}\n\n**Technologies:** ${project.tech.join(", ")}`,
        body || join(section("Problem", project.problem), section("Solution", project.solution), section("Outcome", project.outcome)),
        section("Links", bullets([
          ...(project.demo ? [project.demo] : []), ...(project.links ?? []),
        ].filter((item) => publicUrl(item.url)).map((item) => link(item.label, item.url)))),
        section("Related knowledge", link("Project author", "../profile.md")),
      ), source(resource, `${project.title}: project page`)));
  }

  for (const publication of publications) {
    const urls = [...new Set([
      publication.doi && `https://doi.org/${publication.doi}`,
      publication.link, ...Object.values(publication.links ?? {}),
    ].filter(publicUrl))];
    const directory = publication.type === "patent" ? "patents" : "publications";
    if (!publication.id || !/^[a-z0-9-]+$/.test(publication.id)) throw new Error(`Missing or invalid stable publication ID: ${publication.title}`);
    result.push(concept(`${directory}/${publication.id}.md`,
      publication.type === "patent" ? "Patent" : "Publication", publication.title,
      publication.summary, urls[0] ?? research.resource, [publication.type, String(publication.year), ...(publication.topics ?? [])], join(
        `**Authors:** ${publication.authors}\n\n**Venue:** ${publication.venue}\n\n**Year:** ${publication.year}`,
        publication.volume && `**Volume:** ${publication.volume}`,
        publication.pages && `**Pages:** ${publication.pages}`,
        publication.doi && `**DOI:** ${publication.doi}`,
        section("Links", bullets(urls.map((url) => link(url, url)))),
        section("Related knowledge", link("Author profile", "../profile.md")),
      ), research));
  }

  result.push(concept(`publications/${book.id}.md`, "Book", book.title,
    book.summary, book.link, book.topics ?? [], join(
      `**Authors:** ${book.authors}\n\n**Publisher:** ${book.publisher}\n\n**Year:** ${book.year}\n\n**ISBN:** ${book.isbn}\n\n**Pages:** ${book.pages}`,
      section("Links", link("Publisher page", book.link)),
    ), research));
  const bookEntry = result.at(-1);
  bookEntry.section = "Book";
  bookEntry.publicationStatus = "published";
  bookEntry.year = book.year;
  bookEntry.venue = book.publisher;
  bookEntry.authors = book.authors;
  bookEntry.references = [book.link];
  bookEntry.searchBody = `${bookEntry.body}\n\n${book.description ?? ""}`;
  for (const post of data.posts ?? []) {
    if (!post.body?.trim()) continue;
    const url = absoluteUrl(`/blog/${post.slug}`);
    const body = post.body.replace(/\]\(\/(?!\/)([^)]+)\)/g, (_, target) => `](${absoluteUrl(`/${target}`)})`);
    const entry = concept(`writing/${post.slug}.md`, "Blog Post", post.title, post.excerpt, url, ["blog"],
      join(`**Published:** ${post.date}`, body,
        post.repoUrl && section("Source code", link("Repository", post.repoUrl))), source(url, `${post.title}: blog post`));
    entry.section = "Blog";
    entry.publicationStatus = "published";
    entry.publishedOn = post.date;
    entry.references = [...new Set([post.repoUrl, ...[...body.matchAll(/(?<!!)\[[^\]]*\]\((https?:[^)]+)\)/g)].map((match) => match[1])].filter(Boolean))];
    result.push(entry);
  }
  return enrichConcepts(result, data);
}

export function buildKnowledgeBundle(data, previous = new Map(), now = new Date().toISOString()) {
  const files = new Map(previous);
  const concepts = buildKnowledgeConcepts(data);
  const names = new Set(concepts.map((entry) => entry.file));
  if (names.size !== concepts.length) throw new Error("Duplicate OKF concept paths");

  for (const [file, text] of previous) {
    const { metadata } = parseKnowledge(text);
    if (metadata.generated?.by?.startsWith("personal-website-okf/") && !names.has(file)) files.delete(file);
  }
  for (const entry of concepts) {
    const old = parseKnowledge(previous.get(entry.file) ?? "").metadata;
    const hash = contentHash(entry);
    const generatedAt = old["x-burak-content-hash"] === hash && old.generated?.at ? old.generated.at : now;
    const preserved = { ...old };
    for (const key of ["publication-status", "deployment-status", "year", "published-on", "venue", "authors"]) {
      if (!Object.hasOwn(entry.metadata, `x-burak-${key}`)) delete preserved[`x-burak-${key}`];
    }
    const metadata = mergeMetadata(preserved, {
      ...entry.metadata, generated: { by: KNOWLEDGE_GENERATOR, at: generatedAt }, "x-burak-content-hash": hash,
    });
    files.set(entry.file, serializeKnowledge(metadata, entry.body));
  }

  const rootMetadata = {
    okf_version: "0.3",
    title: `${data.profile.name} — public knowledge bundle`,
    description: "Public profile, professional experience, projects, publications, and patents. Use this bundle for questions about Burak Demirel's work.",
    ...parseKnowledge(previous.get("index.md") ?? "").metadata,
  };
  if (rootMetadata.description === "Public profile, professional experience, projects, publications, and patents. Use this bundle for questions about Burak Demirel's work.") {
    rootMetadata.description = "Public profile, experience and education, projects, publications, patents, book, and completed blog posts. Use this bundle for questions about Burak Demirel's work.";
  }
  const groups = [
    ["Profile", concepts.filter((entry) => !entry.file.includes("/"))],
    ["Projects", concepts.filter((entry) => entry.file.startsWith("projects/"))],
    ["Publications and book", concepts.filter((entry) => entry.file.startsWith("publications/"))],
    ["Patents", concepts.filter((entry) => entry.file.startsWith("patents/"))],
    ["Writing", concepts.filter((entry) => entry.file.startsWith("writing/"))],
  ];
  files.set("index.md", serializeKnowledge(rootMetadata, join(
    `# ${data.profile.name} — public knowledge`,
    "A generated export of the public website. Source links accompany every entry. Generation dates record changes to an exported entry, not independent fact-checking. No human review or freshness deadline is asserted unless explicitly recorded in an entry.",
    `Website: ${link(siteUrl, `${siteUrl}/`)}. Format: ${link("Open Knowledge Format v0.3", "https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md")}.`,
    ...groups.filter(([, entries]) => entries.length).map(([title, entries]) => section(title,
      bullets(entries.map((entry) => `${link(entry.metadata.title, entry.file)} - ${entry.metadata.description.replace(/\s+/g, " ")}`)),
    )),
  )));
  return files;
}

export function validateKnowledgeBundle(files) {
  const root = parseKnowledge(files.get("index.md") ?? "");
  if (root.metadata.okf_version !== "0.3") throw new Error("Bundle must declare okf_version 0.3");
  let concepts = 0;
  for (const [file, text] of files) {
    const { metadata, body } = parseKnowledge(text);
    if (file !== "index.md" && path.posix.basename(file) === "index.md" && Object.keys(metadata).length) {
      throw new Error(`${file}: nested index files must not have frontmatter`);
    }
    if (Object.hasOwn(metadata, "type") && !["index.md", "log.md"].includes(path.posix.basename(file))) {
      concepts++;
      if (typeof metadata.type !== "string" || !metadata.type.trim()) throw new Error(`${file}: type must be a non-empty string`);
      if (metadata.generated?.at && !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(metadata.generated.at)) {
        throw new Error(`${file}: generated.at must be an RFC 3339 timestamp`);
      }
      if (metadata.generated?.at && !Number.isFinite(Date.parse(metadata.generated.at))) {
        throw new Error(`${file}: invalid generation date`);
      }
      if (metadata.generated && typeof metadata.generated.by !== "string") throw new Error(`${file}: generated.by is required`);
      if (metadata.sources !== undefined && (!Array.isArray(metadata.sources)
        || metadata.sources.some((item) => typeof item?.resource !== "string" || !item.resource))) {
        throw new Error(`${file}: sources must be a list of entries with a resource`);
      }
      for (const citation of body.matchAll(/\[\^([^\]]+)\]/g)) {
        if (!metadata.sources?.some((item) => item.id === citation[1])) throw new Error(`${file}: missing source ${citation[1]}`);
        if (!body.includes(`[^${citation[1]}]: `)) throw new Error(`${file}: missing footnote ${citation[1]}`);
      }
    }
    // This export promises working internal links, a stronger check than OKF's consumer rules.
    for (const match of body.matchAll(/\[[^\]\n]*\]\(([^\s)]+)\)/g)) {
      const target = decodeURI(match[1].split("#")[0]);
      if (!target || /^[a-z][a-z\d+.-]*:/i.test(target)) continue;
      const resolved = target.startsWith("/") ? target.slice(1) : path.posix.join(path.posix.dirname(file), target);
      if (resolved.startsWith("../") || !files.has(resolved)) throw new Error(`${file}: broken bundle link ${target}`);
    }
  }
  if (!concepts) throw new Error("Bundle must contain concepts");
  return concepts;
}
