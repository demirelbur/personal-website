---
type: Project
title: AI-Native Link Adaptation
description: Production AI system for real-time 5G link adaptation under sub-30μs latency constraints.
resource: https://burakdemirel.dev/projects/ai-native-link-adaptation
tags:
  - PyTorch
  - Graph Neural Networks
  - Policy Distillation
  - Domain Randomization
  - Distributed RL
sources:
  - id: website
    resource: https://burakdemirel.dev/projects/ai-native-link-adaptation
    title: "AI-Native Link Adaptation: project page"
generated:
  by: personal-website-okf/1.0
  at: 2026-12-30T08:09:20.435Z
x-burak-content-hash: 52ab2783e584e49194c298ce75c2e2a1139a15b7d00a1436ffd3a88eff978e20
---

# AI-Native Link Adaptation

Production AI system for real-time 5G link adaptation under sub-30μs latency constraints.[^website]

**Year:** 2023

**Technologies:** PyTorch, Graph Neural Networks, Policy Distillation, Domain Randomization, Distributed RL

## Problem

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

- **System integration defines success** — ML performance depends as much on infrastructure as on algorithms.

## Links

- [Ericsson & Bell Canada AI-Native Link Adaptation Press Release](https://www.ericsson.com/en/press-releases/6/2025/ericsson-and-bell-canada-successfully-test-ai-native-link-adaptation-to-boost-network-speed-and-efficiency)
- [AT&T and Ericsson Boost Cloud RAN with AI-Native Software on Intel Xeon 6](https://www.ericsson.com/en/news/2026/3/att-and-ericsson-enhance-cloud-ran-performance-with-ai-native-software-on-intel-xeon-6-soc)
- [IEEE ComSoc: AT&T and Ericsson Cloud RAN AI-Native Performance](https://techblog.comsoc.org/2026/03/03/att-and-ericsson-boost-cloud-ran-performance-with-ai-native-software-running-on-intel-xeon-6-soc/)
- [Generalization in RL for Radio Access Networks (IEEE Trans. ML in Comms & Networking, 2026)](https://ieeexplore.ieee.org/document/11358408)
- [Generalization in RL for Radio Access Networks (arXiv preprint)](https://arxiv.org/abs/2507.06602)
- [Design Principles for Model Generalization and Scalable AI in RANs (IEEE Comms Magazine, 2025)](https://arxiv.org/abs/2306.06251)
- [Practical Policy Distillation for RL in RANs (IEEE PIMRC, 2025)](https://arxiv.org/abs/2511.06563)
- [Approaching AI-Native RANs through Generalization and Scalability (Ericsson Technology Review, 2023)](https://ieeexplore.ieee.org/document/10068317)

## Related knowledge

[Project author](../profile.md)

[^website]: [AI-Native Link Adaptation: project page](https://burakdemirel.dev/projects/ai-native-link-adaptation)
