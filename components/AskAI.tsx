"use client";

import { useState, useEffect, useRef, useCallback, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";

interface Source {
  title: string;
  section: string;
  url: string;
  excerpt?: string;
}

interface AnswerPart {
  text: string;
  source_numbers: number[];
  title?: string | null;
  recorded_status?: string | null;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  mode?: "answer" | "no_evidence" | "sources_only";
  parts?: AnswerPart[];
}

class AskAIRequestError extends Error {}

function cleanAnswerText(text: string): string {
  let cleaned = text;

  // Remove labeled source sections and everything after them
  cleaned = cleaned.replace(
    /\n?\s*(Relevant source URLs?|Source URLs?|Sources?|References?)\s*:[\s\S]*$/gi,
    ""
  );

  // Remove markdown links: [Title](https://...)
  cleaned = cleaned.replace(/\[.*?\]\(https?:\/\/[^\)]+\)/g, "");

  // Remove raw URLs (with optional leading bullet/dash)
  cleaned = cleaned.replace(/\s*[-*·]?\s*https?:\/\/[^\s)]+/g, "");

  // Clean up leftover bullet prefixes on now-empty lines
  cleaned = cleaned.replace(/\n\s*[-*·]\s*$/gm, "");

  // Clean up multiple consecutive newlines
  cleaned = cleaned.replace(/\n{3,}/g, "\n\n");

  // Remove trailing punctuation artifacts like ".- " left at end
  cleaned = cleaned.replace(/\.\s*-\s*$/, ".");

  return cleaned.trim();
}

const SUGGESTED_QUESTIONS = [
  "What kind of reinforcement learning work has Burak done?",
  "What is Burak's research about?",
  "What projects has Burak worked on?",
  "What is Burak's experience in AI-native networks?",
];

export function AskAIButton({ onClick, buttonRef }: {
  onClick: () => void;
  buttonRef?: React.Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-text-muted hover:text-text-primary border border-border rounded-[var(--radius-sm)] hover:bg-bg-elevated transition-colors duration-[var(--duration-fast)] cursor-pointer"
      aria-label="Ask AI"
      aria-haspopup="dialog"
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7z" />
        <path d="M9 21h6" />
        <path d="M10 21v1a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-1" />
      </svg>
      Ask AI
    </button>
  );
}

export function AskAIPanel({
  isOpen,
  onClose,
  restoreFocusFallback,
}: {
  isOpen: boolean;
  onClose: () => void;
  restoreFocusFallback?: () => void;
}) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const modalRootRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const loadingRef = useRef(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Portal must render only after client mount.
    setMounted(true);
    return () => { abortRef.current?.abort(); };
  }, []);

  useEffect(() => {
    if (!isOpen || !mounted) return;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const background = Array.from(document.body.children)
      .filter((element) => element !== modalRootRef.current)
      .map((element) => ({ element, wasInert: element.hasAttribute("inert") }));

    inputRef.current?.focus({ preventScroll: true });
    background.forEach(({ element }) => element.setAttribute("inert", ""));
    document.body.style.overflow = "hidden";

    return () => {
      background.forEach(({ element, wasInert }) => element.toggleAttribute("inert", wasInert));
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
      // The opener can disappear or become hidden when the viewport changes.
      if (previousFocus === document.body || document.activeElement !== previousFocus) {
        restoreFocusFallback?.();
      }
    };
  }, [isOpen, mounted, restoreFocusFallback]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, isOpen, mounted]);

  const submit = useCallback(
    async (q: string) => {
      const trimmed = q.trim();
      if (!trimmed || loadingRef.current) return;

      // Suggested questions disappear and Send becomes disabled during a request.
      inputRef.current?.focus({ preventScroll: true });
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: trimmed,
      };

      setMessages((prev) => [...prev, userMessage]);
      setQuestion("");
      setLoading(true);
      loadingRef.current = true;
      setError(null);
      let timedOut = false;
      const requestTimer = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, 30_000);

      try {
        const resp = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: trimmed }),
          signal: controller.signal,
        });

        if (!resp.ok) {
          const messages: Record<number, string> = {
            400: "Please enter a question before sending.",
            422: "Please keep your question between 1 and 500 characters.",
            429: "You’ve sent several questions recently. Please wait a minute and try again.",
            504: "The answer took too long. Please try again shortly.",
          };
          throw new AskAIRequestError(messages[resp.status] ?? "Ask AI is temporarily unavailable. Please try again shortly.");
        }

        const data = await resp.json();
        if (controller.signal.aborted) return;
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: cleanAnswerText(data.answer),
          sources: data.sources,
          mode: data.mode,
          parts: data.parts,
        };

        setMessages((prev) => [...prev, assistantMessage]);
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") {
          if (timedOut) setError("The answer took too long. Please try again shortly.");
          return;
        }
        setError(e instanceof AskAIRequestError ? e.message : "Couldn’t reach Ask AI. Please check your connection and try again.");
      } finally {
        window.clearTimeout(requestTimer);
        if (abortRef.current === controller) {
          loadingRef.current = false;
          setLoading(false);
          abortRef.current = null;
        }
      }
    },
    []
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit(question);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit(question);
    }
  };

  const handleNewChat = () => {
    inputRef.current?.focus({ preventScroll: true });
    setMessages([]);
    setError(null);
    setQuestion("");
  };

  const handleTabTrap = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusable = Array.from(panel.querySelectorAll<HTMLElement>(
      'button, a[href], textarea, [tabindex]'
    )).filter((element) =>
      element.tabIndex >= 0 &&
      !element.matches(":disabled") &&
      !element.closest("[hidden], [inert]")
    );
    if (!focusable.length) {
      e.preventDefault();
      panel.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || document.activeElement === panel)) {
      e.preventDefault();
      first.focus();
    }
  };

  if (!mounted) return null;

  const panel = (
    <div ref={modalRootRef}>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-[998] bg-black/40 backdrop-blur-sm transition-opacity duration-200 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        ref={panelRef}
        tabIndex={-1}
        inert={!isOpen}
        onKeyDown={handleTabTrap}
        className={`fixed top-0 right-0 z-[999] h-full w-full md:w-[420px] bg-bg-primary border-l border-border shadow-lg flex flex-col transition-transform duration-300 ease-[var(--ease-out)] ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-modal={isOpen || undefined}
        aria-label="Ask AI"
        aria-hidden={!isOpen}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-accent-text"
            >
              <path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7z" />
              <path d="M9 21h6" />
            </svg>
            <h2 className="text-sm font-semibold text-text-primary">Ask AI</h2>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleNewChat}
                className="p-1.5 rounded-[var(--radius-sm)] text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors cursor-pointer"
                aria-label="New chat"
                title="New chat"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-[var(--radius-sm)] text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors cursor-pointer"
              aria-label="Close"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4" aria-live="polite" aria-atomic="false">
          {/* Suggested questions (only when no messages) */}
          {messages.length === 0 && !loading && !error && (
            <div className="mb-4">
              <p className="text-[10px] font-medium text-text-muted uppercase tracking-widest mb-3">
                Suggested questions
              </p>
              <div className="space-y-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => submit(q)}
                    className="w-full text-left px-3 py-2.5 text-xs text-text-secondary hover:text-text-primary border border-border rounded-[var(--radius-sm)] hover:bg-bg-elevated transition-colors cursor-pointer leading-relaxed"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Messages */}
          {messages.map((msg) => (
            <div key={msg.id} className="mb-4">
              {msg.role === "user" ? (
                <div className="flex justify-end">
                  <div className="max-w-[85%] px-3 py-2.5 rounded-[var(--radius-sm)] bg-accent/10 border border-accent/20 text-sm text-text-primary">
                    {msg.content}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {msg.mode !== "sources_only" && msg.parts && msg.parts.length > 0 ? (
                    <ol className="space-y-4" aria-label="Answer points">
                      {msg.parts.map((part, index) => (
                        <li key={index} className="text-sm leading-relaxed">
                          {part.title && <h3 className="mb-1 font-semibold text-text-primary">{part.title}</h3>}
                          <p className="text-text-secondary whitespace-pre-wrap">
                            {cleanAnswerText(part.text)}{" "}
                            {part.source_numbers.filter((number) => Number.isInteger(number) && number > 0 && msg.sources?.[number - 1]).map((number) => (
                              <a
                                key={number}
                                href={`#ask-${msg.id}-source-${number}`}
                                aria-label={`Source ${number}: ${msg.sources![number - 1].title}`}
                                className="ml-1 inline-block text-accent-text underline-offset-2 hover:underline"
                                onClick={(event) => {
                                  const target = document.getElementById(`ask-${msg.id}-source-${number}`);
                                  if (target) {
                                    event.preventDefault();
                                    target.focus({ preventScroll: true });
                                    target.scrollIntoView({ block: "nearest" });
                                  }
                                }}
                              >
                                [{number}]
                              </a>
                            ))}
                          </p>
                          {part.recorded_status && (
                            <p className="mt-1 text-xs text-text-muted">
                              Listed status: {part.recorded_status}
                            </p>
                          )}
                        </li>
                      ))}
                    </ol>
                  ) : msg.content ? (
                    <div className="text-sm text-text-secondary leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="text-sm text-text-muted italic">
                      I could not find relevant information on the website.
                    </div>
                  )}
                  {msg.sources && msg.sources.length > 0 && (
                    <div>
                      <p className="text-[10px] font-medium text-text-muted uppercase tracking-widest mb-2">
                        {msg.mode === "sources_only" ? "Search results" : "Sources"}
                      </p>
                      <div className="space-y-1.5">
                        {msg.sources.map((source, index) => (
                          <a
                            key={source.url + source.title}
                            id={`ask-${msg.id}-source-${index + 1}`}
                            href={source.url}
                            className="block px-3 py-2 rounded-[var(--radius-sm)] border border-border hover:bg-bg-elevated transition-colors"
                          >
                            <p className="text-xs font-medium text-text-primary">
                              {msg.parts && msg.parts.length > 0 && msg.mode !== "sources_only" && (
                                <span className="mr-1 text-accent-text" aria-hidden="true">[{index + 1}]</span>
                              )}
                              {source.title}
                            </p>
                            <p className="text-[10px] text-text-muted">
                              {source.section}
                            </p>
                            {source.excerpt && (
                              <blockquote className="mt-2 border-l-2 border-accent/40 pl-2 text-xs leading-relaxed whitespace-pre-wrap text-text-secondary">
                                {source.excerpt}
                              </blockquote>
                            )}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Loading */}
          {loading && (
            <div className="flex items-center gap-2 py-4">
              <div className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse" />
              <div className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse [animation-delay:0.2s]" />
              <div className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse [animation-delay:0.4s]" />
              <span className="text-xs text-text-muted ml-1">Thinking...</span>
            </div>
          )}

          {/* Error */}
          {error && (
            <div role="alert" className="py-3 px-3 rounded-[var(--radius-sm)] border border-error/30 bg-error/5 text-xs text-error">
              {error}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="shrink-0 border-t border-border px-5 py-4"
        >
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about Burak's work..."
              aria-label="Your question"
              rows={1}
              className="flex-1 resize-none px-3 py-2.5 text-sm text-text-primary bg-bg-secondary border border-border rounded-[var(--radius-sm)] placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-text"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="p-2.5 rounded-[var(--radius-sm)] bg-accent text-white hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
              aria-label="Submit question"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>
          <p className="mt-2 text-[10px] text-text-muted">
            Press Enter to send · Cmd+I to toggle
          </p>
        </form>
      </div>
    </div>
  );

  return createPortal(panel, document.body);
}

export function useAskAI() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "i") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
  };
}
