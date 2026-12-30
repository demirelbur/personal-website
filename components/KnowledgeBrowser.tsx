"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { defaultKnowledgeFocus, websitePath, type KnowledgeEntry } from "@/lib/knowledge";
export type { KnowledgeEntry } from "@/lib/knowledge";

const KnowledgeMap = dynamic(() => import("@/components/KnowledgeMap"), {
  ssr: false,
  loading: () => <p role="status" className="rounded-[var(--radius-md)] border border-border p-5 text-text-secondary">Loading connection map…</p>,
});

const control = "mt-1 w-full min-h-[44px] rounded-[var(--radius-sm)] border border-border bg-bg-primary px-3 text-sm text-text-primary";
const linkStyle = "inline-flex min-h-[44px] items-center text-sm text-accent-text hover:underline";

export function KnowledgeBrowser({ entries }: { entries: KnowledgeEntry[] }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const [type, setType] = useState("");
  const [view, setView] = useState<"list" | "map">("list");
  const [focusId, setFocusId] = useState("");
  const mapToggle = useRef<HTMLButtonElement>(null);
  const topics = [...new Set(entries.flatMap((entry) => entry.topics))].sort();
  const types = [...new Set(entries.map((entry) => entry.type))].sort();
  const words = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const filtered = entries.filter((entry) => (!topic || entry.topics.includes(topic)) && (!type || entry.type === type)
    && words.every((word) => `${entry.title} ${entry.description} ${entry.topics.join(" ")}`.toLocaleLowerCase().includes(word)));
  const clear = () => { setQuery(""); setTopic(""); setType(""); };
  const focused = filtered.find((entry) => entry.id === focusId) ?? defaultKnowledgeFocus(filtered, entries);
  const explore = (id: string) => {
    if (!filtered.some((entry) => entry.id === id)) clear();
    setFocusId(id);
    setView("map");
    // The originating list/inspector button can unmount when the view changes.
    mapToggle.current?.focus();
  };
  return (
    <>
      <div role="search" aria-label="Knowledge filters" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <label className="text-sm text-text-secondary">Search knowledge
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search titles, descriptions, topics…" className={control} />
        </label>
        <label className="text-sm text-text-secondary">Topic
          <select value={topic} onChange={(event) => setTopic(event.target.value)} className={control}>
            <option value="">All topics</option>
            {topics.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="text-sm text-text-secondary">Entry type
          <select value={type} onChange={(event) => setType(event.target.value)} className={control}>
            <option value="">All types</option>
            {types.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
      </div>
      <div className="my-3 flex min-h-[44px] flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-text-muted">{filtered.length} of {entries.length} entries</p>
        <div className="flex flex-wrap items-center gap-3">
          {(query || topic || type) && <button type="button" className={`${linkStyle} cursor-pointer`} onClick={clear}>Clear filters</button>}
          <div role="group" aria-label="Knowledge view" className="inline-flex rounded-[var(--radius-sm)] border border-border bg-bg-secondary p-1">
            {(["list", "map"] as const).map((mode) => <button key={mode} ref={mode === "map" ? mapToggle : undefined} type="button" aria-pressed={view === mode}
              onClick={() => setView(mode)} className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[4px] px-3 text-sm font-medium ${view === mode ? "bg-accent-soft text-accent-text" : "text-text-secondary hover:text-text-primary"}`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                {mode === "list" ? <path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1" /> : <><path d="m7 12 10-6M7 12l10 6" /><circle cx="5" cy="12" r="3" /><circle cx="19" cy="5" r="3" /><circle cx="19" cy="19" r="3" /></>}
              </svg>
              {mode === "list" ? "List" : "Map"}
            </button>)}
          </div>
        </div>
      </div>
      {filtered.length === 0 && <p className="py-5 text-text-secondary">No matching entries. Try a broader search or clear the filters.</p>}
      {view === "map" && focused && <KnowledgeMap entries={entries} focusEntries={filtered} focused={focused} onExplore={explore} onFocusChange={setFocusId} />}
      {view === "list" && <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((entry) => (
          <article key={entry.id} className="min-w-0 flex flex-col rounded-[var(--radius-md)] border border-border bg-bg-secondary p-4">
            <p className="text-xs text-text-muted">{entry.type}{entry.publicationStatus ? ` · ${entry.publicationStatus}` : ""}</p>
            <h2 className="mt-2 text-lg font-semibold leading-snug text-text-primary">{entry.title}</h2>
            {(entry.publishedOn || entry.year || entry.venue) && <p className="mt-1 text-xs text-text-muted">
              {[entry.publishedOn ?? entry.year, entry.venue].filter(Boolean).join(" · ")}
            </p>}
            <p className="mt-2 text-sm text-text-secondary leading-relaxed">{entry.description}</p>
            {entry.deploymentStatus && <p className="mt-2 text-sm text-text-secondary"><span className="font-medium text-text-primary">Status: </span>{entry.deploymentStatus}</p>}
            <ul aria-label="Topics" className="mt-3 flex flex-wrap gap-1.5">
              {entry.topics.map((item) => <li key={item} className="rounded-full border border-border px-2 py-1 text-xs text-text-muted">{item}</li>)}
            </ul>
            <details className="mt-3 text-sm text-text-secondary">
              <summary className="min-h-[44px] py-2 cursor-pointer text-text-primary">Sources and context</summary>
              {entry.authors && <p className="mb-2">Authors: {entry.authors}</p>}
              <p className="mb-2">Content updated {entry.generatedAt.slice(0, 10)}. This is an export date, not independent fact-checking.</p>
              <ul className="space-y-2">
                {entry.sources.map((source) => <li key={source.id}>{/^https?:\/\//.test(source.resource)
                  ? <a href={source.resource} className="text-accent-text hover:underline">{source.title}</a>
                  : source.resource}</li>)}
              </ul>
              {entry.referenceChecks.map((check) => <p key={check.resource} className="mt-2 leading-relaxed">
                Reference check ({check.at}, {check.result}): {check.scope}
              </p>)}
              {entry.related.length > 0 && <div className="mt-3">
                <p className="font-medium text-text-primary">Related entries</p>
                <ul className="mt-1 space-y-2">{entry.related.map((id) => {
                  const related = entries.find((item) => item.id === id);
                  return related ? <li key={id}><a href={websitePath(related.sourceUrl)} className="text-accent-text hover:underline">{related.title}</a></li> : null;
                })}</ul>
              </div>}
            </details>
            <div className="mt-auto pt-3 flex flex-wrap gap-x-4">
              <a href={websitePath(entry.sourceUrl)} className={linkStyle}>Read on website <span aria-hidden="true">→</span></a>
              <a href={entry.markdownUrl} className={linkStyle}>View OKF entry</a>
              {entry.related.length > 0 && <button type="button" onClick={() => explore(entry.id)} className={`${linkStyle} cursor-pointer`}>Explore connections</button>}
            </div>
          </article>
        ))}
      </div>}
    </>
  );
}
