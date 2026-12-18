# Site-wide Live Topic Audit — Scorecard

Date: 2026-12-18
Scope: all **57 live topics** (canonical `/[domain]/[topicSlug]` landing pages) across 8 domains.
Method: Playwright + axe-core (WCAG 2.0/2.1 A/AA tags) in dark and light themes at 1366×900, mobile horizontal-overflow check at 390×844, page structure (H1 count, `<main>` count), visible word count, and browser page errors on the local production build.

> **Post-remediation result:** the shared legacy-shell remediation pass (see `docs/audits/2026-12-18-legacy-shell-remediation.md`) cleared every axe serious/critical violation, duplicate `<main>` landmark, hydration error, duplicate H1, and 390px overflow found in the first scan.

## Headline results

- **57 / 57** live topic pages return HTTP 200 and have **zero horizontal overflow at 390px**.
- **57 / 57** pass axe-core with **0 serious/critical violations in both dark and light themes**.
- **57 / 57** render a single `<main>` landmark and a single `<h1>`.
- **0 / 57** throw React hydration or runtime page errors.
- **4 / 57** are on the full guided-reader standard (Web Protocols, HTML & Accessibility, CSS Visualizer, JSViz); the other **53** are legacy engines with remediated shells, awaiting deeper content/tool rebuilds.
- Remaining quality backlog: **10** landing pages have fewer than 120 visible words and **4** titles exceed 70 characters (listed below).

## Domain summary

| Domain | Live | Guided ✓ | Axe clean (dark / light) | Single `<main>` | 390px overflow | Notes |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| Fullstack | 19 | 4 | 19 / 19 | 19 / 19 | 0 | JSViz shell + playground/problem polish complete; curated overrides for 4 loosely mapped concepts |
| CoreCS | 9 | 0 | 9 / 9 | 9 / 9 | 0 | Shell remediation plus single-main fixes for Digital Logic, Computer Architecture, Memory Allocators |
| DSA | 2 | 0 | 2 / 2 | 2 / 2 | 0 | ArrayViz labels + contrast and StringAlgoViz shell cleaned |
| Web3 | 8 | 0 | 8 / 8 | 8 / 8 | 0 | BlockchainViz single H1; MerkleTree/PatriciaTrie/Consensus/EVM contrast fixed |
| Security | 2 | 0 | 2 / 2 | 2 / 2 | 0 | AuthViz shell/nav/contrast fixed; WebSecurity remains clean |
| AI | 4 | 0 | 4 / 4 | 4 / 4 | 0 | AI module link overflow fixed; AimathViz contrast + mobile fixed |
| DevOps | 5 | 0 | 5 / 5 | 5 / 5 | 0 | Docker/K8s contrast + mobile nav, GitCosmos/CloudCosmos/LoadBalancing cleaned |
| Advanced | 8 | 0 | 8 / 8 | 8 / 8 | 0 | Wasm, XR, Cross-platform, Microservices, LLD, SystemDesign, Sync, MQ all clean |

## What the remediation fixed

See `docs/audits/2026-12-18-legacy-shell-remediation.md` for the full change list. In summary:

- **Single `<main>` landmark:** inner engines now own their `<main>`; the outer route wrapper is a neutral container for self-contained sites; added missing landmarks to 10 engines and removed nested ones.
- **Axe contrast:** retuned dark/light token roles and fixed low-contrast utility classes across 36 legacy engines; 0 serious/critical nodes remain on all 57 landing pages in both themes.
- **Accessible names and form labels:** fixed theme-toggle names, icon-only button/link names, empty overlay links, back-link mismatches, and unlabelled inputs, selects, and sliders.
- **Hydration:** APIViz path calculation now normalises canonical rewrite URLs so SSR and client markup agree.
- **390px support:** compact mobile navbars (labels hidden below `sm` with accessible names retained), wrapped footers, constrained grid children, and contained off-screen motion transforms; 0 overflow pages across all 57 topics.
- **JSViz follow-ups:** EventLoopStepper / V8GarbageCollector contrast, Monaco dark theme, and curated content overrides for the four loosely mapped concepts.

## Remaining quality backlog

### Thin landing pages (<120 visible words)

| Path | Visible words |
| :--- | ---: |
| `/web3/ptopblockchain` | 59 |
| `/fullstack/apiviz` | 62 |
| `/web3/solidityviz` | 72 |
| `/web3/blockchainviz` | 76 |
| `/devops/loadbalancing` | 92 |
| `/fullstack/nextjscosmos` | 108 |
| `/fullstack/sqlcosmos` | 108 |
| `/web3/cryptviz` | 108 |
| `/web3/consensusviz` | 115 |
| `/devops/gitcosmos` | 119 |

### Titles longer than 70 characters

| Path | Length | Title |
| :--- | ---: | :--- |
| `/fullstack/mongocosmos` | 85 | MongoCosmos: MongoDB Queries, WiredTiger Engine & Distributed Architecture \| CSCosmos |
| `/fullstack/redisviz` | 81 | RedisCosmos: Redis Commands, Data Structures, TTL & Cache Architecture \| CSCosmos |
| `/corecs/fundamentals-of-it` | 78 | IT Fundamentals (Computer Organization, Boolean Algebra, MS Office) - CSCosmos |
| `/corecs/memory-allocators` | 76 | Memory Allocators & Heap Management (Malloc, Bins, Fragmentation) - CSCosmos |

### Suggested next move

1. Rebuild **TypeScript Visualizer (`tsviz`)** as the next guided fullstack engine (it is already axe-clean and has a stable shell).
2. Deepen the thin legacy landings as part of each engine's content rebuild rather than adding filler.
3. Continue the approved catalog cuts for AI, DSA, Web3, DevOps, Advanced, Security, and CoreCS before polishing topics that may be merged.

## Full scorecard

`Words` = visible words in the main/content region on the canonical landing page. `Axe D/L` = serious/critical violations in dark / light theme. `Overflow` = `scrollWidth - innerWidth` at 390×844. `<main>` = count of `<main>` landmarks.

| Domain | Live topic | Canonical path | Words | Axe D/L | Overflow | `<main>` | Status |
| :--- | :--- | :--- | ---: | --- | ---: | ---: | :--- |
| Fullstack | HTTP & Web Protocols (Headers, Caching) | `/fullstack/webprotocols` | 259 | 0 / 0 | 0 | 1 | Guided ✓ |
| Fullstack | HTML & Accessibility (Semantics, ARIA) | `/fullstack/html-cosmos` | 464 | 0 / 0 | 0 | 1 | Guided ✓ |
| Fullstack | CSS Visualizer (Box Model, Flexbox, Grid) | `/fullstack/css-cosmos` | 395 | 0 / 0 | 0 | 1 | Guided ✓ |
| Fullstack | JavaScript Visualizer (Execution, Async, Memory) | `/fullstack/jsviz` | 546 | 0 / 0 | 0 | 1 | Guided ✓ |
| Fullstack | TypeScript Visualizer (Types, Inference, Compiler) | `/fullstack/tsviz` | 192 | 0 / 0 | 0 | 1 | Shell remediated |
| Fullstack | Browser Internals (DOM, Rendering, Storage) | `/fullstack/browseruniverse` | 463 | 0 / 0 | 0 | 1 | Shell remediated |
| Fullstack | React Visualizer (Hooks, Reconciliation) | `/fullstack/reactcosmos` | 146 | 0 / 0 | 0 | 1 | Shell remediated |
| Fullstack | Next.js Visualizer (Routing, SSR, RSC) | `/fullstack/nextjscosmos` | 108 | 0 / 0 | 0 | 1 | Shell remediated · thin landing |
| Fullstack | Node.js Runtime (Event Loop, libuv) | `/fullstack/nodecosmos` | 196 | 0 / 0 | 0 | 1 | Shell remediated |
| Fullstack | API Design (REST, GraphQL) | `/fullstack/apiviz` | 62 | 0 / 0 | 0 | 1 | Shell remediated · thin landing |
| Fullstack | SQL Visualizer (Queries, Indexes) | `/fullstack/sqlcosmos` | 108 | 0 / 0 | 0 | 1 | Shell remediated · thin landing |
| Fullstack | MongoDB Visualizer (Documents, Aggregation) | `/fullstack/mongocosmos` | 171 | 0 / 0 | 0 | 1 | Shell remediated |
| Fullstack | Redis Visualizer (Caching, Data Structures) | `/fullstack/redisviz` | 346 | 0 / 0 | 0 | 1 | Shell remediated |
| Fullstack | Vue Visualizer (Reactivity, Templates) | `/fullstack/vuecosmos` | 167 | 0 / 0 | 0 | 1 | Shell remediated |
| Fullstack | Svelte / SvelteKit Visualizer (Compiler, Reactivity) | `/fullstack/sveltecosmos` | 368 | 0 / 0 | 0 | 1 | Shell remediated |
| Fullstack | TailwindCSS Playground (Utility-First CSS) | `/fullstack/tailwindcosmos` | 390 | 0 / 0 | 0 | 1 | Shell remediated |
| Fullstack | Go Backend Internals (Goroutines, Memory) | `/fullstack/golangviz` | 250 | 0 / 0 | 0 | 1 | Shell remediated |
| Fullstack | Rust Backend Internals (Ownership, Concurrency) | `/fullstack/rustviz` | 158 | 0 / 0 | 0 | 1 | Shell remediated |
| Fullstack | Python FastAPI Backend (Async, Dependency Injection) | `/fullstack/fastapicosmos` | 410 | 0 / 0 | 0 | 1 | Shell remediated |
| DSA | Array Visualizer (Memory, Indexing) | `/dsa/arrayviz` | 746 | 0 / 0 | 0 | 1 | Shell remediated |
| DSA | String Algorithms (Encoding, Patterns) | `/dsa/stringalgoviz` | 125 | 0 / 0 | 0 | 1 | Shell remediated |
| Web3 | Blockchain Fundamentals (Blocks, Transactions) | `/web3/blockchainviz` | 76 | 0 / 0 | 0 | 1 | Shell remediated · thin landing |
| Web3 | Cryptography Fundamentals (Hashing, Signatures) | `/web3/cryptviz` | 108 | 0 / 0 | 0 | 1 | Shell remediated · thin landing |
| Web3 | Merkle Tree Visualizer (Integrity) | `/web3/merkletreeviz` | 138 | 0 / 0 | 0 | 1 | Shell remediated |
| Web3 | Patricia Trie Visualizer (State Storage) | `/web3/patriciatrie` | 122 | 0 / 0 | 0 | 1 | Shell remediated |
| Web3 | Blockchain Consensus (PoW, PoS) | `/web3/consensusviz` | 115 | 0 / 0 | 0 | 1 | Shell remediated · thin landing |
| Web3 | Blockchain P2P Networking (Gossip) | `/web3/ptopblockchain` | 59 | 0 / 0 | 0 | 1 | Shell remediated · thin landing |
| Web3 | EVM Internals (Storage, Execution) | `/web3/evminternals` | 141 | 0 / 0 | 0 | 1 | Shell remediated |
| Web3 | Solidity Smart Contracts (EVM Logic) | `/web3/solidityviz` | 72 | 0 / 0 | 0 | 1 | Shell remediated · thin landing |
| Security | Web Security (XSS, CSRF, CSP, CORS) | `/security/websecurity` | 129 | 0 / 0 | 0 | 1 | Shell remediated |
| Security | Authentication & Authorization (JWT, OAuth2) | `/security/authviz` | 200 | 0 / 0 | 0 | 1 | Shell remediated |
| AI | AI Engineering Foundations | `/ai/ai-engineering-foundations` | 479 | 0 / 0 | 0 | 1 | Shell remediated |
| AI | Python for AI Engineering | `/ai/python-for-ai-engineering` | 1276 | 0 / 0 | 0 | 1 | Shell remediated |
| AI | Linear Algebra for AI | `/ai/aimathviz` | 223 | 0 / 0 | 0 | 1 | Shell remediated |
| AI | AI Application Engineering (RAG, Agents, Vector Search) | `/ai/aicosmos` | 436 | 0 / 0 | 0 | 1 | Shell remediated |
| CoreCS | IT Fundamentals (Computer Organization, Boolean Algebra, MS Office) | `/corecs/fundamentals-of-it` | 314 | 0 / 0 | 0 | 1 | Shell remediated |
| CoreCS | How Programs Execute (CPU, Memory, I/O) | `/corecs/program-cosmos` | 309 | 0 / 0 | 0 | 1 | Shell remediated |
| CoreCS | Digital Logic (Gates, Adders, Flip-Flops) | `/corecs/digital-logic` | 379 | 0 / 0 | 0 | 1 | Shell remediated |
| CoreCS | Computer Architecture (CPU, Caches, RISC-V) | `/corecs/computer-architecture` | 453 | 0 / 0 | 0 | 1 | Shell remediated |
| CoreCS | Operating Systems (Processes, Memory, Files) | `/corecs/operating-systems` | 177 | 0 / 0 | 0 | 1 | Shell remediated |
| CoreCS | Memory Allocators & Heap Management (Malloc, Bins, Fragmentation) | `/corecs/memory-allocators` | 374 | 0 / 0 | 0 | 1 | Shell remediated |
| CoreCS | C Programming (Fundamentals, Pointers, Files) | `/corecs/c-programming` | 198 | 0 / 0 | 0 | 1 | Shell remediated |
| CoreCS | Computer Networks Internals (TCP/IP) | `/corecs/computer-networks-internals-tcpip` | 315 | 0 / 0 | 0 | 1 | Shell remediated |
| CoreCS | DBMS Foundations (ERD, Normalization, Transactions) | `/corecs/dbms` | 377 | 0 / 0 | 0 | 1 | Shell remediated |
| DevOps | Docker & Kubernetes Visualizer (Containers, Pods) | `/devops/dockercosmos` | 836 | 0 / 0 | 0 | 1 | Shell remediated |
| DevOps | Git & Version Control (Commits, Branches) | `/devops/gitcosmos` | 119 | 0 / 0 | 0 | 1 | Shell remediated · thin landing |
| DevOps | Kubernetes & Orchestration (Scheduling) | `/devops/k8scosmos` | 157 | 0 / 0 | 0 | 1 | Shell remediated |
| DevOps | Cloud Architecture Visualizer (AWS, Scaling) | `/devops/cloudcosmos` | 125 | 0 / 0 | 0 | 1 | Shell remediated |
| DevOps | Load Balancing (Traffic Distribution) | `/devops/loadbalancing` | 92 | 0 / 0 | 0 | 1 | Shell remediated · thin landing |
| Advanced | WebAssembly Internals (Wasm & Linear Memory) | `/advanced/wasmcosmos` | 382 | 0 / 0 | 0 | 1 | Shell remediated |
| Advanced | Spatial Computing & XR (3D UI, WebXR) | `/advanced/xrcosmos` | 353 | 0 / 0 | 0 | 1 | Shell remediated |
| Advanced | Cross-Platform Internals (React Native Bridge vs Skia) | `/advanced/crossplatformviz` | 857 | 0 / 0 | 0 | 1 | Shell remediated |
| Advanced | Microservices Architecture (Services, Failures) | `/advanced/microservicesviz` | 569 | 0 / 0 | 0 | 1 | Shell remediated |
| Advanced | Object-Oriented Design & Patterns (SOLID, LLD) | `/advanced/lldcosmos` | 469 | 0 / 0 | 0 | 1 | Shell remediated |
| Advanced | System Design & Scalability (Caching, Sharding) | `/advanced/systemdesignviz` | 820 | 0 / 0 | 0 | 1 | Shell remediated |
| Advanced | Real-Time Sync Algorithms (CRDTs & OT) | `/advanced/synccosmos` | 366 | 0 / 0 | 0 | 1 | Shell remediated |
| Advanced | Message Queues Visualizer (Pub/Sub, Retries) | `/advanced/mqviz` | 350 | 0 / 0 | 0 | 1 | Shell remediated |
