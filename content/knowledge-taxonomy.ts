/** Explicit editorial classifications. Do not infer domains from isolated words. */
export const knowledgeTopics = [
  "Machine learning",
  "Reinforcement learning",
  "Agentic AI",
  "Radio access networks",
  "Communication networks",
  "Control systems",
  "Distributed systems",
  "Production ML",
  "Software engineering",
  "Robotics and mechatronics"
] as const;

// Keys are stable concept IDs. Assign topics when adding a new knowledge entry.
export const knowledgeTopicAssignments: Record<string, (typeof knowledgeTopics)[number][]> = {
  "profile": [
    "Reinforcement learning",
    "Agentic AI",
    "Control systems",
    "Distributed systems",
    "Production ML"
  ],
  "experience": [
    "Reinforcement learning",
    "Agentic AI",
    "Radio access networks",
    "Control systems",
    "Distributed systems",
    "Production ML",
    "Robotics and mechatronics"
  ],
  "projects/agentic-ai-networks": [
    "Agentic AI",
    "Reinforcement learning",
    "Communication networks",
    "Control systems"
  ],
  "projects/distributed-rl-training": [
    "Reinforcement learning",
    "Distributed systems",
    "Production ML"
  ],
  "projects/ai-native-link-adaptation": [
    "Reinforcement learning",
    "Radio access networks",
    "Production ML"
  ],
  "projects/cinemind": [
    "Agentic AI",
    "Software engineering"
  ],
  "publications/journal-2026-agentic-ai-for-intent-management-and-control-in-autonomous-communication-networks": [
    "Reinforcement learning",
    "Agentic AI",
    "Communication networks",
    "Control systems"
  ],
  "publications/journal-2026-generalization-in-reinforcement-learning-for-radio-access-networks": [
    "Reinforcement learning",
    "Radio access networks"
  ],
  "publications/journal-2025-design-principles-for-model-generalization-and-scalable-ai-integration-in-radio-access-networks": [
    "Machine learning",
    "Radio access networks",
    "Production ML"
  ],
  "publications/journal-2019-tradeoffs-in-stochastic-event-triggered-control": [
    "Control systems",
    "Communication networks"
  ],
  "publications/journal-2018-deepcas-a-deep-reinforcement-learning-algorithm-for-control-aware-scheduling": [
    "Reinforcement learning",
    "Control systems",
    "Communication networks"
  ],
  "publications/journal-2018-optimal-control-of-linear-systems-with-limited-control-actions-threshold-based-event-triggered-control": [
    "Control systems",
    "Communication networks"
  ],
  "publications/journal-2017-on-the-trade-off-between-communication-and-control-cost-in-event-triggered-dead-beat-control": [
    "Control systems",
    "Communication networks"
  ],
  "publications/journal-2014-modular-design-of-jointly-optimal-controllers-and-forwarding-policies-for-wireless-control": [
    "Control systems",
    "Communication networks"
  ],
  "publications/journal-2013-deterministic-and-stochastic-approaches-to-supervisory-control-design-for-networked-systems-with-time-varying-communication-delays": [
    "Control systems",
    "Communication networks"
  ],
  "publications/journal-2010-semicompliant-force-generator-mechanism-design-for-a-required-impact-and-contact-forces": [
    "Robotics and mechatronics"
  ],
  "publications/journal-2010-parameter-space-design-of-repetitive-controllers-for-satisfying-a-robust-performance-requirement": [
    "Control systems"
  ],
  "publications/techreport-2026-when-ai-has-no-time-to-think-real-time-inference-in-radio-access-networks": [
    "Radio access networks",
    "Production ML"
  ],
  "publications/techreport-2026-from-intents-to-actions-agentic-ai-in-autonomous-networks": [
    "Agentic AI",
    "Reinforcement learning",
    "Communication networks"
  ],
  "publications/techreport-2023-approaching-ai-native-rans-through-generalization-and-scalability-of-learning": [
    "Machine learning",
    "Radio access networks",
    "Production ML"
  ],
  "publications/conference-2025-practical-policy-distillation-for-reinforcement-learning-in-radio-access-networks": [
    "Reinforcement learning",
    "Radio access networks",
    "Production ML"
  ],
  "publications/conference-2021-application-of-monte-carlo-tree-search-in-periodic-schedule-design-for-networked-control-systems": [
    "Control systems",
    "Communication networks"
  ],
  "publications/conference-2018-deepcas-a-deep-reinforcement-learning-algorithm-for-control-aware-scheduling": [
    "Reinforcement learning",
    "Control systems",
    "Communication networks"
  ],
  "publications/conference-2017-sparsity-promoting-iterative-learning-control-for-resource-constrained-control-systems": [
    "Control systems"
  ],
  "publications/conference-2017-performance-analysis-of-event-triggered-control-systems-with-a-probabilistic-triggering-mechanism-the-scalar-case": [
    "Control systems",
    "Communication networks"
  ],
  "publications/conference-2016-threshold-optimization-of-event-triggered-multi-loop-control-systems": [
    "Control systems",
    "Communication networks"
  ],
  "publications/conference-2015-stability-analysis-of-discrete-time-linear-systems-with-unbounded-stochastic-delays": [
    "Control systems",
    "Communication networks"
  ],
  "publications/conference-2015-to-wait-or-to-drop-on-the-optimal-number-of-re-transmissions-in-wireless-control": [
    "Control systems",
    "Communication networks"
  ],
  "publications/conference-2013-on-the-trade-off-between-control-performance-and-communication-cost-for-event-triggered-control-over-lossy-networks": [
    "Control systems",
    "Communication networks"
  ],
  "publications/conference-2012-minimum-energy-packet-forwarding-policies-for-guaranteed-lqg-performance-in-wireless-control-systems": [
    "Control systems",
    "Communication networks"
  ],
  "publications/conference-2012-supervisory-control-design-for-networked-systems-with-time-varying-communication-delays": [
    "Control systems",
    "Communication networks"
  ],
  "publications/conference-2011-modular-co-design-of-controllers-and-transmission-schedules-in-wirelesshart": [
    "Control systems",
    "Communication networks"
  ],
  "publications/conference-2010-control-of-mechatronics-systems-comes-toolbox": [
    "Control systems",
    "Robotics and mechatronics",
    "Software engineering"
  ],
  "publications/conference-2010-fast-afm-scanning-with-parameter-space-based-robust-repetitive-control-designed-using-the-comes-toolbox": [
    "Control systems",
    "Robotics and mechatronics"
  ],
  "publications/conference-2008-compliant-impact-generator-for-required-impact-and-contact-force": [
    "Robotics and mechatronics"
  ],
  "patents/patent-2025-joint-training-of-first-and-second-ai-models": [
    "Machine learning",
    "Radio access networks"
  ],
  "patents/patent-2025-method-for-distributed-exploration-for-multi-objective-rl-in-radio-access-networks": [
    "Reinforcement learning",
    "Radio access networks",
    "Distributed systems"
  ],
  "patents/patent-2023-methods-for-ai-driven-optimization-of-intents-and-resource-utilization": [
    "Machine learning",
    "Communication networks"
  ],
  "patents/patent-2023-methods-for-generalizing-ai-design-in-communication-systems": [
    "Machine learning",
    "Communication networks"
  ],
  "patents/patent-2023-management-of-delivery-of-power-to-a-radio-head": [
    "Radio access networks"
  ],
  "patents/patent-2023-allocating-computing-tasks-to-radio-network-nodes": [
    "Radio access networks",
    "Distributed systems"
  ],
  "patents/patent-2022-inter-node-exchange-of-link-adaptation-assistance-information": [
    "Radio access networks"
  ],
  "patents/patent-2022-method-for-transmitting-link-adaptation-state-information-in-telecommunication-networks": [
    "Radio access networks"
  ],
  "patents/patent-2022-method-for-user-device-assisted-link-adaptation-in-communication-networks": [
    "Radio access networks"
  ],
  "patents/patent-2021-verifying-an-action-proposed-by-a-reinforcement-learning-model": [
    "Reinforcement learning",
    "Production ML"
  ],
  "patents/patent-2021-determining-whether-a-device-can-perform-an-action": [
    "Communication networks"
  ],
  "patents/patent-2020-reinforced-federated-learning-utilizing-multiple-specialized-machine-learning-agents": [
    "Reinforcement learning",
    "Distributed systems"
  ],
  "patents/patent-2020-controlling-communications-from-content-server-to-end-device": [
    "Communication networks"
  ],
  "patents/patent-2020-method-and-control-arrangement-for-controlling-the-movement-of-an-autonomous-vehicle": [
    "Control systems",
    "Robotics and mechatronics"
  ],
  "patents/patent-2019-method-and-control-unit-for-determining-an-oscillatory-behavior-of-a-vehicle": [
    "Control systems",
    "Robotics and mechatronics"
  ],
  "publications/book-2017-control-of-mechatronic-systems": [
    "Control systems",
    "Robotics and mechatronics"
  ],
  "writing/ai-extreme-latency": [
    "Reinforcement learning",
    "Radio access networks",
    "Production ML"
  ],
  "writing/graph-state-machines-pydantic": [
    "Software engineering"
  ]
};
