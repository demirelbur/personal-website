"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Background, Controls, Handle, Position, ReactFlow, type Edge, type Node, type NodeProps } from "@xyflow/react";
import { relatedKnowledge, websitePath, type KnowledgeEntry } from "@/lib/knowledge";
import styles from "./KnowledgeMap.module.css";

type EntryNode = Node<{ entry: KnowledgeEntry; isFocus: boolean; compact: boolean }, "entry">;

function category(type: string) {
  return ({ Project: "project", "Journal Article": "journal", "Conference Paper": "conference", "Technical Report": "report", "Blog Post": "blog" } as Record<string, string>)[type] ?? "other";
}

const EntryCard = memo(function EntryCard({ data, selected }: NodeProps<EntryNode>) {
  return <div className={styles.node} data-kind={category(data.entry.type)} data-selected={selected}>
    <Handle type="target" position={Position.Left} isConnectable={false} className={styles.handle} />
    <div className={styles.nodeMeta}>
      <span className={styles.dot} aria-hidden="true" />
      <span>{data.entry.type}</span>
      {data.isFocus && <span className={styles.focusBadge}>Focus</span>}
    </div>
    <div className={styles.nodeTitle}>{data.entry.title}</div>
    <div className={styles.nodeFooter}>{data.entry.publishedOn?.slice(0, 4) ?? data.entry.year ?? ""}{data.entry.publicationStatus ? ` · ${data.entry.publicationStatus}` : ""}<span aria-hidden="true">↗</span></div>
    <Handle type="source" position={data.compact ? Position.Left : Position.Right} isConnectable={false} className={styles.handle} />
  </div>;
});

const nodeTypes = { entry: EntryCard };
// React Flow 13 uses pixels for numeric padding; leave room for focus rings and controls.
const fitOptions = { padding: { top: 24, bottom: 64, left: 24, right: 24 }, maxZoom: 1.1, minZoom: 0.35, duration: 0 };

export default function KnowledgeMap({ entries, focusEntries, focused, onExplore, onFocusChange }: {
  entries: KnowledgeEntry[];
  focusEntries: KnowledgeEntry[];
  focused: KnowledgeEntry;
  onExplore: (id: string) => void;
  onFocusChange: (id: string) => void;
}) {
  const [selection, setSelection] = useState({ focusId: focused.id, id: focused.id });
  const [compact, setCompact] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const related = useMemo(() => relatedKnowledge(focused, entries), [focused, entries]);
  const visible = useMemo(() => [focused, ...related], [focused, related]);
  const selected = (selection.focusId === focused.id && visible.find((entry) => entry.id === selection.id)) || focused;
  const select = useCallback((id: string) => setSelection({ focusId: focused.id, id }), [focused.id]);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setCompact(entry.contentRect.width < 600));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const nodes = useMemo<EntryNode[]>(() => visible.map((entry, index) => ({
    id: entry.id,
    type: "entry",
    position: compact ? { x: 60, y: index * 176 }
      : { x: index === 0 ? 0 : 420, y: index === 0 ? Math.max(0, (related.length - 1) * 88) : (index - 1) * 176 },
    data: { entry, isFocus: index === 0, compact },
    selected: entry.id === selected.id,
    ariaRole: "button",
    ariaLabel: `Show details: ${entry.title}, ${entry.type}`,
    domAttributes: {
      "aria-pressed": entry.id === selected.id,
      onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(entry.id); }
      },
    },
  })), [visible, related.length, compact, selected.id, select]);

  const edges = useMemo<Edge[]>(() => related.map((entry) => ({
    id: `${focused.id}--${entry.id}`, source: focused.id, target: entry.id,
    type: compact ? "smoothstep" : "default",
    style: { stroke: "var(--accent-text)", strokeWidth: 1.6, opacity: 0.65 },
    focusable: false, selectable: false,
    ariaLabel: `${focused.title} is linked to ${entry.title}`,
  })), [focused, related, compact]);
  const legend = [...new Set(visible.map((entry) => entry.type))];

  return <section aria-label="Knowledge connection map" className={styles.map}>
    <div className={styles.toolbar}>
      <div>
        <p className={styles.eyebrow}>Follow the ideas</p>
        <h2 className={styles.heading}>Connection explorer</h2>
        <p className={styles.hint}>Select an entry to discover the work connected to it.</p>
      </div>
      <label className={styles.focusLabel}>Focus entry
        <select value={focused.id} onChange={(event) => onFocusChange(event.target.value)} className={styles.select}>
          {focusEntries.map((entry) => <option key={entry.id} value={entry.id}>{entry.title}</option>)}
        </select>
      </label>
    </div>
    <div className={styles.mapSummary}>
      <p>{related.length} direct {related.length === 1 ? "connection" : "connections"}</p>
      <ul aria-label="Map legend" className={styles.legend}>
        {legend.map((type) => <li key={type} data-kind={category(type)}><span className={styles.dot} aria-hidden="true" />{type}</li>)}
      </ul>
    </div>
    <div ref={stage} className={styles.stage} data-isolated={related.length === 0}>
      <ReactFlow<EntryNode> key={`${focused.id}-${compact}`} nodes={nodes} edges={edges} nodeTypes={nodeTypes}
        onNodeClick={(_, node) => select(node.id)}
        nodesDraggable={false} nodesConnectable={false} nodesFocusable edgesFocusable={false}
        elementsSelectable={false} deleteKeyCode={null} selectionOnDrag={false}
        fitView fitViewOptions={fitOptions} minZoom={0.3} maxZoom={1.8}
        zoomOnScroll={false} zoomOnDoubleClick={false} preventScrolling={false}
        panOnDrag={[0, 1]} attributionPosition="bottom-right"
        ariaLabelConfig={{ "node.a11yDescription.default": "Press Enter or Space to show entry details. Tab moves to the next entry." }}>
        <Background gap={24} size={1} color="var(--border-color)" />
        <Controls position="bottom-left" orientation="horizontal" showInteractive={false} fitViewOptions={fitOptions} aria-label="Map zoom controls" />
      </ReactFlow>
    </div>
    <div className={styles.instructions}>
      <p>Drag to pan · Use + / − to zoom · Tab, then Enter to select</p>
      <p>Lines show links recorded in the content. Shared topics alone do not create a connection.</p>
    </div>
    {focusEntries.length !== entries.length && <p className={styles.filterNote}>Filters choose the focus entry. Linked entries remain visible for context.</p>}
    <div className={styles.details}>
      <article aria-label="Selected entry" className={styles.inspector}>
        <p className={styles.eyebrow}>Selected entry <span aria-live="polite" className="sr-only">: {selected.title}</span></p>
        <p className={styles.meta}>{selected.type}{selected.publicationStatus ? ` · ${selected.publicationStatus}` : ""}</p>
        <h3>{selected.title}</h3>
        {(selected.year || selected.publishedOn || selected.venue) && <p className={styles.meta}>{[selected.publishedOn ?? selected.year, selected.venue].filter(Boolean).join(" · ")}</p>}
        <p className={styles.description}>{selected.description}</p>
        {selected.deploymentStatus && <p className={styles.description}><strong>Status: </strong>{selected.deploymentStatus}</p>}
        <ul aria-label="Selected entry topics" className={styles.topics}>{selected.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
        <div className={styles.actions}>
          <a href={websitePath(selected.sourceUrl)}>Read on website <span aria-hidden="true">→</span></a>
          <a href={selected.markdownUrl}>View OKF entry</a>
          {selected.id !== focused.id && <button type="button" onClick={() => onExplore(selected.id)}>Explore its connections</button>}
        </div>
      </article>
      <nav aria-label="Connections in this map" className={styles.connections}>
        <h3>Connected to the focus entry</h3>
        <p className={styles.hint}>The same connections, available as a list.</p>
        {related.length ? <ul>{related.map((entry) => <li key={entry.id}>
          <button type="button" onClick={() => select(entry.id)} aria-pressed={selected.id === entry.id}>
            <span className={styles.meta}>{entry.type}</span>
            <span>{entry.title}</span>
          </button>
        </li>)}</ul> : <p className={styles.empty}>No direct connections are recorded for this entry yet. You can still read its content and sources.</p>}
      </nav>
    </div>
  </section>;
}
