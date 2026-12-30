import { createPageMetadata, projectSharePage } from "@/lib/site-metadata";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Section } from "@/components/layout/Section";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PostBody } from "@/components/ui/PostBody";
import { DistributedRLCaseStudy } from "@/components/projects/DistributedRLCaseStudy";
import { LinkAdaptationCaseStudy } from "@/components/projects/LinkAdaptationCaseStudy";
import { projects } from "@/content/projects";
import { copy } from "@/content/copy";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) return {};
  return createPageMetadata(projectSharePage(project));
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) notFound();

  const labels = copy.pages.projectDetail.labels;

  return (
    <div className="pt-[72px]">
      <Section>
        <Link
          href="/projects"
          className="inline-flex items-center text-sm font-medium text-accent-text hover:text-accent-text-hover transition-colors duration-[var(--duration-fast)] mb-8"
        >
          {copy.nav.backToProjects}
        </Link>

        {/* Dedicated case studies */}
        {project.slug === "distributed-rl-training" ? (
          <DistributedRLCaseStudy project={project} />
        ) : project.slug === "ai-native-link-adaptation" ? (
          <LinkAdaptationCaseStudy project={project} />
        ) : project.body ? (
          <article className="max-w-2xl">
            <h1 className="text-[36px] leading-[44px] md:text-[40px] md:leading-[48px] font-bold tracking-tight">
              {project.title}
            </h1>
            <p className="mt-4 text-lg text-text-secondary leading-relaxed">
              {project.description}
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {project.tech.map((t) => (
                <Badge key={t} label={t} />
              ))}
            </div>

            {project.demo && (
              <div className="mt-5">
                <Button href={project.demo.url} external className="min-h-[44px]">
                  {project.demo.label}
                  <span aria-hidden="true" className="ml-2">↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </Button>
              </div>
            )}

            <div className="mt-12">
              <PostBody content={project.body} />
              {project.links && project.links.length > 0 && (
                <div className="mt-10">
                  <h2 className="text-xs font-medium text-text-muted uppercase tracking-widest mb-4">
                    {labels.links}
                  </h2>
                  <ul className="space-y-2">
                    {project.links.map((link) => (
                      <li key={link.url}>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-text-secondary hover:text-accent-text transition-colors duration-[var(--duration-fast)]"
                        >
                          {link.label} <span className="text-accent-text">→</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </article>
        ) : (
          <article className="max-w-2xl">
            <h1 className="text-[36px] leading-[44px] md:text-[40px] md:leading-[48px] font-bold tracking-tight">
              {project.title}
            </h1>
            <p className="mt-4 text-lg text-text-secondary leading-relaxed">
              {project.description}
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {project.tech.map((t) => (
                <Badge key={t} label={t} />
              ))}
            </div>

            <div className="mt-12 space-y-8">
              <div>
                <h2 className="text-xs font-medium text-text-muted uppercase tracking-widest mb-3">
                  {labels.problem}
                </h2>
                <p className="text-text-secondary leading-relaxed">
                  {project.problem}
                </p>
              </div>

              <div>
                <h2 className="text-xs font-medium text-text-muted uppercase tracking-widest mb-3">
                  {labels.solution}
                </h2>
                <p className="text-text-secondary leading-relaxed">
                  {project.solution}
                </p>
              </div>

              <div>
                <h2 className="text-xs font-medium text-text-muted uppercase tracking-widest mb-3">
                  {labels.impact}
                </h2>
                <p className="text-accent-text font-medium text-lg">
                  {project.outcome}
                </p>
              </div>

              {project.links && project.links.length > 0 && (
                <div>
                  <h2 className="text-xs font-medium text-text-muted uppercase tracking-widest mb-4">
                    {labels.links}
                  </h2>
                  <ul className="space-y-2">
                    {project.links.map((link) => (
                      <li key={link.url}>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-text-secondary hover:text-accent-text transition-colors duration-[var(--duration-fast)]"
                        >
                          {link.label} <span className="text-accent-text">→</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </article>
        )}
      </Section>
    </div>
  );
}
