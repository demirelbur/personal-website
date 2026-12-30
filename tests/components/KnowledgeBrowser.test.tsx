import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { KnowledgeBrowser } from "@/components/KnowledgeBrowser";
import catalog from "@/public/knowledge-catalog.json";
import type { KnowledgeEntry } from "@/lib/knowledge";

// Test view navigation independently of the canvas's browser layout engine.
vi.mock("@/components/KnowledgeMap", () => ({
  default: ({ focused }: { focused: KnowledgeEntry }) => <section aria-label="Knowledge connection map">{focused.title}</section>,
}));

describe("Knowledge browser", () => {
  it("retains filters and keyboard focus when a list entry opens the lazy map", async () => {
    const user = userEvent.setup();
    render(<KnowledgeBrowser entries={catalog} />);
    expect(screen.queryByRole("region", { name: "Knowledge connection map" })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Entry type"), "Project");
    await user.type(screen.getByLabelText("Search knowledge"), "AI-Native Link Adaptation");
    await user.click(screen.getByRole("button", { name: "Explore connections" }));
    expect(await screen.findByRole("region", { name: "Knowledge connection map" })).toHaveTextContent("AI-Native Link Adaptation");
    expect(screen.getByRole("button", { name: "Map" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Map" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "List" }));
    expect(screen.getByLabelText("Entry type")).toHaveValue("Project");
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByRole("article")).toHaveTextContent("AI-Native Link Adaptation");
  });

  it("filters blog posts under their own label and distinguishes publication formats", async () => {
    const user = userEvent.setup();
    render(<KnowledgeBrowser entries={catalog} />);
    expect(screen.queryByRole("option", { name: "Article" })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Entry type"), "Blog Post");
    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(screen.getByText("2026-04-30")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Topic"), "Control systems");
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await user.selectOptions(screen.getByLabelText("Entry type"), "Technical Report");
    expect(screen.getAllByRole("article")).toHaveLength(3);
    expect(screen.getByText("Technical Report · preprint")).toBeInTheDocument();
  });

  it("combines topic, type, and text filters and restores results from an empty state", async () => {
    const user = userEvent.setup();
    render(<KnowledgeBrowser entries={catalog} />);
    await user.selectOptions(screen.getByLabelText("Entry type"), "Project");
    await user.selectOptions(screen.getByLabelText("Topic"), "Agentic AI");
    await user.type(screen.getByLabelText("Search knowledge"), "cinemind");
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(`1 of ${catalog.length} entries`);
    expect(screen.getByText(/pgvector version remains local development/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("Search knowledge"), " nonexistent");
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getAllByRole("article")).toHaveLength(catalog.length);
  });

  it("supports keyboard filtering and exposes provenance without treating the export date as review", async () => {
    const user = userEvent.setup();
    render(<KnowledgeBrowser entries={catalog} />);
    await user.tab();
    expect(screen.getByLabelText("Search knowledge")).toHaveFocus();
    await user.type(screen.getByLabelText("Search knowledge"), "CineMind");
    await user.tab();
    expect(screen.getByLabelText("Topic")).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText("Entry type")).toHaveFocus();
    const entry = within(screen.getByRole("article"));
    await user.click(entry.getByText("Sources and context"));
    expect(entry.getByText(/not independent fact-checking/)).toBeVisible();
    expect(entry.getByText(/Website owner confirmation/)).toBeVisible();
    expect(entry.getByRole("link", { name: "View OKF entry" })).toHaveAttribute("href", "/knowledge/projects/cinemind.md");
  });
});
