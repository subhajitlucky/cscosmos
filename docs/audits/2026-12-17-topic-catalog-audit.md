# CSCosmos — Topic Catalog Audit (remove / merge / keep)

**Date:** 2026-12-17  
**Scope:** all 258 entries in `src/data/topics.ts`, cross-checked against `src/data/engine-routes.ts`, `src/lib/module-registry.ts`, `topic-meta.ts`, and the live catalog engine.

> **Applied note (fullstack phase, 2026-12-17):** the six fullstack cuts below are now applied in `src/data/topics.ts` with 308 redirects in `next.config.ts`. The catalog is now **252 topics**: 57 live + 195 coming-soon (fullstack 24: 19 live + 5 planned). The other domains remain proposals pending approval.

## Baseline (verified by direct import)

| Metric | Count |
| :--- | ---: |
| Total catalog topics | **258** |
| Active / live topics | **57** (54 engine-backed + 3 module-backed, 0 orphans) |
| Coming-soon topics | **201** |
| Domains | 8 |
| Duplicate slugs / duplicate names | **0 / 0** |
| Coming-soon with filler metadata (60 min, advanced) | 123 / 201 |
| Coming-soon with prerequisites / related wired | 8 / 9 |

### Topics by domain

| Domain | Total | Live | Coming-soon |
| :--- | ---: | ---: | ---: |
| Full Stack Development (`fullstack`) | 30 | 19 | 11 |
| Data Structures & Algorithms (`dsa`) | 40 | 2 | 38 |
| Web3 & Blockchain (`web3`) | 22 | 8 | 14 |
| Cybersecurity & Ethical Hacking (`security`) | 13 | 2 | 11 |
| Artificial Intelligence (`ai`) | 101 | 4 | 97 |
| Core Computer Science (`corecs`) | 18 | 9 | 9 |
| DevOps / Cloud / Engineering (`devops`) | 16 | 5 | 11 |
| Advanced Engineering & Systems (`advanced`) | 18 | 8 | 10 |
| **Total** | **258** | **57** | **201** |

## Executive summary

- **There are no literal duplicate slugs or names.** The bloat is conceptual: overlap with live modules/engines, chapter-level fragmentation, and off-core/fad entries.
- **Recommended removals from the coming-soon catalog: 119 of 201 (59%).** Result: **139 total topics** (57 live + 82 planned) — a **46% smaller catalog** with zero live content removed.
- **Redundancies = 108 topics** (14 direct duplicates + 94 merge/fold chapters) — **42% of the entire catalog** and **54% of coming-soon entries**.
- **Non-redundant fringe cuts = 11 topics** (off-core, tool/process/finance/ecosystem fads with weak visualizer value).
- **Live topics: remove 0.** All 57 live topics have an owner (engine or module) and shipped URLs/tests. One live scope overlap should be fixed by retitling, not deleting (`dockercosmos` says “Docker & Kubernetes” while `k8scosmos` owns Kubernetes).
- The biggest cleanup is **AI**: 101 topics (4 live, 97 coming-soon) collapse to **36**; 65 planned AI entries are redundant (4 direct duplicates + 61 merges).

### Disposition summary

| Domain | Live | Coming-soon | Duplicate | Merge | Fringe | Total removed | Keep planned | Result total |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| fullstack | 19 | 11 | 2 | 3 | 1 | 6 | 5 | 24 |
| dsa | 2 | 38 | 4 | 12 | 0 | 16 | 22 | 24 |
| web3 | 8 | 14 | 1 | 5 | 4 | 10 | 4 | 12 |
| security | 2 | 11 | 0 | 3 | 2 | 5 | 6 | 8 |
| ai | 4 | 97 | 4 | 61 | 0 | 65 | 32 | 36 |
| corecs | 9 | 9 | 1 | 0 | 1 | 2 | 7 | 16 |
| devops | 5 | 11 | 0 | 6 | 2 | 8 | 3 | 8 |
| advanced | 8 | 10 | 2 | 4 | 1 | 7 | 3 | 11 |
| **Total** | **57** | **201** | **14** | **94** | **11** | **119** | **82** | **139** |

## Key findings

1. **AI domain is the bloat epicenter.** 101 topics with only 4 live: AI Engineering Foundations, Python for AI Engineering, Linear Algebra for AI, and AI Application Engineering (RAG, Agents, Vector Search). The planned 97 split one ML/DL/LLM curriculum into 4–10 chapter-level entries per topic (e.g., 5 separate attention topics, 10 RAG-pipeline topics, 10 agent topics, 5 capstone “Complete … Project” entries).
2. **Live engines already own several planned topics.** `stringalgoviz` already covers trie/suffix scopes; `synccosmos` + `systemdesignviz` + `consensusviz` cover replication/consistency/consensus; `mqviz` covers streaming/event-time queues; `python-for-ai-engineering` covers NumPy/vectorization; `cloudcosmos` covers IaC/secrets context; `authviz` covers IAM/zero-trust extension; `cryptviz` covers PQC/encryption extension.
3. **DSA is fragmented into chapters.** 38 planned topics for 2 live modules (Array Visualizer, String Algorithms): DFS/SCC split from graph traversal, knapsack/string DP/matrix power split from DP, AVL/red-black split, queue/recursion split, number theory/randomized algorithms duplicated in CoreCS math topics.
4. **Cross-domain duplicates.** `probability-for-ai` + `statistics-for-ai` duplicate CoreCS `probability-statistics`; DSA `vector-indexing…` duplicates AI `vector-databases-and-vector-indexes`; `fullstack/ai-integration` duplicates live `aicosmos`; `fullstack/fullstack-architecture` duplicates Advanced system design; `computer-networks` duplicates the live networks module.
5. **Metadata is mostly placeholder.** 123 of 201 coming-soon topics use identical 60-min/advanced filler metadata, and almost none have prerequisites/related links wired (8 / 9 respectively). Renames/merges should include metadata repair, not just deletion.

## Recommended removals by domain

### Full Stack Development (`fullstack`) — 6 removals (live kept: 19)

**Direct duplicates — 2**

- `ai-integration` — overlaps live `aicosmos` (RAG/agents/vector search) + AI function-calling/RAG track
- `fullstack-architecture` — merges into live `systemdesignviz` / `microservicesviz` / `loadbalancing`

**Merge / fold into a parent — 3**

- Fold 1 into live `reactcosmos`:
  - `state-management-data-fetching` — State Management & Data Fetching (Redux, TanStack Query)
- Fold 1 into live `html-cosmos` / `reactcosmos`:
  - `forms-validation` — Forms & Validation (React Hook Form, Zod)
- Fold 1 into live `mqviz`:
  - `background-jobs` — Background Jobs & Scheduling (Queues, Cron)

**Fringe / off-core cuts — 1**

- `product-integrations` — Product Integrations (Payments, Email, Uploads, Search) — product glue (payments/email/uploads/search), not a CS concept; overlaps payment/idempotency interview content

**Keep planned — 5:** `web-performance`, `build-tools-monorepos`, `testing`, `orm-migrations`, `real-time-web`

### Data Structures & Algorithms (`dsa`) — 16 removals (live kept: 2)

**Direct duplicates — 4**

- `suffix-array-string-indexing` — covered by live `stringalgoviz` (suffix scope)
- `suffix-tree-compressed-trie` — covered by live `stringalgoviz` (suffix scope)
- `trie-prefix-tree` — covered by live `stringalgoviz` (trie scope)
- `vector-indexing-and-nearest-neighbors-hnsw-lsh-ivf` — AI `vector-databases-and-vector-indexes` owns this scope

**Merge / fold into a parent — 12**

- Fold 2 into `stack-visualizer-lifo-call-stack` (rename Stacks, Queues & Recursion):
  - `recursion-visualizer-call-stack` — Recursion Visualizer (Call Stack)
  - `queue-visualizer-fifo-scheduling` — Queue Visualizer (FIFO, Scheduling)
- Fold 1 into live `arrayviz`:
  - `amortized-analysis-cost-models` — Amortized Analysis (Cost Models)
- Fold 1 into `avl-tree-self-balancing` (rename Balanced Trees: AVL & Red-Black):
  - `red-black-tree-balancing-rules` — Red-Black Tree (Balancing Rules)
- Fold 2 into `graph-traversal-bfs-level-order` (rename Graph Traversal: BFS & DFS):
  - `graph-traversal-dfs-depth-order` — Graph Traversal DFS (Depth Order)
  - `strongly-connected-components-graph-cycles` — Strongly Connected Components (Graph Cycles)
- Fold 3 into `dynamic-programming-state-transitions`:
  - `knapsack-problem-constraints` — Knapsack Problem (Constraints)
  - `string-dynamic-programming-patterns` — String Dynamic Programming (Patterns)
  - `matrix-exponentiation-fast-power` — Matrix Exponentiation (Fast Power)
- Fold 1 into CoreCS `discrete-mathematics`:
  - `number-theory-gcd-modulo` — Number Theory (GCD, Modulo)
- Fold 1 into CoreCS `probability-statistics`:
  - `randomized-algorithms-probability` — Randomized Algorithms (Probability)
- Fold 1 into `np-completeness-reductions` (rename NP-Completeness & Approximation):
  - `approximation-algorithms-near-optimal` — Approximation Algorithms (Near-Optimal)

**Keep planned — 22:** `stack-visualizer-lifo-call-stack`, `linked-list-visualizer-pointers-nodes`, `sorting-algorithms-stability-complexity`, `binary-search-monotonic-search`, `hash-table-hashing-collisions`, `disjoint-set-union-union-find`, `binary-tree-traversal-structure`, `binary-search-tree-ordering`, `avl-tree-self-balancing`, `heap-and-priority-queue-heap-property`, `graph-traversal-bfs-level-order`, `shortest-path-algorithms-relaxation`, `minimum-spanning-tree-greedy-cuts`, `dynamic-programming-state-transitions`, `segment-tree-range-queries`, `fenwick-tree-bit-prefix-sums`, `bit-manipulation-and-binary-arithmetic`, `computational-geometry-points-lines`, `np-completeness-reductions`, `probabilistic-data-structures-bloom-filters-hyperloglog`, `succinct-data-structures-roaring-bitmaps-wavelet-trees`, `streaming-and-distributed-graph-algorithms-pagerank-louvain-gnns`

### Web3 & Blockchain (`web3`) — 10 removals (live kept: 8)

**Direct duplicates — 1**

- `solana-rust-contracts-parallel-execution` — overlaps live `solidityviz` (contracts) + live `rustviz` (Rust internals)

**Merge / fold into a parent — 5**

- Fold 1 into `smart-contract-security-attacks-defenses`:
  - `mev-and-blockchain-attacks-front-running` — MEV & Blockchain Attacks (Front-Running)
- Fold 1 into live `solidityviz`:
  - `account-abstraction-smart-accounts` — Account Abstraction (Smart Accounts)
- Fold 1 into `cross-chain-bridges-interoperability`:
  - `light-clients-verification` — Light Clients (Verification)
- Fold 1 into `zero-knowledge-proofs-and-zkml-verifiable-compute`:
  - `fully-homomorphic-encryption-fhe-and-confidential-computing` — Fully Homomorphic Encryption (FHE & Confidential Computing)
- Fold 1 into live `cryptviz`:
  - `post-quantum-cryptography-lattice-based-dilithium` — Post-Quantum Cryptography (Lattice-based, Dilithium)

**Fringe / off-core cuts — 4**

- `move-language-resource-oriented-programming-and-safety` — Move Language (Resource-Oriented Programming & Safety) — niche language; overlaps smart-contract track
- `daos-and-tokenomics-governance` — DAOs & Tokenomics (Governance) — economics/governance, weak visualizer value
- `shared-security-and-restaking-eigenlayer-and-avs` — Shared Security & Restaking (EigenLayer & AVS) — protocol/ecosystem fad; overlaps consensus/staking
- `depin-decentralized-physical-infrastructure-networks` — DePIN (Decentralized Physical Infrastructure Networks) — ecosystem buzzword, off-core

**Keep planned — 4:** `smart-contract-security-attacks-defenses`, `layer-2-rollups-optimistic-zk`, `zero-knowledge-proofs-and-zkml-verifiable-compute`, `cross-chain-bridges-interoperability`

### Cybersecurity & Ethical Hacking (`security`) — 5 removals (live kept: 2)

**Merge / fold into a parent — 3**

- Fold 1 into live `cryptviz` + `websecurity`:
  - `web-encryption` — Web Encryption (AES, TLS, KMS, Key Rotation)
- Fold 1 into `digital-forensics-and-incident-response-dfir` (rename DFIR & Malware Analysis):
  - `malware-analysis-and-sandbox-internals` — Malware Analysis & Sandbox Internals
- Fold 1 into live `authviz`:
  - `zero-trust-architecture-and-iam` — Zero Trust Architecture & IAM

**Fringe / off-core cuts — 2**

- `software-defined-radio-sdr-and-signal-hacking` — Software Defined Radio (SDR) & Signal Hacking — radio/hardware niche, off-core
- `security-engineering-threat-models` — Security Engineering (Threat Models) — process/methodology rather than interactive concept

**Keep planned — 6:** `network-defense-and-traffic-analysis-wireshark-firewalls`, `penetration-testing-and-red-teaming-exploits-c2`, `digital-forensics-and-incident-response-dfir`, `reverse-engineering-and-assembly-low-level-code`, `hardware-security-and-side-channel-attacks-spectre-meltdown`, `software-supply-chain-security-sbom-sigstore-slsa`

### Artificial Intelligence (`ai`) — 65 removals (live kept: 4)

**Direct duplicates — 4**

- `ai-programming-foundations-apis-testing-and-reproducibility` — covered by live `ai-engineering-foundations` + `python-for-ai-engineering` modules
- `numpy-for-ai` — covered by live `python-for-ai-engineering` module (NumPy/vectorization)
- `probability-for-ai` — duplicate of CoreCS `probability-statistics` (keep the CoreCS parent)
- `statistics-for-ai` — duplicate of CoreCS `probability-statistics` (keep the CoreCS parent)

**Merge / fold into a parent — 61**

- Fold 1 into `pandas-polars-and-tabular-data-wrangling`:
  - `data-visualization-and-exploratory-data-analysis` — Data Visualization & Exploratory Data Analysis
- Fold 5 into `optimization-algorithms`:
  - `calculus-and-optimization-mathematics` — Calculus & Optimization Mathematics
  - `loss-functions` — Loss Functions
  - `hyperparameter-optimization` — Hyperparameter Optimization
  - `gradient-descent-for-neural-networks` — Gradient Descent for Neural Networks
  - `deep-learning-optimizers` — Deep Learning Optimizers
- Fold 6 into `machine-learning-foundations`:
  - `linear-regression` — Linear Regression
  - `logistic-regression` — Logistic Regression
  - `support-vector-machines-svm-and-naive-bayes` — Support Vector Machines (SVM) & Naive Bayes
  - `decision-trees` — Decision Trees
  - `ensemble-learning` — Ensemble Learning
  - `k-nearest-neighbors` — K-Nearest Neighbors
- Fold 1 into `model-evaluation-and-metrics`:
  - `cross-validation` — Cross-Validation
- Fold 1 into `unsupervised-learning-and-clustering`:
  - `dimensionality-reduction` — Dimensionality Reduction
- Fold 1 into `feature-engineering`:
  - `feature-selection` — Feature Selection
- Fold 1 into `machine-learning-pipelines`:
  - `complete-machine-learning-project` — Complete Machine Learning Project
- Fold 4 into `neural-network-fundamentals`:
  - `activation-functions` — Activation Functions
  - `forward-propagation` — Forward Propagation
  - `neural-network-loss-functions` — Neural Network Loss Functions
  - `neural-network-architectures` — Neural Network Architectures
- Fold 5 into `training-neural-networks`:
  - `pytorch-fundamentals` — PyTorch Fundamentals
  - `neural-network-from-scratch` — Neural Network From Scratch
  - `weight-initialization` — Weight Initialization
  - `normalization-in-deep-learning` — Normalization in Deep Learning
  - `complete-deep-learning-project` — Complete Deep Learning Project
- Fold 1 into `regularization`:
  - `dropout-and-deep-learning-regularization` — Dropout & Deep Learning Regularization
- Fold 2 into `computer-vision`:
  - `convolutional-neural-networks` — Convolutional Neural Networks
  - `transfer-learning` — Transfer Learning
- Fold 2 into `embeddings-and-representation-learning`:
  - `word-and-text-embeddings` — Word & Text Embeddings
  - `embeddings-for-retrieval` — Embeddings for Retrieval
- Fold 3 into `sequence-models-and-modern-sequence-architectures`:
  - `natural-language-processing-foundations` — Natural Language Processing Foundations
  - `tokenization` — Tokenization
  - `language-models` — Language Models
- Fold 5 into `transformer-architecture`:
  - `attention-mechanism` — Attention Mechanism
  - `self-attention` — Self-Attention
  - `multi-head-attention` — Multi-Head Attention
  - `positional-encoding-and-position-representations` — Positional Encoding & Position Representations
  - `build-a-transformer-from-scratch` — Build a Transformer From Scratch
- Fold 2 into `large-language-models`:
  - `llm-pretraining-and-next-token-prediction` — LLM Pretraining & Next-Token Prediction
  - `llm-reasoning-and-inference-time-generation` — LLM Reasoning & Inference-Time Generation
- Fold 1 into `instruction-tuning-sft-and-preference-alignment-rlhf-dpo`:
  - `parameter-efficient-fine-tuning-lora-and-qlora` — Parameter-Efficient Fine-Tuning: LoRA & QLoRA
- Fold 1 into `prompt-engineering-and-context-engineering`:
  - `long-context-context-windows-and-in-context-learning` — Long Context, Context Windows & In-Context Learning
- Fold 2 into `function-calling-tool-use-and-llm-application-engineering`:
  - `llm-apis-model-selection-and-routing` — LLM APIs, Model Selection & Routing
  - `structured-outputs-and-schema-constrained-generation` — Structured Outputs & Schema-Constrained Generation
- Fold 5 into `rag-fundamentals`:
  - `documents-data-ingestion-and-parsing` — Documents, Data Ingestion & Parsing
  - `text-chunking-and-context-construction` — Text Chunking & Context Construction
  - `rag-generation-grounding-and-citations` — RAG Generation, Grounding & Citations
  - `rag-evaluation-and-retrieval-metrics` — RAG Evaluation & Retrieval Metrics
  - `complete-production-rag-system` — Complete Production RAG System
- Fold 1 into `information-retrieval-and-hybrid-search`:
  - `reranking-and-query-transformation` — Reranking & Query Transformation
- Fold 4 into `ai-agent-fundamentals`:
  - `ai-tools-and-tool-design` — AI Tools & Tool Design
  - `agent-loops-state-and-durable-execution` — Agent Loops, State & Durable Execution
  - `agent-planning-reasoning-and-react` — Agent Planning, Reasoning & ReAct
  - `agent-memory-and-context-management` — Agent Memory & Context Management
- Fold 3 into `agent-workflows-human-in-the-loop-and-orchestration`:
  - `multi-agent-systems-and-coordination` — Multi-Agent Systems & Coordination
  - `agent-security-evaluation-and-reliability` — Agent Security, Evaluation & Reliability
  - `complete-ai-agent-system` — Complete AI Agent System
- Fold 1 into `ai-evaluation-and-evals`:
  - `ai-observability-tracing-and-monitoring` — AI Observability, Tracing & Monitoring
- Fold 2 into `ai-inference-quantization-and-model-serving`:
  - `ai-cost-latency-caching-and-performance-optimization` — AI Cost, Latency, Caching & Performance Optimization
  - `ai-deployment-cicd-and-infrastructure` — AI Deployment, CI/CD & Infrastructure
- Fold 1 into `ai-system-design`:
  - `ai-engineering-capstone` — AI Engineering Capstone

**Keep planned — 32:** `pandas-polars-and-tabular-data-wrangling`, `machine-learning-foundations`, `unsupervised-learning-and-clustering`, `feature-engineering`, `model-evaluation-and-metrics`, `optimization-algorithms`, `regularization`, `machine-learning-pipelines`, `machine-learning-explainability`, `neural-network-fundamentals`, `backpropagation`, `training-neural-networks`, `computer-vision`, `embeddings-and-representation-learning`, `sequence-models-and-modern-sequence-architectures`, `transformer-architecture`, `large-language-models`, `instruction-tuning-sft-and-preference-alignment-rlhf-dpo`, `prompt-engineering-and-context-engineering`, `function-calling-tool-use-and-llm-application-engineering`, `rag-fundamentals`, `vector-databases-and-vector-indexes`, `information-retrieval-and-hybrid-search`, `ai-agent-fundamentals`, `mcp-and-ai-tool-protocols`, `agent-workflows-human-in-the-loop-and-orchestration`, `ai-evaluation-and-evals`, `ai-security-guardrails-and-prompt-injection`, `ai-inference-quantization-and-model-serving`, `scalable-ai-systems-gpus-and-distributed-inference`, `multimodal-ai-and-vision-language-systems`, `ai-system-design`

### Core Computer Science (`corecs`) — 2 removals (live kept: 9)

**Direct duplicates — 1**

- `computer-networks` — covered by live `computer-networks-internals-tcpip` module (50 concepts incl. models/addressing/routing)

**Fringe / off-core cuts — 1**

- `computational-biology` — Computational Biology & Bioinformatics (CRISPR, AlphaFold, DNA Storage) — fringe bioinformatics; existing CoreCS audit also flagged it as optional cut

**Keep planned — 7:** `compilers-runtimes`, `discrete-mathematics`, `theory-of-computation`, `probability-statistics`, `gpu-architecture`, `quantum-computing`, `formal-methods`

### DevOps / Cloud / Engineering (`devops`) — 8 removals (live kept: 5)

**Merge / fold into a parent — 6**

- Fold 2 into live `cloudcosmos`:
  - `infrastructure-as-code-terraform` — Infrastructure as Code (Terraform)
  - `secrets-management` — Secrets Management (Vault, KMS, Rotation)
- Fold 1 into live `loadbalancing`:
  - `rate-limiting-throttling` — Rate Limiting (Throttling)
- Fold 2 into `site-reliability-engineering-slis-slos`:
  - `disaster-recovery-backups` — Disaster Recovery (Backups)
  - `chaos-engineering-failure-injection` — Chaos Engineering (Failure Injection)
- Fold 1 into `observability-systems-logs-metrics`:
  - `ebpf-and-low-level-observability-kernel-hooks-sandboxing` — eBPF & Low-Level Observability (Kernel Hooks, Sandboxing)

**Fringe / off-core cuts — 2**

- `finops-and-cloud-economics-cost-optimization-carbon-tracking` — FinOps & Cloud Economics (Cost Optimization, Carbon Tracking) — finance/accounting, not CS core
- `platform-engineering-and-internal-developer-portals-idps` — Platform Engineering & Internal Developer Portals (IDPs) — org/process topic, poor visualizer fit

**Keep planned — 3:** `cicd-pipeline-visualizer-build-deploy`, `observability-systems-logs-metrics`, `site-reliability-engineering-slis-slos`

### Advanced Engineering & Systems (`advanced`) — 7 removals (live kept: 8)

**Direct duplicates — 2**

- `distributed-systems-visualizer-replication-consistency` — overlaps live `synccosmos` + `systemdesignviz` + `consensusviz`
- `streaming-systems-event-time` — covered by live `mqviz` (streaming/queues)

**Merge / fold into a parent — 4**

- Fold 1 into live `microservicesviz`:
  - `event-sourcing-and-cqrs-writeread-models` — Event Sourcing & CQRS (Write/Read Models)
- Fold 2 into live `operating-systems`:
  - `bootloader-and-kernel-boot-process-startup` — Bootloader & Kernel Boot Process (Startup)
  - `real-time-operating-systems-rtos-and-determinism` — Real-Time Operating Systems (RTOS) & Determinism
- Fold 1 into live `consensusviz` + `systemdesignviz`:
  - `consensus-protocols-raft-paxos-zab` — Consensus Protocols (Raft, Paxos, Zab)

**Fringe / off-core cuts — 1**

- `agent-based-simulation-digital-twins-city-simulation` — Agent-Based Simulation (Digital Twins, City Simulation) — simulation/urban modeling, off-core & expensive to build

**Keep planned — 3:** `performance-engineering-profiling`, `functional-programming-category-theory-immutability`, `computer-graphics-and-physics-raytracing-engines`

## Metadata & cleanup steps if applied

1. Add 308 redirects from removed/renamed slugs to their parent canonical paths (or return 410 for fringe cuts) before deleting `createTopic` entries.
2. Repair metadata on the 82 kept planned topics: real difficulty/minutes/tags, and prerequisite/related edges. Fix the inverted `dbms → sqlcosmos` edge in `topic-meta.ts` (foundations should precede the SQL engine).
3. Retitle `dockercosmos` to Docker & Containers and let `k8scosmos` own Kubernetes; retitle `fundamentals-of-it` if the MS Office chapter is dropped.
4. Keep all 57 live topics and their engine routes. No live engine tests/routes should be removed in this pass.
5. After cleanup, regenerate sitemap/route manifest and update `catalog.test.ts` counts.

## Proposed end state

- **Catalog:** 258 → **139 topics** (57 live + 82 planned)
- **Removed:** 119 planned topics = 14 direct duplicates + 94 merge-only entries + 11 fringe cuts
- **Redundant:** 108 topics (42% of catalog)

