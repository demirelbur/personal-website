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
