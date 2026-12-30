// @vitest-environment node
import { describe, expect, it } from "vitest";
import catalog from "@/public/knowledge-catalog.json";
import { defaultKnowledgeFocus, relatedKnowledge, type KnowledgeEntry } from "@/lib/knowledge";

const example = (id: string, related: string[] = []): KnowledgeEntry => ({ ...catalog[0], id, related });

describe("Knowledge map relationships", () => {
  it("includes incoming links and deduplicates reciprocal links without adding self or missing nodes", () => {
    const focus = example("a", ["a", "b", "b", "missing"]);
    const entries = [focus, example("b", ["a"]), example("c", ["a"]), example("unrelated")];
    expect(relatedKnowledge(focus, entries).map((entry) => entry.id)).toEqual(["b", "c"]);
  });

  it("never turns shared topics into purported research relationships", () => {
    const focus = catalog.find((entry) => entry.id === "projects/cinemind")!;
    expect(catalog.some((entry) => entry.id !== focus.id && entry.topics.some((topic) => focus.topics.includes(topic)))).toBe(true);
    expect(relatedKnowledge(focus, catalog)).toEqual([]);
    const graphPost = catalog.find((entry) => entry.id === "writing/graph-state-machines-pydantic")!;
    expect(relatedKnowledge(graphPost, catalog)).toEqual([]);
  });

  it("chooses a connected focus from the active filter, retaining access to unconnected entries", () => {
    const projects = catalog.filter((entry) => entry.type === "Project");
    expect(defaultKnowledgeFocus(projects, catalog)?.id).toBe("projects/ai-native-link-adaptation");
    const cine = projects.filter((entry) => entry.id === "projects/cinemind");
    expect(defaultKnowledgeFocus(cine, catalog)?.id).toBe(cine[0].id);
    expect(defaultKnowledgeFocus([], catalog)).toBeUndefined();
  });

  it("shows only explicitly linked publications around the link adaptation project", () => {
    const focus = catalog.find((entry) => entry.id === "projects/ai-native-link-adaptation")!;
    expect(relatedKnowledge(focus, catalog).map((entry) => entry.id).sort()).toEqual([...focus.related].sort());
    const generalization = relatedKnowledge(focus, catalog).find((entry) => entry.title.startsWith("Generalization in"))!;
    expect(relatedKnowledge(generalization, catalog).map((entry) => entry.id)).toContain("projects/distributed-rl-training");
  });
});
