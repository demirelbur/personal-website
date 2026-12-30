---
type: Project
title: CineMind
description: A full-stack AI movie recommendation app that turns natural-language preferences into personalized suggestions with explanations and rich movie details.
resource: https://burakdemirel.dev/projects/cinemind
tags:
  - Python
  - FastAPI
  - Pydantic AI
  - PostgreSQL
  - Next.js
  - Docker
sources:
  - id: website
    resource: https://burakdemirel.dev/projects/cinemind
    title: "CineMind: project page"
generated:
  by: personal-website-okf/1.0
  at: 2026-12-30T08:09:20.435Z
x-burak-content-hash: 56aaadfdc17bf91a9cff682f563a8c2da5bd1e1002198b5fa9f22a51f03ed869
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
