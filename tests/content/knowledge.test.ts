// @vitest-environment node
import { describe, expect, it } from "vitest";
import { loadContent } from "@/scripts/search-data.mjs";
import { readKnowledgeBundle } from "@/scripts/generate-knowledge.mjs";
import { buildKnowledgeBundle, parseKnowledge, serializeKnowledge, validateKnowledgeBundle } from "@/scripts/knowledge-data.mjs";

const content = loadContent();
const firstDate = "2026-12-01T12:00:00Z";
const laterDate = "2026-12-02T12:00:00Z";
const bundle = buildKnowledgeBundle(content, new Map(), firstDate);

describe("public OKF export", () => {
  it("keeps checked-in files synchronized and validates every concept and bundle link", () => {
    const saved = readKnowledgeBundle();
    expect(buildKnowledgeBundle(content, saved)).toEqual(saved);
    expect(validateKnowledgeBundle(saved)).toBe(2 + content.projects.length + content.publications.length + 1);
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
    const journal = [...bundle.values()].find((text) => text.includes("type: Publication") && text.includes(content.publications[0].title));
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
      projects: content.projects.map((project) => project.slug === "cinemind"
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
