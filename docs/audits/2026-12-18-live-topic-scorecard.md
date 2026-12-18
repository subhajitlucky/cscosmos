# Site-wide Live Topic Audit — Scorecard

Date: 2026-12-18
Scope: all **57 live topics** (canonical `/[domain]/[topicSlug]` landing pages) across 8 domains, audited on the local production build (`cc501be`) after the CSS Visualizer rebuild.
Method: Playwright + axe-core (WCAG 2.0/2.1 A/AA tags) in dark and light themes at 1366×900, mobile overflow at 390×844, page structure (H1 count, `<main>` count), visible word count, console page errors, and HTTP status. Pages with an active guided reader were marked **Guided ✓** (Web Protocols, HTML & Accessibility, CSS Visualizer).

> Update: JSViz Phases 1 and 2 shipped after this scan — scoped shell, single `<main>`, hydration fix, rebuilt Home + Learn, and all 100 concept pages migrated to a unified guided reader with live sandbox and progress migration (all 100 pass axe light/dark and 390px overflow sweeps). Playground/problem contrast polish remains; see `docs/audits/2026-12-18-jsviz-audit.md`.

## Headline results

- **57 / 57** live topic pages return HTTP 200 and have **zero horizontal overflow at 390px**.
- **3 / 57** are on the new guided standard (Web Protocols, HTML & Accessibility, CSS Visualizer): 0 serious/critical axe issues in both themes, single `<main>`, lesson sandbox/checks, and E2E coverage.
- **54 / 57** are still legacy pages:
  - **45** have serious/critical axe violations (41 in both themes, 3 light-only, 1 dark-only).
  - **41** render a nested duplicate `<main>` landmark (legacy engine layouts inside the global CSCosmos main).
  - **4** are axe-clean with a single `<main>` (`/security/websecurity`, `/ai/ai-engineering-foundations`, `/ai/python-for-ai-engineering`, `/corecs/computer-networks-internals-tcpip`) but are not yet on the guided reader standard.
  - **5** are axe-clean but still have the duplicate `<main>` issue (`jsviz`, `tsviz`, `sqlcosmos`, `blockchainviz`, `aicosmos`).
- **2** pages throw React hydration errors (#418) in the browser: `/fullstack/jsviz` and `/fullstack/apiviz`.
- **1** page has two H1 elements: `/web3/blockchainviz`.
- **8** landing pages show fewer than 120 words of visible copy: `jsviz` (87), `apiviz` (77), `blockchainviz` (99), `cryptviz` (108), `consensusviz` (115), `ptopblockchain` (59), `solidityviz` (72), `gitcosmos` (119).
- **4** titles exceed 70 characters: `mongocosmos` (85), `redisviz` (81), `fundamentals-of-it` (78), `memory-allocators` (76).

### Axe rule frequency (theme occurrences across the 45 failing pages)

| Rule | Occurs in theme scans | What it usually means |
| :--- | ---: | :--- |
| `color-contrast` | 81 | Muted/mid-tone text or badges below 4.5:1, especially in light theme |
| `label-content-name-mismatch` | 10 | Accessible name does not include visible text (same shell issue fixed in HTML/CSS engines) |
| `label` | 8 | Form controls without associated labels |
| `button-name` | 4 | Icon-only buttons with no accessible name |
| `link-name` | 4 | Icon-only links with no accessible name |
| `select-name` | 2 | Selects without labels |

## Domain summary

| Domain | Live | Guided ✓ | Legacy axe-bad | Legacy duplicate `<main>` | Mobile overflow | Notes |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| Fullstack | 19 | 3 | 13 | 16 | 0 | Next rebuild target: JSViz (also has hydration error) |
| CoreCS | 9 | 0 | 8 | 8 | 0 | Computer Networks module is axe-clean |
| DSA | 2 | 0 | 2 | 1 | 0 | Arrayviz has unlabelled controls; StringAlgoViz contrast |
| Web3 | 8 | 0 | 7 | 3 | 0 | 5 thin landing pages; BlockchainViz has two H1s |
| Security | 2 | 0 | 1 | 1 | 0 | WebSecurity is axe-clean; AuthViz needs shell/contrast pass |
| AI | 4 | 0 | 1 | 1 | 0 | Two curriculum modules are axe-clean |
| DevOps | 5 | 0 | 5 | 3 | 0 | Choice of catalog cleanup first (16 → 8 proposed) |
| Advanced | 8 | 0 | 8 | 8 | 0 | All 8 need shell/contrast pass |

## Prioritized backlog

1. **P0 — Done:** Web Protocols, HTML & Accessibility, CSS Visualizer.
2. **P1 — Finish Fullstack live topics:** JSViz (hydration error + duplicate main + thin landing copy), TypeScript Visualizer, Browser Internals, React, Next.js, Vue, Svelte, Tailwind, Node, Go, Rust, FastAPI, API Design, SQL, MongoDB, Redis. Fix shared shell issues first (duplicate `<main>`, accessible-name mismatch, light-theme contrast) so each engine gets a quick technical pass before deeper content rebuilds.
3. **P2 — Catalog cleanup before other domains:** approve and execute the proposed cuts for AI (101→36), DSA (40→24), Web3 (22→12), DevOps (16→8), Advanced (18→11), Security (13→8), CoreCS (18→16) from `docs/audits/2026-12-17-topic-catalog-audit.md`, then rebuild the retained live topics domain by domain.
4. **P2 — Shared shell sweep:** fix duplicate `<main>` and `label-content-name-mismatch` globally across legacy engines; this alone removes a large share of technical debt without waiting for full content rebuilds.
5. **P3 — Blueprint pages:** audit the 195 coming-soon pages for metadata accuracy, clear wording, and useful prerequisites once catalog cuts are approved.

## Full scorecard

`Words` = visible words in the main/content region on the canonical landing page. `Axe D/L` = serious/critical violations in dark / light theme. `Overflow` = `scrollWidth - innerWidth` at 390px. `Guided ✓` means the topic is on the new guided-reader standard.

| Domain | Live topic | Canonical path | Words | Axe D/L | Overflow | `<main>` | Status | Priority |
|---|---|---|---:|---|---:|---:|---|---|
| Fullstack | HTTP & Web Protocols (Headers, Caching) | `/fullstack/webprotocols` | 325 | 0 / 0 | 0 | 1 | Guided ✓ | Done |
| Fullstack | HTML & Accessibility (Semantics, ARIA) | `/fullstack/html-cosmos` | 408 | 0 / 0 | 0 | 1 | Guided ✓ | Done |
| Fullstack | CSS Visualizer (Box Model, Flexbox, Grid) | `/fullstack/css-cosmos` | 512 | 0 / 0 | 0 | 1 | Guided ✓ | Done |
| Fullstack | JavaScript Visualizer (Execution, Async, Memory) | `/fullstack/jsviz` | 87 | 0 / 0 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | TypeScript Visualizer (Types, Inference, Compiler) | `/fullstack/tsviz` | 210 | 0 / 0 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | Browser Internals (DOM, Rendering, Storage) | `/fullstack/browseruniverse` | 489 | 2 / 2 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | React Visualizer (Hooks, Reconciliation) | `/fullstack/reactcosmos` | 202 | 1 / 1 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | Next.js Visualizer (Routing, SSR, RSC) | `/fullstack/nextjscosmos` | 143 | 1 / 1 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | Node.js Runtime (Event Loop, libuv) | `/fullstack/nodecosmos` | 217 | 1 / 1 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | API Design (REST, GraphQL) | `/fullstack/apiviz` | 77 | 1 / 1 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | SQL Visualizer (Queries, Indexes) | `/fullstack/sqlcosmos` | 143 | 0 / 0 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | MongoDB Visualizer (Documents, Aggregation) | `/fullstack/mongocosmos` | 208 | 1 / 1 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | Redis Visualizer (Caching, Data Structures) | `/fullstack/redisviz` | 382 | 0 / 1 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | Vue Visualizer (Reactivity, Templates) | `/fullstack/vuecosmos` | 190 | 1 / 1 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | Svelte / SvelteKit Visualizer (Compiler, Reactivity) | `/fullstack/sveltecosmos` | 406 | 1 / 1 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | TailwindCSS Playground (Utility-First CSS) | `/fullstack/tailwindcosmos` | 423 | 0 / 1 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | Go Backend Internals (Goroutines, Memory) | `/fullstack/golangviz` | 334 | 2 / 2 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | Rust Backend Internals (Ownership, Concurrency) | `/fullstack/rustviz` | 256 | 1 / 1 | 0 | 2 | Legacy needs work | P1 |
| Fullstack | Python FastAPI Backend (Async, Dependency Injection) | `/fullstack/fastapicosmos` | 450 | 1 / 1 | 0 | 2 | Legacy needs work | P1 |
| CoreCS | IT Fundamentals (Computer Organization, Boolean Algebra, MS Office) | `/corecs/fundamentals-of-it` | 344 | 2 / 1 | 0 | 2 | Legacy needs work | P2 |
| CoreCS | How Programs Execute (CPU, Memory, I/O) | `/corecs/program-cosmos` | 320 | 1 / 2 | 0 | 2 | Legacy needs work | P2 |
| CoreCS | Digital Logic (Gates, Adders, Flip-Flops) | `/corecs/digital-logic` | 392 | 1 / 1 | 0 | 2 | Legacy needs work | P2 |
| CoreCS | Computer Architecture (CPU, Caches, RISC-V) | `/corecs/computer-architecture` | 466 | 1 / 1 | 0 | 2 | Legacy needs work | P2 |
| CoreCS | Operating Systems (Processes, Memory, Files) | `/corecs/operating-systems` | 202 | 1 / 0 | 0 | 2 | Legacy needs work | P2 |
| CoreCS | Memory Allocators & Heap Management (Malloc, Bins, Fragmentation) | `/corecs/memory-allocators` | 386 | 1 / 1 | 0 | 2 | Legacy needs work | P2 |
| CoreCS | C Programming (Fundamentals, Pointers, Files) | `/corecs/c-programming` | 225 | 1 / 1 | 0 | 2 | Legacy needs work | P2 |
| CoreCS | Computer Networks Internals (TCP/IP) | `/corecs/computer-networks-internals-tcpip` | 315 | 0 / 0 | 0 | 1 | Legacy clean | P2 |
| CoreCS | DBMS Foundations (ERD, Normalization, Transactions) | `/corecs/dbms` | 422 | 2 / 2 | 0 | 2 | Legacy needs work | P2 |
| DSA | Array Visualizer (Memory, Indexing) | `/dsa/arrayviz` | 797 | 3 / 3 | 0 | 2 | Legacy needs work | P2 |
| DSA | String Algorithms (Encoding, Patterns) | `/dsa/stringalgoviz` | 125 | 1 / 1 | 0 | 1 | Legacy needs work | P2 |
| Web3 | Blockchain Fundamentals (Blocks, Transactions) | `/web3/blockchainviz` | 99 | 0 / 0 | 0 | 2 | Legacy needs work | P2 |
| Web3 | Cryptography Fundamentals (Hashing, Signatures) | `/web3/cryptviz` | 108 | 2 / 2 | 0 | 1 | Legacy needs work | P2 |
| Web3 | Merkle Tree Visualizer (Integrity) | `/web3/merkletreeviz` | 150 | 1 / 1 | 0 | 2 | Legacy needs work | P2 |
| Web3 | Patricia Trie Visualizer (State Storage) | `/web3/patriciatrie` | 177 | 2 / 2 | 0 | 2 | Legacy needs work | P2 |
| Web3 | Blockchain Consensus (PoW, PoS) | `/web3/consensusviz` | 115 | 1 / 1 | 0 | 1 | Legacy needs work | P2 |
| Web3 | Blockchain P2P Networking (Gossip) | `/web3/ptopblockchain` | 59 | 1 / 1 | 0 | 1 | Legacy needs work | P2 |
| Web3 | EVM Internals (Storage, Execution) | `/web3/evminternals` | 141 | 1 / 1 | 0 | 1 | Legacy needs work | P2 |
| Web3 | Solidity Smart Contracts (EVM Logic) | `/web3/solidityviz` | 72 | 0 / 1 | 0 | 1 | Legacy needs work | P2 |
| Security | Web Security (XSS, CSRF, CSP, CORS) | `/security/websecurity` | 207 | 0 / 0 | 0 | 1 | Legacy clean | P2 |
| Security | Authentication & Authorization (JWT, OAuth2) | `/security/authviz` | 237 | 1 / 1 | 0 | 2 | Legacy needs work | P2 |
| AI | AI Engineering Foundations | `/ai/ai-engineering-foundations` | 479 | 0 / 0 | 0 | 1 | Legacy clean | P2 |
| AI | Python for AI Engineering | `/ai/python-for-ai-engineering` | 1276 | 0 / 0 | 0 | 1 | Legacy clean | P2 |
| AI | Linear Algebra for AI | `/ai/aimathviz` | 223 | 1 / 1 | 0 | 1 | Legacy needs work | P2 |
| AI | AI Application Engineering (RAG, Agents, Vector Search) | `/ai/aicosmos` | 483 | 0 / 0 | 0 | 2 | Legacy needs work | P2 |
| DevOps | Docker & Kubernetes Visualizer (Containers, Pods) | `/devops/dockercosmos` | 885 | 1 / 1 | 0 | 2 | Legacy needs work | P2 |
| DevOps | Git & Version Control (Commits, Branches) | `/devops/gitcosmos` | 119 | 1 / 1 | 0 | 1 | Legacy needs work | P2 |
| DevOps | Kubernetes & Orchestration (Scheduling) | `/devops/k8scosmos` | 175 | 1 / 1 | 0 | 2 | Legacy needs work | P2 |
| DevOps | Cloud Architecture Visualizer (AWS, Scaling) | `/devops/cloudcosmos` | 125 | 1 / 1 | 0 | 1 | Legacy needs work | P2 |
| DevOps | Load Balancing (Traffic Distribution) | `/devops/loadbalancing` | 142 | 2 / 2 | 0 | 2 | Legacy needs work | P2 |
| Advanced | WebAssembly Internals (Wasm & Linear Memory) | `/advanced/wasmcosmos` | 420 | 1 / 1 | 0 | 2 | Legacy needs work | P2 |
| Advanced | Spatial Computing & XR (3D UI, WebXR) | `/advanced/xrcosmos` | 389 | 2 / 2 | 0 | 2 | Legacy needs work | P2 |
| Advanced | Cross-Platform Internals (React Native Bridge vs Skia) | `/advanced/crossplatformviz` | 915 | 1 / 1 | 0 | 2 | Legacy needs work | P2 |
| Advanced | Microservices Architecture (Services, Failures) | `/advanced/microservicesviz` | 707 | 1 / 1 | 0 | 2 | Legacy needs work | P2 |
| Advanced | Object-Oriented Design & Patterns (SOLID, LLD) | `/advanced/lldcosmos` | 623 | 1 / 1 | 0 | 2 | Legacy needs work | P2 |
| Advanced | System Design & Scalability (Caching, Sharding) | `/advanced/systemdesignviz` | 870 | 2 / 2 | 0 | 2 | Legacy needs work | P2 |
| Advanced | Real-Time Sync Algorithms (CRDTs & OT) | `/advanced/synccosmos` | 411 | 1 / 2 | 0 | 2 | Legacy needs work | P2 |
| Advanced | Message Queues Visualizer (Pub/Sub, Retries) | `/advanced/mqviz` | 388 | 1 / 1 | 0 | 2 | Legacy needs work | P2 |

## Suggested next move

Run a **shared legacy-shell remediation pass** (duplicate `<main>`, accessible-name mismatch, labelled icon buttons, light-theme contrast tokens) across the 54 legacy live topics, then rebuild **JSViz** as the fourth guided topic and first non-rebuilt fullstack engine.
