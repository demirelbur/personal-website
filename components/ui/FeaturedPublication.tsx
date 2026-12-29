import { publications } from "@/content/publications";
import { Button } from "@/components/ui/Button";

export function FeaturedPublication({
  as: Heading = "h3",
}: {
  as?: "h2" | "h3";
}) {
  const publication = publications.find((paper) => paper.featured);
  if (!publication) return null;

  return (
    <article className="mb-4 rounded-[var(--radius-lg)] border border-accent/30 bg-bg-primary p-4 md:p-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent-text">
        Featured publication
      </p>
      <p className="mt-3 text-sm font-medium text-text-secondary">
        {publication.venue} · {publication.year}
      </p>
      <Heading className="mt-2 max-w-3xl text-xl font-semibold leading-snug tracking-tight text-text-primary md:text-2xl">
        {publication.title}
      </Heading>
      <p className="mt-3 text-xs text-text-muted">{publication.authors}</p>
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-text-secondary">
        {publication.summary}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        {publication.links?.arxiv && (
          <Button href={publication.links.arxiv} external className="min-h-11">
            Read preprint
          </Button>
        )}
        {publication.links?.pdf && (
          <Button href={publication.links.pdf} external variant="secondary" className="min-h-11">
            View PDF
          </Button>
        )}
      </div>
    </article>
  );
}
