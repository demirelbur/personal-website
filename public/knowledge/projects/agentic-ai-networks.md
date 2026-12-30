---
type: Project
title: Agentic AI for Autonomous Networks
description: Intent-driven agentic AI system that translates high-level network intents into optimization templates, preferences, and closed-loop control actions.
resource: https://burakdemirel.dev/projects/agentic-ai-networks
tags:
  - LLMs
  - Agentic AI
  - Intent-Based Networking
  - Multi-Objective RL
  - Optimization
sources:
  - id: website
    resource: https://burakdemirel.dev/projects/agentic-ai-networks
    title: "Agentic AI for Autonomous Networks: project page"
generated:
  by: personal-website-okf/1.0
  at: 2026-12-30T08:09:20.435Z
x-burak-content-hash: b6f2582019785ab93daa61d668f9f14f5f09305d4cd61122f6d9c09cb231c5d0
---

# Agentic AI for Autonomous Networks

Intent-driven agentic AI system that translates high-level network intents into optimization templates, preferences, and closed-loop control actions.[^website]

**Year:** 2024

**Technologies:** LLMs, Agentic AI, Intent-Based Networking, Multi-Objective RL, Optimization

## The Problem

Modern telecom networks must support heterogeneous services with different and sometimes conflicting intents: ultra-low latency, high throughput, energy efficiency, reliability, and service-specific constraints. Existing heuristic approaches struggle to translate these high-level intents into concrete low-level control actions.

## The Approach

The project proposes an agentic AI system organized around three specialized agents. Each agent handles a different part of the intent-to-action workflow: interpreting service intents, deriving optimization preferences, and executing preference-driven control.

### Supervisory Interpreter Agent

Uses language models to parse high-level intents into executable optimization templates and refine them based on feedback, feasibility, and changing network conditions.

### Optimizer Agent

Transforms templates into tractable optimization problems, analyzes trade-offs, and derives preferences across competing objectives.

### Preference-Driven Controller Agent

Uses multi-objective reinforcement learning to apply those preferences and operate near the Pareto frontier of network performance.

## Intent-to-Action Workflow

1. **Intent** — A service or operator expresses a high-level goal such as latency, throughput, reliability, or energy efficiency.

2. **Interpretation** — The supervisory interpreter converts the intent into an executable optimization template.

3. **Preference derivation** — The optimizer analyzes constraints and trade-offs, then derives preferences across objectives.

4. **Control** — The multi-objective RL controller selects actions that best satisfy the intent under current network conditions.

5. **Feedback** — Observed network behavior is used to refine interpretation, feasibility, and future control decisions.

## Architecture

The architecture separates reasoning, optimization, and control into specialized agents:

- The interpreter agent handles semantic understanding and refinement of high-level intents.
- The optimizer agent converts those intents into formal optimization structures and preferences.
- The controller agent uses preference-conditioned multi-objective reinforcement learning to choose actions near the Pareto frontier.

This separation makes the system easier to reason about, evaluate, and extend than a single monolithic agent.

## What I Built

- Designed the intent-to-action agentic AI workflow for autonomous network control.
- Connected language-model intent interpretation with optimization-based preference derivation.
- Integrated preference-conditioned multi-objective reinforcement learning as the control layer.
- Defined the responsibilities and interfaces between interpreter, optimizer, and controller agents.
- Framed feedback refinement as part of the autonomous network loop.

## Why It Mattered

Autonomous networks cannot rely only on static heuristics when service requirements are diverse, dynamic, and sometimes conflicting. This architecture shows how agentic AI can connect intent understanding, optimization, and control so networks can reason over objectives and adapt actions under changing conditions.

## My Role

I co-designed the intent-to-action architecture, including agent responsibilities, optimization flow, preference derivation, feedback refinement, and the connection between high-level intents and autonomous control policies.

## Links

- [From Intents to Actions: Agentic AI in Autonomous Networks (arXiv, 2026)](https://arxiv.org/abs/2602.01271)

## Related knowledge

[Project author](../profile.md)

[^website]: [Agentic AI for Autonomous Networks: project page](https://burakdemirel.dev/projects/agentic-ai-networks)
