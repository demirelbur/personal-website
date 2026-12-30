export interface KnowledgeEntry {
  id: string;
  title: string;
  description: string;
  type: string;
  topics: string[];
  sourceUrl: string;
  markdownUrl: string;
  related: string[];
  publicationStatus: string | null;
  deploymentStatus: string | null;
  generatedAt: string;
  year: number | null;
  publishedOn: string | null;
  venue: string | null;
  authors: string | null;
  sources: { id: string; resource: string; title: string }[];
  referenceChecks: { resource: string; at: string; result: string; scope: string }[];
}

export const websitePath = (url: string) => url.replace(/^https:\/\/burakdemirel\.dev(?=\/)/, "");

// Only explicit relationships count. Shared topics never create an edge.
// Accept either direction, collapse reciprocal links, and omit dangling/self links.
export function relatedKnowledge(entry: KnowledgeEntry, entries: KnowledgeEntry[]) {
  const outgoing = new Set(entry.related);
  return entries.filter((candidate) => candidate.id !== entry.id
    && (outgoing.has(candidate.id) || candidate.related.includes(entry.id)));
}

export function defaultKnowledgeFocus(entries: KnowledgeEntry[], allEntries: KnowledgeEntry[]) {
  return entries.reduce<KnowledgeEntry | undefined>((best, entry) => !best
    || relatedKnowledge(entry, allEntries).length > relatedKnowledge(best, allEntries).length ? entry : best, undefined);
}
