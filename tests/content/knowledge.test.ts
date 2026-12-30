// @vitest-environment node
import { describe, expect, it } from "vitest";
import { loadContent } from "@/scripts/search-data.mjs";
import { readKnowledgeBundle, buildKnowledgeCatalog, CATALOG_PATH } from "@/scripts/generate-knowledge.mjs";
import { readFileSync } from "node:fs";
import { buildKnowledgeBundle, parseKnowledge, serializeKnowledge, validateKnowledgeBundle } from "@/scripts/knowledge-data.mjs";
import type { Publication } from "@/content/publications";
import type { Project } from "@/content/projects";
import type { Post } from "@/content/blog";

const content = loadContent();
const firstDate = "2026-12-01T12:00:00Z";
const laterDate = "2026-12-02T12:00:00Z";
const bundle = buildKnowledgeBundle(content, new Map(), firstDate);

describe("public OKF export", () => {
  it("uses specific types and keeps arXiv availability distinct from journal publication", () => {
    expect(parseKnowledge(bundle.get("writing/graph-state-machines-pydantic.md")).metadata.type).toBe("Blog Post");
    expect(parseKnowledge(bundle.get("experience.md")).metadata.type).toBe("Experience and Education");
    const journal = parseKnowledge(bundle.get(`publications/${content.publications[0].id}.md`)).metadata;
    expect(journal.type).toBe("Journal Article");
    expect(journal["x-burak-publication-status"]).toBe("accepted");
    const report = parseKnowledge(bundle.get("publications/techreport-2026-from-intents-to-actions-agentic-ai-in-autonomous-networks.md")).metadata;
    expect(report.type).toBe("Technical Report");
    expect(report["x-burak-publication-status"]).toBe("preprint");
    const conference = content.publications.find((p: Publication) => p.type === "conference");
    expect(parseKnowledge(bundle.get(`publications/${conference.id}.md`)).metadata.type).toBe("Conference Paper");
  });

  it("does not infer control engineering from control flow or production ML from latency alone", () => {
    const graph = parseKnowledge(bundle.get("writing/graph-state-machines-pydantic.md")).metadata;
    expect(graph["x-burak-topics"]).toEqual(["Software engineering"]);
    const wireless = parseKnowledge(bundle.get("publications/conference-2015-to-wait-or-to-drop-on-the-optimal-number-of-re-transmissions-in-wireless-control.md")).metadata;
    expect(wireless["x-burak-topics"]).toContain("Control systems");
    expect(wireless["x-burak-topics"]).not.toContain("Production ML");
    const communications = parseKnowledge(bundle.get("patents/patent-2020-controlling-communications-from-content-server-to-end-device.md")).metadata;
    expect(communications["x-burak-topics"]).toEqual(["Communication networks"]);
    for (const [file, text] of bundle) {
      if (file !== "index.md") expect(parseKnowledge(text).metadata["x-burak-topics"].length).toBeGreaterThan(0);
    }
  });

  it("retains blog source links and connects an explicitly cited report in both directions", () => {
    const graph = bundle.get("writing/graph-state-machines-pydantic.md");
    expect(graph).toContain("https://github.com/demirelbur/graph-state-machines");
    const blog = parseKnowledge(bundle.get("writing/ai-extreme-latency.md")).metadata;
    const related = "/publications/techreport-2026-when-ai-has-no-time-to-think-real-time-inference-in-radio-access-networks.md";
    expect(blog["x-burak-related"]).toContain(related);
    expect(parseKnowledge(bundle.get(related.slice(1))).metadata["x-burak-related"]).toContain("/writing/ai-extreme-latency.md");
  });

  it("removes obsolete generated status fields while preserving unrelated editor extensions", () => {
    const previous = new Map(bundle);
    const project = parseKnowledge(previous.get("projects/cinemind.md"));
    project.metadata["x-editor-note"] = "Keep this note";
    previous.set("projects/cinemind.md", serializeKnowledge(project.metadata, project.body));
    const changed = buildKnowledgeBundle({ ...content, knowledgeEvidence: { ...content.knowledgeEvidence, projects: {} } }, previous, laterDate);
    const metadata = parseKnowledge(changed.get("projects/cinemind.md")).metadata;
    expect(metadata["x-burak-deployment-status"]).toBeUndefined();
    expect(metadata["x-editor-note"]).toBe("Keep this note");
  });

  it("keeps publication paths stable when titles or years are corrected", () => {
    const paper = content.publications[0];
    const path = `publications/${paper.id}.md`;
    const changed = buildKnowledgeBundle({ ...content, publications: content.publications.map((p: Publication) => p.id === paper.id
      ? { ...p, title: "Corrected title", year: 2030 } : p) }, bundle, laterDate);
    expect(changed.has(path)).toBe(true);
    expect(parseKnowledge(changed.get(path)).metadata.title).toBe("Corrected title");
    expect(changed.size).toBe(bundle.size);
  });

  it("exports completed writing, bidirectional project links, and scoped source checks", () => {
    expect([...bundle.keys()].filter((name) => name.startsWith("writing/"))).toHaveLength(2);
    const project = parseKnowledge(bundle.get("projects/ai-native-link-adaptation.md"));
    expect(project.metadata["x-burak-related"].length).toBeGreaterThan(0);
    for (const related of project.metadata["x-burak-related"]) {
      expect(parseKnowledge(bundle.get(related.slice(1))).metadata["x-burak-related"]).toContain("/projects/ai-native-link-adaptation.md");
    }
    const cine = parseKnowledge(bundle.get("projects/cinemind.md"));
    expect(cine.metadata["x-burak-deployment-status"]).toContain("local development");
    expect(cine.metadata["x-burak-reference-checks"][0].scope).toContain("not established");
    expect(cine.metadata.verified).toBeUndefined();
  });

  it("keeps the readable catalog synchronized with exported concepts", () => {
    const saved = readKnowledgeBundle();
    expect(JSON.parse(readFileSync(CATALOG_PATH, "utf8"))).toEqual(buildKnowledgeCatalog(content, saved));
  });

  it("removes obsolete generated relationships without discarding editor metadata", () => {
    const changed = buildKnowledgeBundle({ ...content, projects: content.projects.map((p: Project) => ({ ...p, links: [] })) }, bundle, laterDate);
    expect(parseKnowledge(changed.get("projects/ai-native-link-adaptation.md")).metadata["x-burak-related"]).toEqual([]);
  });

  it("keeps checked-in files synchronized and validates every concept and bundle link", () => {
    const saved = readKnowledgeBundle();
    expect(buildKnowledgeBundle(content, saved)).toEqual(saved);
    expect(validateKnowledgeBundle(saved)).toBe(2 + content.projects.length + content.publications.length + 1 + content.posts.filter((post: Post) => post.body?.trim()).length);
    for (const [file, text] of saved) {
      const { metadata } = parseKnowledge(text);
      if (file !== "index.md") {
        expect(metadata.sources).toContainEqual(expect.objectContaining({ id: "website" }));
        expect(metadata.verified).toBeUndefined();
        expect(metadata.stale_after).toBeUndefined();
      }
      expect(metadata.license).toBeUndefined();
    }
  });

  it("retains acceptance and development wording while exporting publication summaries only", () => {
    const journal = bundle.get(`publications/${content.publications[0].id}.md`);
    expect(journal).toContain("accepted for publication");
    expect(journal).not.toContain(content.publications[0].abstract);
    expect(journal).not.toContain("@misc{");
    const project = bundle.get("projects/cinemind.md");
    expect(project).toContain("## The Published Application");
    expect(project).toContain("## Next Version: Local Development");
    expect(project).toContain("implemented locally");
    expect(bundle.get("profile.md")).toContain("750+ citations");
    expect([...bundle.keys()].some((file) => file.includes("preprint-"))).toBe(false);
    expect([...bundle.values()].join("\n")).not.toContain("burak-demirel-cv.pdf");
  });

  it("does not refresh generation dates when rebuilding unchanged content", () => {
    expect(buildKnowledgeBundle(content, bundle, laterDate)).toEqual(bundle);
  });

  it("updates only the changed concept's generation date and preserves review history and extensions", () => {
    const previous = new Map(bundle);
    const profile = parseKnowledge(previous.get("profile.md"));
    const review = { by: "human:reviewer", at: "2026-12-01T13:00:00Z", "x-review-note": "Reviewed profile" };
    profile.metadata.verified = [review];
    profile.metadata["x-future-metadata"] = { owner: "editor" };
    profile.metadata.generated["x-pipeline"] = "export";
    profile.metadata.sources[0]["x-source-note"] = { reviewed: true };
    previous.set("profile.md", serializeKnowledge(profile.metadata, profile.body));
    const root = parseKnowledge(previous.get("index.md"));
    root.metadata.title = "An editor-chosen bundle title";
    root.metadata["x-future-root"] = { team: "personal" };
    previous.set("index.md", serializeKnowledge(root.metadata, root.body));

    const changed = buildKnowledgeBundle({ ...content, profile: { ...content.profile, summary: "An updated professional summary." } }, previous, laterDate);
    const metadata = parseKnowledge(changed.get("profile.md")).metadata;
    expect(metadata.generated.at).toBe(laterDate);
    expect(metadata.generated["x-pipeline"]).toBe("export");
    expect(metadata.verified).toEqual([review]);
    expect(metadata["x-future-metadata"]).toEqual({ owner: "editor" });
    expect(metadata.sources[0]["x-source-note"]).toEqual({ reviewed: true });
    expect(parseKnowledge(changed.get("index.md")).metadata).toEqual(root.metadata);
    expect(changed.get("experience.md")).toBe(bundle.get("experience.md"));
    expect(changed.get("projects/cinemind.md")).toBe(bundle.get("projects/cinemind.md"));
  });

  it("keeps generation dates through whitespace changes and link repairs", () => {
    const changed = buildKnowledgeBundle({
      ...content,
      profile: { ...content.profile, bio: content.profile.bio.replace(/\n\n/g, "\n\n\n") },
      projects: content.projects.map((project: Project) => project.slug === "cinemind"
        ? { ...project, demo: { ...project.demo, url: "https://cinemind.burakdemirel.dev/" } } : project),
    }, bundle, laterDate);
    for (const file of ["profile.md", "projects/cinemind.md"]) {
      expect(changed.get(file)).not.toBe(bundle.get(file));
      expect(parseKnowledge(changed.get(file)).metadata.generated.at).toBe(firstDate);
    }
  });

  it("updates the index on additions and removals, preserving unrelated Markdown", () => {
    const previous = new Map(bundle);
    previous.set("README.md", "# Notes\n\nHandwritten bundle notes.\n");
    const project = { ...content.projects[0], slug: "new-project", title: "A new project" };
    const changed = buildKnowledgeBundle({ ...content, projects: [project] }, previous, laterDate);
    expect(changed.has("projects/cinemind.md")).toBe(false);
    expect(changed.get("index.md")).toContain("[A new project](projects/new-project.md)");
    expect(changed.get("index.md")).not.toContain("projects/cinemind.md");
    expect(changed.get("README.md")).toBe(previous.get("README.md"));
    expect(() => validateKnowledgeBundle(changed)).not.toThrow();
    expect(() => buildKnowledgeBundle({ ...content, projects: [project, project] })).toThrow("Duplicate OKF concept paths");
  });

  it("escapes YAML-sensitive text and Markdown links without double-encoding URLs", () => {
    const title = 'Research: [AI] "Systems" #1';
    const changed = buildKnowledgeBundle({ ...content, projects: [{ ...content.projects[0], title,
      links: [{ label: "Paper [PDF]", url: "https://example.com/paper%20one(2).pdf" }],
    }] }, new Map(), firstDate);
    const project = parseKnowledge(changed.get(`projects/${content.projects[0].slug}.md`));
    expect(project.metadata.title).toBe(title);
    expect(project.body).toContain("[Paper \\[PDF\\]](https://example.com/paper%20one%282%29.pdf)");
    expect(() => validateKnowledgeBundle(changed)).not.toThrow();
    expect(parseKnowledge(serializeKnowledge(project.metadata, project.body).replace(/\n/g, "\r\n"))).toEqual(project);
  });

  it("rejects malformed YAML and broken local links, including links outside the bundle", () => {
    expect(() => parseKnowledge("---\ntype: Project\ntype: Person\n---\n")).toThrow();
    expect(() => parseKnowledge("---\ntype: Project\n")).toThrow("Unclosed YAML");
    for (const target of ["missing.md", "../../outside.md"]) {
      const broken = new Map(bundle);
      broken.set("profile.md", `${broken.get("profile.md")}\n[Broken](${target})\n`);
      expect(() => validateKnowledgeBundle(broken)).toThrow("broken bundle link");
    }
  });

  it("rejects malformed types, missing source resources, and unmatched source footnotes", () => {
    const profile = parseKnowledge(bundle.get("profile.md"));
    for (const [metadata, message] of [
      [{ ...profile.metadata, type: 12 }, "type must be a non-empty string"],
      [{ ...profile.metadata, sources: [{ id: "website" }] }, "sources must be a list"],
      [{ ...profile.metadata, sources: [] }, "missing source website"],
      [{ ...profile.metadata, generated: { at: firstDate } }, "generated.by is required"],
    ] as const) {
      const broken = new Map(bundle);
      broken.set("profile.md", serializeKnowledge(metadata, profile.body));
      expect(() => validateKnowledgeBundle(broken)).toThrow(message);
    }
  });
});
