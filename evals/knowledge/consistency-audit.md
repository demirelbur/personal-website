# Knowledge consistency audit — 2026-12-30

Reviewed all 53 entries against the website's authored content, OKF files,
catalog, and 77 Ask AI passages. This checks internal consistency;
it is not independent verification of every publication, patent, or project claim.

Corrected blog types, ambiguous publication types, the combined experience/education
label, keyword-based topic mistakes, missing topics, the arXiv report status,
missing blog source/related-report links, and dangling search concept IDs.
Bibliographic dates and DOIs agree with the available BibTeX. Two same-title DeepCAS
entries are separate journal/conference records, not accidental duplicates; their
types and venues now distinguish them. Citation statistics remain the reported
750+ lower bound. CineMind's pgvector version remains local development.

Known content gaps remain as previously requested: 15 patent records lack external
reference links, and one blog listing has no complete body. That blog stays outside
the OKF catalog; search labels it as excerpt-only. No missing text or patent URLs
were invented. Prior HTTP access errors remain inconclusive, not broken-link findings.

Explicit topic assignments now live in content/knowledge-taxonomy.ts. The automatic
consistency check runs with knowledge:check and production builds, and fails if a
new catalog entry has no topic assignment or the generated datasets disagree.

| Entry | Type | Topics | Status |
| --- | --- | --- | --- |
| Burak Demirel | Person | Reinforcement learning, Agentic AI, Control systems, Distributed systems, Production ML | — |
| Experience and education | Experience and Education | Reinforcement learning, Agentic AI, Radio access networks, Control systems, Distributed systems, Production ML, Robotics and mechatronics | — |
| Agentic AI for Autonomous Networks | Project | Agentic AI, Reinforcement learning, Communication networks, Control systems | Research architecture |
| High-Throughput Distributed RL Training System | Project | Reinforcement learning, Distributed systems, Production ML | Research and training platform |
| AI-Native Link Adaptation | Project | Reinforcement learning, Radio access networks, Production ML | Production deployment reported in the case study |
| CineMind | Project | Agentic AI, Software engineering | Live application; pgvector version remains local development |
| Agentic AI for Intent Management and Control in Autonomous Communication Networks | Journal Article | Reinforcement learning, Agentic AI, Communication networks, Control systems | accepted |
| Generalization in Reinforcement Learning for Radio Access Networks | Journal Article | Reinforcement learning, Radio access networks | published |
| Design Principles for Model Generalization and Scalable AI Integration in Radio Access Networks | Journal Article | Machine learning, Radio access networks, Production ML | published |
| Tradeoffs in Stochastic Event-Triggered Control | Journal Article | Control systems, Communication networks | published |
| DeepCAS: A Deep Reinforcement Learning Algorithm for Control-Aware Scheduling | Journal Article | Reinforcement learning, Control systems, Communication networks | published |
| Optimal Control of Linear Systems with Limited Control Actions: Threshold-Based Event-Triggered Control | Journal Article | Control systems, Communication networks | published |
| On the Trade-Off Between Communication and Control Cost in Event-Triggered Dead-Beat Control | Journal Article | Control systems, Communication networks | published |
| Modular Design of Jointly Optimal Controllers and Forwarding Policies for Wireless Control | Journal Article | Control systems, Communication networks | published |
| Deterministic and Stochastic Approaches to Supervisory Control Design for Networked Systems with Time-varying Communication Delays | Journal Article | Control systems, Communication networks | published |
| Semicompliant Force Generator Mechanism Design for a Required Impact and Contact Forces | Journal Article | Robotics and mechatronics | published |
| Parameter Space Design of Repetitive Controllers for Satisfying a Robust Performance Requirement | Journal Article | Control systems | published |
| When AI Has No Time to Think: Real-Time Inference in Radio Access Networks | Technical Report | Radio access networks, Production ML | published |
| From Intents to Actions: Agentic AI in Autonomous Networks | Technical Report | Agentic AI, Reinforcement learning, Communication networks | preprint |
| Approaching AI-Native RANs through Generalization and Scalability of Learning | Technical Report | Machine learning, Radio access networks, Production ML | published |
| Practical Policy Distillation for Reinforcement Learning in Radio Access Networks | Conference Paper | Reinforcement learning, Radio access networks, Production ML | published |
| Application of Monte Carlo Tree Search in Periodic Schedule Design for Networked Control Systems | Conference Paper | Control systems, Communication networks | published |
| DeepCAS: A Deep Reinforcement Learning Algorithm for Control-Aware Scheduling | Conference Paper | Reinforcement learning, Control systems, Communication networks | published |
| Sparsity-Promoting Iterative Learning Control for Resource-Constrained Control Systems | Conference Paper | Control systems | published |
| Performance Analysis of Event-Triggered Control Systems with a Probabilistic Triggering Mechanism: The Scalar Case | Conference Paper | Control systems, Communication networks | published |
| Threshold Optimization of Event-Triggered Multi-Loop Control Systems | Conference Paper | Control systems, Communication networks | published |
| Stability Analysis of Discrete-Time Linear Systems with Unbounded Stochastic Delays | Conference Paper | Control systems, Communication networks | published |
| To Wait or To Drop: On the Optimal Number of Re-transmissions in Wireless Control | Conference Paper | Control systems, Communication networks | published |
| On the Trade-Off Between Control Performance and Communication Cost for Event-Triggered Control over Lossy Networks | Conference Paper | Control systems, Communication networks | published |
| Minimum-Energy Packet Forwarding Policies for Guaranteed LQG Performance in Wireless Control Systems | Conference Paper | Control systems, Communication networks | published |
| Supervisory Control Design for Networked Systems with Time-Varying Communication Delays | Conference Paper | Control systems, Communication networks | published |
| Modular Co-design of Controllers and Transmission Schedules in WirelessHART | Conference Paper | Control systems, Communication networks | published |
| Control of Mechatronics Systems: COMES Toolbox | Conference Paper | Control systems, Robotics and mechatronics, Software engineering | published |
| Fast AFM Scanning with Parameter Space Based Robust Repetitive Control Designed Using the COMES Toolbox | Conference Paper | Control systems, Robotics and mechatronics | published |
| Compliant Impact Generator for Required Impact and Contact Force | Conference Paper | Robotics and mechatronics | published |
| Joint training of first and second AI models | Patent | Machine learning, Radio access networks | listed |
| Method for distributed exploration for multi-objective RL in radio access networks | Patent | Reinforcement learning, Radio access networks, Distributed systems | listed |
| Methods for AI-driven optimization of intents and resource utilization | Patent | Machine learning, Communication networks | listed |
| Methods for generalizing AI design in communication systems | Patent | Machine learning, Communication networks | listed |
| Management of delivery of power to a radio head | Patent | Radio access networks | listed |
| Allocating computing tasks to radio network nodes | Patent | Radio access networks, Distributed systems | listed |
| Inter-node exchange of link adaptation assistance information | Patent | Radio access networks | listed |
| Method for transmitting link adaptation state information in telecommunication networks | Patent | Radio access networks | listed |
| Method for user device assisted link adaptation in communication networks | Patent | Radio access networks | listed |
| Verifying an action proposed by a reinforcement learning model | Patent | Reinforcement learning, Production ML | listed |
| Determining whether a device can perform an action | Patent | Communication networks | listed |
| Reinforced federated learning utilizing multiple specialized machine learning agents | Patent | Reinforcement learning, Distributed systems | listed |
| Controlling communications from content server to end device | Patent | Communication networks | listed |
| Method and control arrangement for controlling the movement of an autonomous vehicle | Patent | Control systems, Robotics and mechatronics | listed |
| Method and control unit for determining an oscillatory behavior of a vehicle | Patent | Control systems, Robotics and mechatronics | listed |
| Control of Mechatronic Systems | Book | Control systems, Robotics and mechatronics | published |
| When AI Has No Time to Think: Deploying Models Under Extreme Latency | Blog Post | Reinforcement learning, Radio access networks, Production ML | published |
| State Machines for Structured Computation with Pydantic Graph | Blog Post | Software engineering | published |
