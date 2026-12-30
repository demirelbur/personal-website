export const publicationTypes = {
  journal: "Journal Article",
  conference: "Conference Paper",
  techreport: "Technical Report",
  preprint: "Preprint",
  patent: "Patent",
};

export const publicationUrls = (publication) => [...new Set([
  publication.doi && `https://doi.org/${publication.doi}`,
  publication.link, ...Object.values(publication.links ?? {}),
].filter((url) => typeof url === "string" && /^https?:\/\//.test(url)))];

export function enrichConcepts(concepts, data) {
  const { publications, projects, knowledgeEvidence } = data;
  const publicationById = new Map(publications.map((p) => [p.id, p]));
  const projectFiles = new Map(projects.map((p) => [p.slug, `projects/${p.slug}.md`]));
  for (const entry of concepts) {
    entry.id = entry.file.replace(/\.md$/, "");
    entry.url = entry.metadata.sources[0].resource;
    entry.topics = [...(data.knowledgeTopicAssignments?.[entry.id] ?? [])];
    if (new Set(entry.topics).size !== entry.topics.length || entry.topics.some((topic) => !data.knowledgeTopics.includes(topic))) {
      throw new Error(`Invalid or duplicate knowledge topic: ${entry.id}`);
    }
    entry.metadata.tags = [...new Set([...entry.metadata.tags.map((tag) => tag.toLowerCase().trim()), ...entry.topics.map((tag) => tag.toLowerCase())])];
    entry.related = [];
    const pubId = entry.file.split("/").at(-1).replace(/\.md$/, "");
    const publication = publicationById.get(pubId);
    if (publication) {
      entry.metadata.type = publicationTypes[publication.type];
      if (!entry.metadata.type) throw new Error(`Unknown publication type: ${publication.type}`);
      entry.publicationStatus = publication.publicationStatus ?? (publication.type === "patent" ? "listed" : publication.type === "preprint" ? "preprint" : "published");
      entry.references = publicationUrls(publication);
      entry.searchBody = [
        `Authors: ${publication.authors}. Venue: ${publication.venue}. Year: ${publication.year}.`,
        publication.doi && `DOI: ${publication.doi}.`,
        publication.volume && `Volume: ${publication.volume}.`, publication.pages && `Pages: ${publication.pages}.`,
        publication.summary, publication.abstract || publication.description,
      ].filter(Boolean).join("\n\n");
      entry.body += `\n\n## Publication status\n\n${entry.publicationStatus}${publication.type === "patent" ? "; a listing does not establish granted status" : ""}.\n`;
      entry.searchBody += `\n\nPublication status: ${entry.publicationStatus}.`;
      entry.year = publication.year;
      entry.venue = publication.venue;
      entry.authors = publication.authors;
      entry.section = data.copy.pages.research.categories[publication.type === "techreport" ? "techreports" : publication.type === "patent" ? "patents" : publication.type]
        ?? (publication.type === "preprint" ? "Preprint Publications" : "Research");
    }
    const project = projects.find((p) => projectFiles.get(p.slug) === entry.file);
    if (project) {
      const links = [...(project.links ?? []), ...(project.demo ? [project.demo] : [])].map((item) => item.url);
      entry.references = links;
      entry.related = publications.filter((p) => publicationUrls(p).some((url) => links.includes(url)))
        .map((p) => `${p.type === "patent" ? "patents" : "publications"}/${p.id}`);
      const evidence = knowledgeEvidence?.projects[project.slug];
      if (evidence) {
        entry.deploymentStatus = evidence.deploymentStatus;
        entry.body += `\n\n## Deployment and evidence scope\n\n${evidence.deploymentStatus}. ${evidence.note}${evidence.confirmation ? "[^owner-release-confirmation]" : ""}\n`;
        if (evidence.confirmation) {
          entry.metadata.sources.push(evidence.confirmation);
          entry.body += `\n[^owner-release-confirmation]: ${evidence.confirmation.resource}.\n`;
        }
      }
      entry.section = "Projects";
    }
    if (entry.metadata.type === "Blog Post") {
      entry.related = publications.filter((p) => publicationUrls(p).some((url) => entry.references.includes(url)))
        .map((p) => `${p.type === "patent" ? "patents" : "publications"}/${p.id}`);
    }
    entry.referenceChecks = (knowledgeEvidence?.referenceChecks ?? []).filter((check) => entry.references?.includes(check.resource));
  }
  // Relationships follow explicit project/blog references, with reciprocal links.
  for (const entry of concepts) {
    for (const relatedId of entry.related) {
      const related = concepts.find((item) => item.id === relatedId);
      if (related && !related.related.includes(entry.id)) related.related.push(entry.id);
    }
  }
  for (const entry of concepts) {
    entry.metadata["x-burak-topics"] = entry.topics;
    if (entry.publicationStatus) entry.metadata["x-burak-publication-status"] = entry.publicationStatus;
    if (entry.deploymentStatus) entry.metadata["x-burak-deployment-status"] = entry.deploymentStatus;
    if (entry.year) entry.metadata["x-burak-year"] = entry.year;
    if (entry.publishedOn) entry.metadata["x-burak-published-on"] = entry.publishedOn;
    if (entry.venue) entry.metadata["x-burak-venue"] = entry.venue;
    if (entry.authors) entry.metadata["x-burak-authors"] = entry.authors;
    entry.metadata["x-burak-reference-checks"] = entry.referenceChecks;
    entry.metadata["x-burak-related"] = entry.related.map((id) => `/${id}.md`);
    if (entry.related.length) {
      entry.body += `\n\n## Related entries\n\n${entry.related.map((id) => {
        const title = concepts.find((item) => item.id === id).metadata.title.replace(/[\[\]]/g, "");
        return `- [${title}](/${id}.md)`;
      }).join("\n")}\n`;
    }
    entry.searchBody ??= entry.body;
    if (entry.related.length) entry.searchBody += `\n\nRelated entries: ${entry.related.map((id) => concepts.find((item) => item.id === id).metadata.title).join("; ")}.`;
  }
  return concepts;
}
