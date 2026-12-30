---
type: Project
title: CineMind
description: A full-stack AI movie recommendation app that turns natural-language preferences into personalized suggestions with explanations and rich movie details.
resource: https://burakdemirel.dev/projects/cinemind
tags:
  - python
  - fastapi
  - pydantic ai
  - postgresql
  - next.js
  - docker
  - agentic ai
  - software engineering
sources:
  - id: website
    resource: https://burakdemirel.dev/projects/cinemind
    title: "CineMind: project page"
  - id: owner-release-confirmation
    resource: Website owner confirmation on 2026-12-30
    author: human:burak-demirel
    title: CineMind release status
generated:
  by: personal-website-okf/1.0
  at: 2026-12-30T09:28:15.273Z
x-burak-content-hash: a92b359875a68b86fe8ae749de70c38254273f8e539708b648c4cf02661b8df4
x-burak-topics:
  - Agentic AI
  - Software engineering
x-burak-deployment-status: Live application; pgvector version remains local development
x-burak-reference-checks:
  - resource: https://github.com/demirelbur/cinemind
    at: 2026-12-30
    by: knowledge-source-audit/1.0
    result: scope-limited
    scope: README describes a two-agent PostgreSQL application and pgvector functionality. Deployment of pgvector is not established by the README; owner confirmation says it remains local development.
x-burak-related: []
---

# CineMind

A full-stack AI movie recommendation app that turns natural-language preferences into personalized suggestions with explanations and rich movie details.[^website]

**Year:** 2026

**Technologies:** Python, FastAPI, Pydantic AI, PostgreSQL, Next.js, Docker

## The Problem

People often know the kind of film they want without knowing its title. A request can combine genre, mood, release period, exclusions, and a particular theme. CineMind gives those preferences a natural-language interface and connects them to a structured movie catalog.

## The Published Application

CineMind pairs a Next.js interface with a Python FastAPI backend. Visitors describe what they want to watch and receive movie cards with explanations, posters, ratings, cast information, and trailer links. TMDB enrichment supplies the catalog's additional metadata.

The published implementation separates intent understanding, retrieval, and recommendation:

- **Parse intent:** A Pydantic AI agent converts the request into typed preferences, including genre, years, exclusions, and the requested number of results.
- **Retrieve candidates:** Application-owned PostgreSQL queries select a shortlist using the parsed filters. The language model does not generate SQL.
- **Rank and explain:** A second agent receives the candidate movies and is instructed to recommend from that shortlist, returning structured suggestions and explanations.
- **Present results:** The frontend translates the API response into movie cards, with loading and error states around the request.

Typed schemas and output retries validate response structure. They do not establish that every generated explanation is factually correct. The published retrieval path can also broaden filters when it finds no candidates; improving this behavior is part of the next version.

## What I Built

I developed the application across the agent workflow, catalog retrieval, API, and user interface. The backend uses Pydantic AI, Pydantic, SQLAlchemy, and PostgreSQL; the frontend uses Next.js, React, and TypeScript.

The repository includes Docker Compose services for the database, API, frontend, and Nginx reverse proxy, with deployment instructions for Hetzner and Cloudflare. Tests separate deterministic schema and retrieval checks from live LLM integration tests.

## Next Version: Local Development

The newer local development branch extends the published application with:

- **Semantic retrieval:** Query embeddings and pgvector cosine search rank eligible movies after SQL hard filters.
- **Stronger grounding:** Candidate-ID validation, catalog-sourced supporting text, and explicit handling of partial or unsupported matches.
- **Clearer constraints:** Clarification for conflicting requests and no silent relaxation of hard filters.
- **Evaluation and feedback:** Regression queries, request measurements, anonymous relevance feedback, and a reviewed calibration workflow.

These improvements are implemented locally and are described separately from the published main branch. Calibration requires reviewed data and validation before activation; it is not presented as a deployed accuracy guarantee.

## Why It Matters

CineMind brings together language-model orchestration, structured data retrieval, and full-stack delivery in a usable product. Its ongoing development focuses on making recommendation behavior easier to inspect, measure, and improve.

## Links

- [Try CineMind](https://cinemind.burakdemirel.dev)
- [Source code on GitHub](https://github.com/demirelbur/cinemind)

## Related knowledge

[Project author](../profile.md)

[^website]: [CineMind: project page](https://burakdemirel.dev/projects/cinemind)

## Deployment and evidence scope

Live application; pgvector version remains local development. The website owner confirmed on 2026-12-30 that the newer pgvector version is still local development. A feature in the repository README is not proof of deployment.[^owner-release-confirmation]

[^owner-release-confirmation]: Website owner confirmation on 2026-12-30.
