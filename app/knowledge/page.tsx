import catalog from "@/public/knowledge-catalog.json";
import { KnowledgeBrowser } from "@/components/KnowledgeBrowser";
import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { createPageMetadata, sitePages } from "@/lib/site-metadata";

export const metadata = createPageMetadata(sitePages.knowledge);

export default function KnowledgePage() {
  return (
    <div className="pt-[72px]">
      <Section>
        <SectionHeading as="h1" title="Knowledge Base" subtitle="Explore the ideas, systems, and research behind my work. Every entry links back to its source." />
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[var(--radius-md)] border border-border bg-bg-secondary p-4">
          <p className="max-w-2xl text-sm text-text-secondary leading-relaxed">
            Browse by topic or follow the connections between projects and publications.
            For use in AI tools, the same knowledge is available as structured Markdown in Open Knowledge Format.
          </p>
          <Button href="/knowledge/index.md" variant="secondary" className="shrink-0 whitespace-nowrap">Open OKF index</Button>
        </div>
        <KnowledgeBrowser entries={catalog} />
      </Section>
    </div>
  );
}
