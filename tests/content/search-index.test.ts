// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildSearchIndex, loadContent, INDEX_PATH, contentHash } from "@/scripts/search-data.mjs";

const content = loadContent();
const records = buildSearchIndex(content);

describe("generated search index", () => {
  it("keeps the checked-in search data synchronized with the website", () => {
    expect(JSON.parse(readFileSync(INDEX_PATH, "utf8"))).toEqual(records);
  });

  it("contains the accepted journal and excludes the removed preprint", () => {
    const journal = records.find((r) => r.title === "Agentic AI for Intent Management and Control in Autonomous Communication Networks");
    expect(journal?.section).toBe("Journal Publications");
    expect(journal?.content).toContain("accepted for publication");
    expect(records.some((r) => r.section === "Preprint Publications")).toBe(false);
    expect(records.find((r) => r.id === "home-hero")?.content).toContain("750+ citations");
  });

  it("reflects additions, corrections, and removals without hand-editing JSON", () => {
    const modified = buildSearchIndex({ ...content, publications: [{
      ...content.publications[0], title: "A newly added paper", type: "preprint", year: 2030,
    }] });
    expect(modified.find((r) => r.title === "A newly added paper")).toMatchObject({
      section: "Preprint Publications", content: expect.stringContaining("Year: 2030."),
    });
    expect(modified.some((r) => r.title === content.publications[0].title)).toBe(false);
  });

  it("keeps complete long articles in bounded passages with unique IDs", () => {
    const body = "A sentence with searchable details. ".repeat(300) + "Final important finding.";
    const modified = buildSearchIndex({ ...content, posts: [{
      title: "Long article", slug: "long-article", date: "2026-01-01", excerpt: "Summary.", body,
    }] }).filter((r) => r.url === "/blog/long-article");
    expect(modified.length).toBeGreaterThan(1);
    expect(modified.every((r) => r.content.length <= 2400)).toBe(true);
    expect(modified.map((r) => r.content).join(" ")).toContain(body);
    expect(new Set(records.map((r) => r.id)).size).toBe(records.length);
  });

  it("uses the same UTF-8 content hash as the Python API", () => {
    expect(contentHash({ title: "AI – Güvenç", section: "Research", tags: ["RL", "5G"], content: "Latency ≤ 30µs." }))
      .toBe("bf4b6b124cc6c01bb192f896aef4d0cc9348318e37b82d9cc98d5f98e3860921");
  });
});
