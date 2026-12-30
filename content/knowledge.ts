/** Scoped evidence checks. These are not blanket verification of an entry. */
export const knowledgeEvidence = {
  statistics: {
    observedOn: "2026-12-30",
    note: "750+ citations is the figure shown on the website, observed on 2026-12-30. An exact live citation count and the date of the underlying Scholar measurement are not available.",
  },
  projects: {
    "cinemind": {
      deploymentStatus: "Live application; pgvector version remains local development",
      note: "The website owner confirmed on 2026-12-30 that the newer pgvector version is still local development. A feature in the repository README is not proof of deployment.",
      confirmation: { id: "owner-release-confirmation", resource: "Website owner confirmation on 2026-12-30", author: "human:burak-demirel", title: "CineMind release status" },
    },
    "ai-native-link-adaptation": { deploymentStatus: "Production deployment reported in the case study", note: "Project-specific impact figures are the author's reported results. Related research benchmarks and operator announcements have their own measurement conditions." },
    "distributed-rl-training": { deploymentStatus: "Research and training platform", note: "The reported 20× training improvement is relative to the case study's single-node baseline." },
    "agentic-ai-networks": { deploymentStatus: "Research architecture", note: "The case study describes the architecture and research contribution; it does not establish a commercial deployment." },
  },
  referenceChecks: [
    { resource: "https://github.com/demirelbur/cinemind", at: "2026-12-30", by: "knowledge-source-audit/1.0", result: "scope-limited", scope: "README describes a two-agent PostgreSQL application and pgvector functionality. Deployment of pgvector is not established by the README; owner confirmation says it remains local development." },
    { resource: "https://arxiv.org/abs/2507.06602", at: "2026-12-30", by: "knowledge-source-audit/1.0", result: "matched", scope: "Checked title, four authors, and the generalization/domain-randomization/distributed-training topic against the abstract page. This is not verification of the full case study or live-network impact claims." },
    { resource: "https://arxiv.org/abs/2611.31223", at: "2026-12-30", by: "knowledge-source-audit/1.0", result: "unavailable", scope: "The research tool could not retrieve the abstract page. Acceptance wording is retained from the website; no independent publication-status verification is asserted." },
    { resource: "https://digital-library.theiet.org/doi/book/10.1049/pbce104e", at: "2026-12-30", by: "knowledge-source-audit/1.0", result: "unavailable", scope: "The research tool could not retrieve the publisher page. Bibliographic fields remain sourced to the website." },
  ],
};
