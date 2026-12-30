import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { AskAIPanel } from "@/components/AskAI";
import { Navbar } from "@/components/layout/Navbar";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const mockFetch = vi.fn();
global.fetch = mockFetch;

function renderPanel(isOpen = true) {
  const onClose = vi.fn();
  const result = render(<AskAIPanel isOpen={isOpen} onClose={onClose} />);
  return { onClose, ...result };
}

describe("AskAIPanel", () => {
  beforeEach(() => {
    mockFetch.mockReset();
    document.body.style.overflow = "";
  });

  afterEach(() => {
    document.body.style.overflow = "";
  });

  it("submits a question and renders the answer", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          answer: "Burak works on RL systems.",
          sources: [{ title: "RL Project", section: "Projects", url: "/projects/rl", excerpt: "A distributed RL training system." }],
        }),
    });

    renderPanel();
    const textarea = screen.getByPlaceholderText("Ask about Burak's work...");

    await act(async () => {
      fireEvent.change(textarea, { target: { value: "What does Burak do?" } });
      fireEvent.keyDown(textarea, { key: "Enter" });
    });

    await waitFor(() => {
      expect(screen.getByText("Burak works on RL systems.")).toBeInTheDocument();
    });
    expect(screen.getByText("RL Project")).toBeInTheDocument();
    expect(screen.getByText("A distributed RL training system.")).toBeInTheDocument();
  });

  it("prevents double submit via loading guard", async () => {
    let resolveFirst!: (v: unknown) => void;
    const firstCall = new Promise((r) => { resolveFirst = r; });

    mockFetch.mockImplementation(() => firstCall);

    renderPanel();
    const textarea = screen.getByPlaceholderText("Ask about Burak's work...");

    await act(async () => {
      fireEvent.change(textarea, { target: { value: "Question 1" } });
      fireEvent.keyDown(textarea, { key: "Enter" });
    });

    // Try submitting again while first is in-flight
    await act(async () => {
      fireEvent.change(textarea, { target: { value: "Question 2" } });
      fireEvent.keyDown(textarea, { key: "Enter" });
    });

    // Only one fetch call should have been made
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // Clean up
    await act(async () => {
      resolveFirst({ ok: true, json: () => Promise.resolve({ answer: "done", sources: [] }) });
    });
    await waitFor(() => expect(screen.getByText("done")).toBeInTheDocument());
  });

  it("renders project headings, recorded status, and keyboard-accessible claim citations", async () => {
    const user = userEvent.setup();
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        mode: "answer",
        answer: "Legacy plain-text answer should not also be rendered.",
        parts: [
          { title: "CineMind", text: "Turns movie preferences into recommendations.",
            recorded_status: "Live application; pgvector version remains local development", source_numbers: [1] },
          { title: "Distributed RL", text: "Scales actors and learners independently.",
            recorded_status: "Research and training platform", source_numbers: [2] },
        ],
        sources: [
          { title: "CineMind", section: "Projects", url: "/projects/cinemind", excerpt: "Original CineMind passage." },
          { title: "Distributed RL", section: "Projects", url: "/projects/distributed-rl-training", excerpt: "Original RL passage." },
        ],
      }),
    });
    renderPanel();
    await user.type(screen.getByRole("textbox"), "List projects{Enter}");
    expect(await screen.findByRole("heading", { name: "CineMind", level: 3 })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Distributed RL", level: 3 })).toBeVisible();
    expect(screen.getByText("Listed status: Live application; pgvector version remains local development")).toBeVisible();
    expect(screen.queryByText("Legacy plain-text answer should not also be rendered.")).not.toBeInTheDocument();

    const citation = screen.getByRole("link", { name: "Source 2: Distributed RL" });
    const target = document.getElementById(citation.getAttribute("href")!.slice(1))!;
    expect(target).toHaveAttribute("href", "/projects/distributed-rl-training");
    citation.focus();
    await user.keyboard("{Enter}");
    expect(target).toHaveFocus();
    expect(target).toHaveTextContent("Original RL passage.");
  });

  it("keeps citation targets local to each answer and ignores out-of-range references", async () => {
    const user = userEvent.setup();
    const data = {
      answer: "A supported answer.", mode: "answer",
      parts: [{ text: "A supported answer.", source_numbers: [1, 0, 9] }],
      sources: [{ title: "CineMind", section: "Projects", url: "/projects/cinemind" }],
    };
    mockFetch.mockResolvedValue({ ok: true, json: async () => data });
    renderPanel();
    await user.type(screen.getByRole("textbox"), "First question{Enter}");
    await screen.findByRole("link", { name: "Source 1: CineMind" });
    await user.type(screen.getByRole("textbox"), "Second question{Enter}");
    await waitFor(() => expect(screen.getAllByRole("link", { name: "Source 1: CineMind" })).toHaveLength(2));
    const citations = screen.getAllByRole("link", { name: "Source 1: CineMind" });
    expect(citations[0].getAttribute("href")).not.toBe(citations[1].getAttribute("href"));
    expect(screen.queryByRole("link", { name: /Source 9:/ })).not.toBeInTheDocument();
    const target = document.getElementById(citations[1].getAttribute("href")!.slice(1))!;
    await user.click(citations[1]);
    expect(target).toHaveFocus();
  });

  it("labels fallback excerpts as search results rather than an AI answer's citations", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        mode: "sources_only",
        answer: "I couldn’t generate a reliable answer right now. These passages from the website may help.",
        sources: [{ title: "CineMind", section: "Projects", url: "/projects/cinemind", excerpt: "The pgvector version remains local development." }],
      }),
    });
    renderPanel();
    await act(async () => {
      fireEvent.change(screen.getByRole("textbox"), { target: { value: "Is pgvector deployed?" } });
      fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    });
    expect(await screen.findByText("Search results")).toBeInTheDocument();
    expect(screen.queryByText("Sources")).not.toBeInTheDocument();
    expect(screen.getByText("The pgvector version remains local development.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /CineMind/ })).toHaveAttribute("href", "/projects/cinemind");
  });

  it.each([500, 503, 504, 429, 422])("renders readable errors for HTTP %s without exposing server bodies", async (status) => {
    mockFetch.mockResolvedValueOnce({ ok: false, status, text: async () => '{"detail":"private provider error"}' });
    renderPanel();
    await act(async () => {
      fireEvent.change(screen.getByRole("textbox"), { target: { value: "A question" } });
      fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    });
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).not.toContain("detail");
    expect(alert.textContent).not.toContain("private provider error");
    expect(alert.textContent).toMatch(/unavailable|too long|wait a minute|500 characters/);
    expect(screen.queryByText("Thinking...")).not.toBeInTheDocument();
  });

  it("stops a stalled request after the client deadline and leaves the input usable", async () => {
    vi.useFakeTimers();
    mockFetch.mockImplementation((_url, options) => new Promise((_resolve, reject) => {
      options.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    }));
    renderPanel();
    await act(async () => {
      fireEvent.change(screen.getByRole("textbox"), { target: { value: "A question" } });
      fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    });
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    expect(screen.getByRole("alert")).toHaveTextContent("The answer took too long");
    expect(screen.queryByText("Thinking...")).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Try again" } });
    expect(screen.getByRole("button", { name: "Submit question" })).toBeEnabled();
    vi.useRealTimers();
  });

  it("swallows AbortError without showing error", async () => {
    const abortError = new DOMException("Aborted", "AbortError");
    mockFetch.mockRejectedValueOnce(abortError);

    renderPanel();
    const textarea = screen.getByPlaceholderText("Ask about Burak's work...");

    await act(async () => {
      fireEvent.change(textarea, { target: { value: "test" } });
      fireEvent.keyDown(textarea, { key: "Enter" });
    });

    // Wait for the catch to fire
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });

    // No error message should be visible
    expect(screen.queryByText(/something went wrong/i)).not.toBeInTheDocument();
  });

  it("Escape key closes the panel", () => {
    const { onClose } = renderPanel();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("locks body scroll when open and restores on close", () => {
    document.body.style.overflow = "auto";
    const { rerender } = render(<AskAIPanel isOpen={true} onClose={() => {}} />);
    expect(document.body.style.overflow).toBe("hidden");

    rerender(<AskAIPanel isOpen={false} onClose={() => {}} />);
    expect(document.body.style.overflow).toBe("auto");
  });

  it("has aria-live region on content area", () => {
    renderPanel();
    const liveRegion = document.querySelector('[aria-live="polite"]');
    expect(liveRegion).toBeInTheDocument();
  });

  it("focuses the question immediately, including when initially open", () => {
    renderPanel();
    expect(screen.getByRole("textbox", { name: "Your question" })).toHaveFocus();
  });

  it("wraps Tab and Shift+Tab while skipping the disabled Send button", async () => {
    const user = userEvent.setup();
    renderPanel();
    const textarea = screen.getByRole("textbox", { name: "Your question" });
    const close = screen.getByRole("button", { name: "Close" });

    expect(screen.getByRole("button", { name: "Submit question" })).toBeDisabled();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(textarea).toHaveFocus();

    await user.type(textarea, "A question");
    const send = screen.getByRole("button", { name: "Submit question" });
    await user.tab();
    expect(send).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(send).toHaveFocus();
  });

  it("keeps focus inside while a response is loading", async () => {
    const user = userEvent.setup();
    mockFetch.mockImplementation(() => new Promise(() => {}));
    renderPanel();
    const textarea = screen.getByRole("textbox", { name: "Your question" });
    await user.type(textarea, "A question{Enter}");
    expect(screen.getByText("Thinking...")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit question" })).toBeDisabled();

    await user.tab();
    expect(screen.getByRole("button", { name: "New chat" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(textarea).toHaveFocus();
  });

  it("keeps focus in the question when suggestions or New chat disappear", async () => {
    const user = userEvent.setup();
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ answer: "Research summary", sources: [] }),
    });
    renderPanel();
    const textarea = screen.getByRole("textbox", { name: "Your question" });
    await user.click(screen.getByRole("button", { name: "What is Burak's research about?" }));
    await screen.findByText("Research summary");
    expect(textarea).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "New chat" }));
    expect(screen.queryByText("Research summary")).not.toBeInTheDocument();
    expect(textarea).toHaveFocus();
  });

  it.each(["Escape", "Close", "shortcut"])("restores focus to Ask AI after %s", async (method) => {
    const user = userEvent.setup();
    render(<Navbar />);
    const trigger = screen.getByRole("button", { name: "Ask AI" });
    await user.click(trigger);
    expect(screen.getByRole("textbox", { name: "Your question" })).toHaveFocus();

    if (method === "Close") {
      await user.click(screen.getByRole("button", { name: "Close" }));
    } else if (method === "shortcut") {
      await user.keyboard("{Control>}i{/Control}");
    } else {
      await user.keyboard("{Escape}");
    }

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("returns focus to the mobile menu toggle when its Ask AI button unmounts", async () => {
    const user = userEvent.setup();
    render(<Navbar />);
    const menuToggle = screen.getByRole("button", { name: "Toggle menu" });
    await user.click(menuToggle);
    await user.click(screen.getByText("Ask AI", { selector: "li button" }));
    expect(screen.queryByText("Ask AI", { selector: "li button" })).not.toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(menuToggle).toHaveFocus();
  });

  it("does not steal focus after a rapid open and close", () => {
    vi.useFakeTimers();
    try {
      render(<Navbar />);
      const trigger = screen.getByRole("button", { name: "Ask AI" });
      trigger.focus();
      fireEvent.click(trigger);
      fireEvent.keyDown(window, { key: "Escape" });
      act(() => vi.runOnlyPendingTimers());
      expect(trigger).toHaveFocus();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("uses a fallback when the original focus target is no longer available", () => {
    const background = render(
      <>
        <button key="original">Original opener</button>
        <button key="fallback">Fallback opener</button>
      </>
    );
    screen.getByRole("button", { name: "Original opener" }).focus();
    const fallback = screen.getByRole("button", { name: "Fallback opener" });
    const restoreFocusFallback = () => fallback.focus();
    const { rerender } = render(
      <AskAIPanel isOpen onClose={() => {}} restoreFocusFallback={restoreFocusFallback} />
    );
    background.rerender(<button key="fallback">Fallback opener</button>);

    rerender(
      <AskAIPanel isOpen={false} onClose={() => {}} restoreFocusFallback={restoreFocusFallback} />
    );
    expect(fallback).toHaveFocus();
  });

  it("restores background interaction, focus, and scrolling on unmount", () => {
    const background = render(<button>Background action</button>);
    const trigger = screen.getByRole("button", { name: "Background action" });
    trigger.focus();
    document.body.style.overflow = "auto";
    const { unmount } = renderPanel();
    expect(background.container).toHaveAttribute("inert");

    unmount();
    expect(background.container).not.toHaveAttribute("inert");
    expect(document.body.style.overflow).toBe("auto");
    expect(trigger).toHaveFocus();
  });
});
