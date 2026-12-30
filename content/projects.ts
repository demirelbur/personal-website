export interface ProjectLink {
  label: string;
  url: string;
}

export interface ProjectMetric {
  value: string;
  label: string;
}

export interface ProjectSummaryMetric {
  label: string;
  value: string;
}

export interface Project {
  title: string;
  slug: string;
  description: string;
  problem: string;
  solution: string;
  outcome: string;
  tech: string[];
  year: number;
  featured: boolean;
  flagship?: boolean;
  productionLine?: string;
  metrics?: ProjectMetric[];
  architecture?: string[];
  demo?: ProjectLink;
  links?: ProjectLink[];
  body?: string;
  category?: string;
  summaryMetrics?: ProjectSummaryMetric[];
  takeaway?: string;
  mobileHighlight?: string;
}

export const projects: Project[] = [
  {
    title: "Agentic AI for Autonomous Networks",
    slug: "agentic-ai-networks",
    category: "PROJECT / AGENTIC AI",
    description:
      "Intent-driven agentic AI system that translates high-level network intents into optimization templates, preferences, and closed-loop control actions.",
    problem:
      "Modern telecom networks must support heterogeneous services with different and sometimes conflicting intents. Existing heuristic approaches struggle to translate high-level intents into concrete low-level control actions.",
    solution:
      "Designed an agentic AI system with three specialized agents: an LLM-based intent interpreter, an optimization-driven preference derivation agent, and a preference-conditioned multi-objective RL controller.",
    outcome: "Intent-to-action automation with Pareto-aware control",
    takeaway: "Intent-to-action automation with Pareto-aware control",
    summaryMetrics: [
      { label: "CONSTRAINT", value: "conflicting intents" },
      { label: "SYSTEM", value: "interpreter + optimizer + MORL" },
      { label: "IMPACT", value: "Pareto-aware control" },
    ],
    tech: ["LLMs", "Agentic AI", "Intent-Based Networking", "Multi-Objective RL", "Optimization"],
    year: 2024,
    featured: true,
    mobileHighlight: "intent-to-action · Pareto-aware control",
    links: [
      {
        label: "Agentic AI for Intent Management and Control in Autonomous Communication Networks (IEEE Communications Magazine, accepted)",
        url: "https://arxiv.org/abs/2611.31223",
      },
      {
        label: "From Intents to Actions: Agentic AI in Autonomous Networks (arXiv, 2026)",
        url: "https://arxiv.org/abs/2602.01271",
      },
    ],
    body: `## The Problem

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

I co-designed the intent-to-action architecture, including agent responsibilities, optimization flow, preference derivation, feedback refinement, and the connection between high-level intents and autonomous control policies.`,
  },
  {
    title: "High-Throughput Distributed RL Training System",
    slug: "distributed-rl-training",
    category: "PROJECT / RL SYSTEMS",
    description:
      "High-throughput distributed reinforcement learning system designed to scale experience generation and policy optimization across multi-node CPU/GPU infrastructure.",
    problem:
      "Single-node RL training collapses under production workloads. Environment interaction is CPU-bound, policy optimization is GPU-bound, and experience throughput must sustain both without bottlenecking either.",
    solution:
      "Designed and implemented a distributed RL system that fully decouples actors, replay memory, and learning into independently scalable components operating across multi-node HPC infrastructure.",
    outcome: "20× faster training across 100+ distributed actors.",
    takeaway: "20× faster training across 100+ distributed actors",
    summaryMetrics: [
      { label: "IMPACT", value: "20× faster" },
      { label: "STACK", value: "PyTorch RPC + Redis" },
      { label: "OUTCOME", value: "100+ actors" },
    ],
    tech: ["PyTorch", "PyTorch RPC", "ZeroMQ", "Redis", "LSF", "Slurm", "HPC"],
    year: 2023,
    featured: true,
    mobileHighlight: "20× faster · 100+ actors",
    links: [
      {
        label: "Generalization in RL for Radio Access Networks (IEEE Trans. ML in Comms & Networking, 2026)",
        url: "https://ieeexplore.ieee.org/document/11358408",
      },
      {
        label: "Generalization in RL for Radio Access Networks (arXiv preprint)",
        url: "https://arxiv.org/abs/2507.06602",
      },
    ],
    body: `## Problem

Single-node RL training collapses under production workloads. Environment interaction is CPU-bound, policy optimization is GPU-bound, and experience throughput must sustain both without bottlenecking either. Naïve parallelization introduces synchronization overhead that negates the compute gains — actors stall waiting for weight updates, learners idle waiting for data, and replay buffers become contention points.

The core challenge: decouple experience generation from policy optimization while preserving training stability at scale.

## Contribution

Designed and implemented a distributed RL system that fully decouples actors, replay memory, and learning into independently scalable components operating across multi-node HPC infrastructure.

The system sustains continuous high-throughput training by combining asynchronous execution, sharded prioritized replay, and centralized GPU-based optimization — eliminating the synchronization barriers that limit conventional distributed RL implementations.

## System Architecture

Distributed actors interact with parallel simulation environments and stream transitions into sharded replay memory. The replay system partitions storage across shards, aggregates experience, and serves prioritized minibatches to the learner.

A centralized GPU learner performs gradient updates on sampled batches and asynchronously broadcasts updated policy weights to all actors. Actors never block on learner updates; the learner never blocks on actor throughput. This decoupling allows both pipelines to saturate their respective compute independently.

## Design Decisions

- **Fully Decoupled Components** — Actors, replay, and learner operate as independent processes with no shared state — eliminating synchronization bottlenecks and enabling per-component scaling.

- **Sharded Replay Memory** — Experience is partitioned across multiple shards with per-shard priority queues, sustaining high write throughput from actors and concurrent read access for minibatch sampling.

- **Asynchronous Weight Broadcast** — Policy weights are pushed to actors without blocking the training loop. Actors tolerate slightly stale policies — a well-understood trade-off in off-policy methods.

- **Centralized GPU Learner** — Single learner processes large minibatches on GPU, amortizing gradient computation and maintaining stable optimization dynamics across the full experience distribution.

- **Horizontally Scaled Actors** — 100+ CPU workers generate experience in parallel, each running independent simulation instances. Actor count scales linearly with available compute.

## Results

- **20× training speedup** over single-node baseline
- **100+ concurrent actors** sustaining continuous experience generation
- **Linear scaling** across multi-node CPU/GPU infrastructure
- **Stable convergence** under fully asynchronous operation

## Impact

This system reduced experiment cycle time from weeks to hours, making large-scale RL experimentation operationally feasible. By removing infrastructure as the bottleneck, it enabled rapid iteration on policy architectures and training configurations that were previously impractical to evaluate at scale.`,
  },
  {
    title: "AI-Native Link Adaptation",
    slug: "ai-native-link-adaptation",
    description:
      "Production AI system for real-time 5G link adaptation under sub-30μs latency constraints.",
    problem:
      "Real-time link adaptation under strict latency and hardware constraints.",
    solution:
      "Designed and deployed an AI-native link adaptation system that replaces heuristic-based control with learned policies operating under real-time baseband constraints.",
    outcome: "Production deployment with measurable throughput gains in live networks.",
    body: `## Problem

Traditional link adaptation in radio access networks relies on heuristic control loops (e.g., OLLA) and coarse feedback signals, which struggle under rapidly changing channel conditions and heterogeneous traffic patterns.

While reinforcement learning methods demonstrate strong performance in simulation, they rarely transfer to production due to stringent system constraints:
- Sub-30μs inference latency requirements
- Non-stationary and partially observable environments
- Tight integration with baseband hardware and protocol stacks
- Strict reliability and stability guarantees in live networks

The core challenge is not learning a better policy, but **deploying it reliably in real-time network infrastructure**.

## Contribution

Designed and deployed an AI-native link adaptation system replacing heuristic control with learned policies under real-time baseband constraints.

The system bridges RL research and production through a unified pipeline for training, compression, and deployment — enabling continuous adaptation in live 5G networks.

## System Architecture

RL policies are trained in high-fidelity simulation environments capturing radio dynamics. Policies are then distilled into compact models optimized for deterministic, low-latency inference. The distilled model is deployed directly in the baseband pipeline, enabling real-time decisions under sub-30μs constraints. Continuous validation in live networks ensures robustness under non-stationary conditions.

## Design Decisions

- **Policy Distillation** — Compress high-capacity RL policies into models meeting strict latency budgets.

- **Simulation-Driven Training** — Train in system-level simulators approximating real-world radio conditions.

- **Latency-Constrained Design** — Prioritize deterministic execution and predictable runtime over model complexity.

- **Closed-Loop Integration** — Embed inference directly into the link adaptation control loop.

- **Robustness to Non-Stationarity** — Handle distribution shifts in dynamic network environments.

- **Stability-Aware Optimization** — Use conservative updates to ensure reliable production behavior.

## Results

- **+20% throughput** in live 5G networks
- **+10% spectral efficiency** in live 5G networks
- **<30μs latency** on baseband hardware
- **Deployed with Tier-1 operators**

## Impact

This system demonstrates that reinforcement learning can operate reliably in real-world communication infrastructure.

By replacing static heuristics with adaptive policies, it improves efficiency, responsiveness, and robustness in live networks — enabling AI-native radio systems.

## Lessons Learned

- **Deployment is the bottleneck** — Reliability under real-world constraints dominates performance.

- **Simulation–reality gap dominates** — Strong simulation results do not guarantee production success.

- **Latency reshapes model design** — Sub-30μs constraints require aggressive compression and simplification.

- **Stability > peak performance** — Production favors predictable behavior over aggressive optimization.

- **System integration defines success** — ML performance depends as much on infrastructure as on algorithms.`,
    category: "PROJECT / TELECOM AI",
    takeaway: "Production deployment with measurable throughput gains in live networks",
    summaryMetrics: [
      { label: "IMPACT", value: "sub-30μs" },
      { label: "STACK", value: "PyTorch + GNNs" },
      { label: "OUTCOME", value: "live network gains" },
    ],
    tech: ["PyTorch", "Graph Neural Networks", "Policy Distillation", "Domain Randomization", "Distributed RL"],
    year: 2023,
    featured: true,
    flagship: true,
    mobileHighlight: "sub-30μs · live network gains",
    productionLine: "From research to production: deployed in live 5G networks with Tier-1 operators.",
    metrics: [
      { value: "+20%", label: "Throughput Gain" },
      { value: "+10%", label: "Spectral Efficiency" },
      { value: "<30μs", label: "Inference Latency" },
      { value: "Tier-1", label: "Operators Deployed" },
    ],
    architecture: ["Research", "Prototype", "Scalable Real-Time System", "Production Deployment"],
    links: [
      {
        label: "Ericsson & Bell Canada AI-Native Link Adaptation Press Release",
        url: "https://www.ericsson.com/en/press-releases/6/2025/ericsson-and-bell-canada-successfully-test-ai-native-link-adaptation-to-boost-network-speed-and-efficiency",
      },
      {
        label: "AT&T and Ericsson Boost Cloud RAN with AI-Native Software on Intel Xeon 6",
        url: "https://www.ericsson.com/en/news/2026/3/att-and-ericsson-enhance-cloud-ran-performance-with-ai-native-software-on-intel-xeon-6-soc",
      },
      {
        label: "IEEE ComSoc: AT&T and Ericsson Cloud RAN AI-Native Performance",
        url: "https://techblog.comsoc.org/2026/03/03/att-and-ericsson-boost-cloud-ran-performance-with-ai-native-software-running-on-intel-xeon-6-soc/",
      },
      {
        label: "Generalization in RL for Radio Access Networks (IEEE Trans. ML in Comms & Networking, 2026)",
        url: "https://ieeexplore.ieee.org/document/11358408",
      },
      {
        label: "Generalization in RL for Radio Access Networks (arXiv preprint)",
        url: "https://arxiv.org/abs/2507.06602",
      },
      {
        label: "Design Principles for Model Generalization and Scalable AI in RANs (IEEE Comms Magazine, 2025)",
        url: "https://arxiv.org/abs/2306.06251",
      },
      {
        label: "Practical Policy Distillation for RL in RANs (IEEE PIMRC, 2025)",
        url: "https://arxiv.org/abs/2511.06563",
      },
      {
        label: "Approaching AI-Native RANs through Generalization and Scalability (Ericsson Technology Review, 2023)",
        url: "https://ieeexplore.ieee.org/document/10068317",
      },
    ],
  },
  {
    title: "CineMind",
    slug: "cinemind",
    category: "PROJECT / AGENTIC AI",
    description:
      "A full-stack AI movie recommendation app that turns natural-language preferences into personalized suggestions with explanations and rich movie details.",
    problem:
      "Movie discovery often starts with a mood, a theme, or a combination of preferences that is difficult to express through a search box and fixed filters.",
    solution:
      "Built a two-agent workflow with typed intent parsing, deterministic PostgreSQL candidate retrieval, and LLM ranking, delivered through a FastAPI backend and Next.js frontend.",
    outcome: "A live movie discovery app with an open-source implementation",
    takeaway: "From natural-language preferences to a deployed recommendation product",
    summaryMetrics: [
      { label: "INPUT", value: "natural-language preferences" },
      { label: "SYSTEM", value: "two agents + SQL retrieval" },
      { label: "OUTCOME", value: "live full-stack application" },
    ],
    tech: ["Python", "FastAPI", "Pydantic AI", "PostgreSQL", "Next.js", "Docker"],
    year: 2026,
    featured: true,
    mobileHighlight: "two-agent workflow · live movie discovery",
    demo: {
      label: "Try CineMind",
      url: "https://cinemind.burakdemirel.dev",
    },
    links: [
      {
        label: "Source code on GitHub",
        url: "https://github.com/demirelbur/cinemind",
      },
    ],
    body: `## The Problem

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

CineMind brings together language-model orchestration, structured data retrieval, and full-stack delivery in a usable product. Its ongoing development focuses on making recommendation behavior easier to inspect, measure, and improve.`,
  },
];
