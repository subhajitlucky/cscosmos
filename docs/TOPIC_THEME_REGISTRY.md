# CSCosmos — Live Topic Theme Registry

Status: **Active — Full Stack baseline 2026-12-18; three-topic visual overhaul 2026-12-21 (Supply Chain, Docker, K8s); CloudCosmos learning-depth upgrade 2026-12-21 (visual identity preserved); new flagship ML/AI Engineering site 2026-12-22; ML/AI frontend rework 2026-12-22**
Scope: **all 19 Full Stack live topics + Supply Chain Security (`/security/supplychain`) + Docker & Containers (`/devops/dockercosmos`) + Kubernetes & Orchestration (`/devops/k8scosmos`) + Cloud Architecture (`/devops/cloudcosmos`) + ML/AI Engineering (`/ai/ml-ai-engineering`)**
Rule: **Every live topic keeps its own visual identity and subject-native interactions.** Shared learning mechanics and accessibility standards are allowed; shared palettes, layout archetypes, and signature motifs are not.

This file is the source of truth before any topic redesign. If a topic is not listed here, add its theme row and check it against all existing rows before changing UI.

---

## Shared baseline (does not make themes identical)

Every live topic keeps the site-wide guarantees:

- Single `<main>` and single `<h1>`; WCAG AA contrast in light and dark; axe serious/critical = 0.
- Keyboard reachable controls, visible focus, accessible names, reduced-motion safe motion.
- 390px mobile support with no horizontal overflow.
- Solid accents, no decorative color gradients; motion optional and non-blocking.
- Local-first progress, notes, bookmarks, and tab actions through shared invisible infrastructure.
- Engine tokens are scoped to the engine root (`--<engine>-*` / `.engine-root`) and never leak into the shared Lumen shell.
- Routes stay subject-native. A learning path is `/learn` when that is the natural label for the subject; Next.js uses its `/concepts` mastery path and Go uses `/path`, for example. **Do not force an identical sitemap onto every topic.**

---

## Locked guided identities (do not redesign)

| Topic | Theme name | Palette / material | Typography | Signature UI/UX |
| :--- | :--- | :--- | :--- | :--- |
| `/fullstack/webprotocols` | **Protocol field guide / network exchange log** | Lumen paper + cyan/emerald accents | Fraunces display + Inter + JetBrains Mono | Dark request/response exchange bar, request trace hero, lesson-specific labs, practice-by-level breakdown |
| `/fullstack/html-cosmos` | **Warm editorial element specimen** | Cream/ink, burnt orange + olive/lime | Fraunces display + Inter | Asymmetric hero with live `specimen.html`, numbered reading flow, specimen metadata column, semantic outline |
| `/fullstack/css-cosmos` | **Colourful bento design playground** | Lumen surfaces + per-track accents across 9 tracks | Syne display + Inter | Bento hero tiles, swatch/track panels, CSS Tinker Lab, per-lesson editor sandbox |
| `/fullstack/jsviz` | **Runtime terminal / inspector** | Dark terminal surfaces + lime/emerald | Space Grotesk + JetBrains Mono + Inter | Terminal prompt path bar, call-stack/heap/event-loop inspector, console sandbox, `// module_01` labels |

**Do not reuse:** cyan/emerald exchange-log hero; warm cream + burnt orange editorial specimen; rainbow bento tiles; dark terminal window with lime prompt bar.

---

## 15 legacy Full Stack topics — implemented identities

All 15 were audited individually on 2026-12-18 (see `docs/audits/2026-12-18-fullstack-legacy-15-upgrade.md`). Status is `Implemented` for the baseline upgrade; keep each row updated when a deeper content pass lands.

| Topic | Theme name | Implemented palette / material | Typography | Signature UI/UX and current surfaces | Must not look like |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/fullstack/tsviz` | **Type Blueprint / compiler drafting desk** | Cream drafting paper `#f4f1e8`, ink navy `#10192b`, cobalt `#3178c6`/`#1d5fa8`, redline annotations; dark midnight navy `#0b1424` + ice blue | Bricolage Grotesque + Fira Code + Inter | Drafting-sheet grid and annotation rail; `/learn` 3-phase Blueprint with 21-sheet review log + three phase-gate checks; `/concepts` catalog + 21 concept sheets; `/problems` 50 tasks + detail; `/playground` | No terminal chrome, no bento tile grid |
| `/fullstack/browseruniverse` | **Browser Planetarium / rendering observatory** | Midnight indigo `#0b1220` / pale sky light, cyan `#22d3ee`, violet `#7c3aed`, green signal; orbit glass | Syne + DM Mono + Inter | Orbit flight plan `/learn` (4 stages, 14 beacons, local log) linked with topic “Mark explored”; `/problems` 12 Pipeline Forensics traces with evidence + verify-next check; existing 14 visualizers, tour, sandbox, about; mobile menu | Not a flat dashboard, not dark terminal, not protocol field guide |
| `/fullstack/reactcosmos` | **Component Constellation / atomic orbit** | Graphite/ice steel, React cyan `#00d8ff` (text-safe `#0369a1` light / `#22d3ee` dark), indigo/cyan accents | Syne + DM Mono + Inter | Constellation orbit field; `/problems` 12-case Render Clinic (symptom → snippet → mechanism → treatment plan); `/learn` 35-topic odyssey pathway + 35 custom topic visualizers; `/playground`; about | Not terminal green, not browser planetarium; orbit motif is React-only |
| `/fullstack/nextjscosmos` | **Edge Cockpit / route-tree flight deck** | Carbon `#070b09` + emerald `#34d399`/`#047857` + zinc neutrals; light white/zinc + emerald ink | Space Grotesk + JetBrains Mono + Inter | Rebuilt home with interactive “Route rendering cockpit” (ISR / dynamic SSR / PPR-Suspense scenarios), flight-deck mental model, practice CTA; `/problems` 12 Edge Incident Console traces; `/concepts` 35-topic 5-phase mastery path with progress; 5 error debugger cases; `/playground` | Not Node’s charcoal + amber reactor, not browser planetarium |
| `/fullstack/nodecosmos` | **Libuv Reactor Room** | Warm slate `#f4f6f2` / deep charcoal `#0f141b`, Node jade `#256c32`→`#68a063`, queue amber `#f2b84b`, bone cards | Plus Jakarta Sans + JetBrains Mono + Inter | `/learn` 4-stage operator path through the 12 authored runtime lessons + 4 simulation panels; `/problems` interactive quiz + **15 standalone `/problems/[id]` pages** with shared local progress; 6-phase loop, streams, thread-pool, memory labs; 280-concept roadmap catalog; cheatsheet, flashcards | No tree/orbit motif, no terminal window framing |
| `/fullstack/apiviz` | **Protocol CRT / contract switchboard** | Deep slate `#05070f`/`#0c1a1d` shell, cyan/verdigris `#22d3ee`/`#2dd4bf`, magenta signal accents, porcelain text; brass accents in switchboard panels | Bricolage Grotesque + Fira Code + Inter | Expanded home with interactive protocol switchboard (REST / GraphQL / gRPC / tRPC), labs, tools, practice CTA; `/problems` 12-case Contract Review Board; **wired previously orphaned** `/concepts` (20) + detail, `/protocols-lab`, `/graphql-lab`, `/dataloader-lab`, `/idempotency-lab`, `/flashcards`, `/cheatsheet`; `/learn` 15 lessons; `/playground`, `/about` | Not paper/emerald protocol field guide, not orange HTML specimen, not cobalt TypeScript blueprint |
| `/fullstack/sqlcosmos` | **Relational Ledger / table archive** | Parchment `#efe6d5` / archive ink `#14110e`, espresso `#1f1712`, vermilion stamp `#9f1d24`, brass `#6b4208`, ruled ledger lines | Fraunces + DM Mono + Inter | Expanded ledger home; `/learn` 5-chapter, 50-entry reading ledger with local register; `/problems` 100 live-evaluated queries + **standalone `/problems/[id]` pages** (shared progress + evaluator); 4 labs (B+ tree, EXPLAIN, joins, playground); 50 concepts; flashcards, cheatsheet | Not warm editorial HTML specimen; ledger is archival, serif, data-dense |
| `/fullstack/mongocosmos` | **Document Atlas / BSON field notebook** | Warm ivory `#f5f7f0` / forest `#0f1a14`, leaf green `#13aa52`, slate ink `#1f2933`, bone `#e9eee1`, grid-paper notes | Fraunces + Fira Code + Inter | `/learn` 5-section Document Atlas (50 field notes + local log), home path CTA; `/problems` 50 live-evaluated MQL/pipeline challenges + **standalone `/problems/[id]` pages**; 4 engine labs (WiredTiger, aggregation, replica, sharding); 50 concepts; flashcards, cheatsheet | Not generic botanical green; distinct from Node jade reactor and Web Protocols cyan/emerald |
| `/fullstack/redisviz` | **Signal Engine / in-memory switchboard** | Warm cream `#f6f0e8` / charcoal `#17181b`, Redis red `#a61b12`/`#d9382e`, key amber `#92400e`, grid signal lanes | Space Grotesk + JetBrains Mono + Inter | `/learn` 3-track Signal Engine operator path (15 lessons + local lock); `/problems` 18 live-store command challenges + **standalone `/problems/[id]` pages** with console and validation; structure/TTL/cache labs; 15 concepts; playground, flashcards, cheatsheet | Not red-on-black terminal; crisp instrumentation signal board |
| `/fullstack/vuecosmos` | **Reactive Atelier / composition garden** | Dark `#111117` / warm cream light `#faf9f5`, lime `#d9f95e`/`#166534`, coral `#ff745d`, sky, violet, mint | Syne + DM Mono | Existing atelier home, 52-topic concept map, 52 topic pages with code playground, `/playground`; new `/problems` 12 Reactive Atelier clinics (observation → probe → diagnosis → patch) with local progress | Not React’s cyan orbit/atom; not CSS bento or pastel gradient playground |
| `/fullstack/sveltecosmos` | **Rune Forge / compile-time workshop** | Vermilion `#ff3e00`/`#ff6200`, midnight navy `#0c0d12`, mint `#00f090`/`#b7f7d8`, steel, forge grid | Syne + DM Mono + JetBrains Mono | Existing forge home, 11-lesson concept map + detail pages, Runes Sandbox, Compiler AST Lab; new `/problems` 12 Rune Forge Trials (source → rune fix → forged patch) with local progress | Not HTML orange editorial cream; dark metallic, geometric forge with rune chips |
| `/fullstack/tailwindcosmos` | **Utility Token Shelf / spec sheet** | Graphite navy `#07090e` / white light, cyan `#06b6d4`, amber `#f59e0b`, rose `#f43f5e`, indigo `#6366f1`, swatches + ruler | Syne + DM Mono + Inter | Existing home with live JIT preview, 9-topic concept map + detail pages, playground, token matrix; new `/problems` 12 Utility Shelf puzzles (target CSS spec → class selection → compiled output) with local progress | Not CSS rainbow bento; systematic shelf/spec-sheet layout |
| `/fullstack/golangviz` | **Gopher Harbor / goroutine ferry** | Harbor paper `#f5efe2` / deep navy `#071a26`, Go blue `#00add8`/`#006c8f`, seafoam `#0b5f59`, harbor grid | Space Grotesk + Fira Code + Inter | Scoped Harbor tokens; home CTAs; 70-concept `/path` 16-level roadmap, labs, playground, cheatsheet, flashcards, pitfalls; new `/problems` 12 Harbor Drills (channel ownership, scheduler spins, leaks, map races, slice aliasing) with local progress | Not Next.js emerald cockpit or Node jade reactor; maritime/blueprint light feel |
| `/fullstack/rustviz` | **Oxide Schematic / ownership forge** | Iron graphite `#0d1117`, rust amber `#f15a24`/`#a63a0c`/`#fb923c`, pale steel, cyan/emerald lab accents | Plus Jakarta Sans + Fira Code | Oxide schematic grid; new `/learn` 4-stage pathway through all 100 concepts with local blueprint log + lab/practice links; fixed 5 broken lab lesson links; 100 concepts, 6 labs, 100 problems + detail, 100 interview + detail, pitfalls, flashcards, cheatsheet | Not Svelte’s vermilion/mint forge; Rust is schematic line-art with amber/cyan on iron |
| `/fullstack/fastapicosmos` | **ASGI Transit / dependency line** | Petrol `#072a2e` / warm white `#fffdf8`, teal `#10b981`/`#34d399`, violet, rose, sky; transit line map | Bricolage Grotesque + DM Mono + Inter | Scoped transit tokens; home ASGI pipeline; 10-topic concept map + detail pages, DI Graph Lab, AsyncIO Lab; new `/problems` 12 ASGI Transit dispatcher drills with progress and reroute playbooks; new `/cheatsheet` searchable copy-ready recipes | Not purple/cyan browser observatory or Next.js emerald cockpit; petrol + teal + transit map is unique |

---

## Security — implemented identity (2026-12-21)

| Topic | Theme name | Implemented palette / material | Typography | Signature UI/UX and current surfaces | Must not look like |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/security/supplychain` (cross-listed at `/devops/supplychain`) | **Evidence Ledger / court-record broadsheet** | Archival stock `#f3ede2` / ink black-burgundy `#130b0e`, oxblood evidence red `#8f1d2c` (dark `#ff9aa2`), verified forest `#1d5b44` (dark `#8fe3bd`), bronze rule `#ad9980`; double-rule mastheads, drop caps, evidence stamps, artifact passport, marginalia | Fraunces editorial serif display + Inter body + DM Mono labels | Masthead with edition line and index; front-page hero with “Trust is a chain of evidence.”; interactive custody ledger (Source → Dependencies → Build → Signature → Deploy) with artifact tamper passport; 4-chapter broadsheet; dark Provenance Forge spread; `/learn` ruled ledger path with cross-examination gates; `/concepts` archive index; `/concepts/[id]` case file with drop cap + marginalia; `/lab` Provenance Forge; `/problems` + `/[id]` incident files; `/cheatsheet` recipe index | Not Docker's industrial paper manual, not K8sCosmos's dark control tower, not a terminal window, not a lavender/purple wax-seal card deck, not a transit map, not an orbit field, not a bento tile wall |

**Do not reuse:** oxblood + archival-stock + forest “evidence ledger” palette, double-rule masthead + edition index, drop-cap case-file layout, or the custody-ledger artifact passport on any other topic.

---

## DevOps — implemented identity (2026-12-21)

| Topic | Theme name | Implemented palette / material | Typography | Signature UI/UX and current surfaces | Must not look like |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/devops/dockercosmos` (cross-listed at `/fullstack/dockercosmos`) | **Dry Dock / exploded container manual** | Engineering paper `#f1eee7` / foundry graphite `#0c0f12`, signal orange `#b2410b` (dark `#f08a43`), blueprint cobalt `#164b87` (dark `#8db8ff`), verification teal `#0a6b5c`; chamfered cutaway slabs, numbered manual tabs, double rules, registration plates | Bricolage Grotesque display + Inter body + JetBrains Mono | Manual-tab navbar with ruler-stripe; front-page hero “A container is a promise the kernel keeps.” with interactive five-slab exploded container cutaway (CLI → dockerd/containerd → runc → OverlayFS → kernel); four-system contents ledger; dark engine bench embedding the CLI simulator; breakdown-ticket process; `/learn` work-order manual with chapter QA sign-offs; `/concepts` drawing register of specimen plates; `/concepts/[id]` teardown sheet with left rail + bench model + fault/correction table; `/labs` test-bay floor; `/problems` + `/[id]` breakdown tickets; `/flashcards` cargo-tag cards; `/cheatsheet` recipe wall; `/k8s-lab` bridge bay | Not K8sCosmos's dark radar control room, not Supply Chain's editorial evidence ledger, not cool concrete/cobalt “container yard” cards, not a terminal-only shell, not a purple SaaS dashboard, not a Kubernetes curriculum |
| `/devops/k8scosmos` | **Cluster Control Tower / live flight deck** | Ice-porcelain light `#f2f5f6` (dark `#050b11`), flight-deck navy `#050c14`/`#07111b`, radar mint `#69f0d0` (text-safe `#075e53` light), beacon amber `#ffba3d` (text-safe `#8a4300` light), telemetry cobalt `#7ab5ff` (text-safe `#1757b8` light), alert crimson; hairline grids, flight strips, oversized slab data | Chakra Petch display + IBM Plex Sans body + JetBrains Mono | Dark full-bleed control-room hero “Command the cluster. Explain every placement.” with live cluster console (Deploy / Pending / Preempt scenarios, topology, queue, event stream); 6-stage reconciliation ticker; 4-sector path; dark scheduler lab preview; `/learn` 4-sector flight log with clearance gates; `/concepts` dossier board; `/concepts/[id]` 3-column mission dossier with 12 live widgets; `/labs` + `/lab` Scheduler Flight Deck (real filter/score/preemption engine, 4 scenarios, add node); `/playground` kubectl Field Terminal; `/problems` + `/[id]` incident desk; `/flashcards` flight cards; `/cheatsheet` kubectl runbook | Not Docker's daylight engineering-paper manual, not Supply Chain's editorial evidence ledger, not the legacy “K8s Scheduler” Tailwind app, not a generic dark SaaS dashboard, not a purple analytics cockpit, not a Kubernetes-in-Docker duplicate |
| `/devops/cloudcosmos` | **Cloud Control Plane / Lumen glass command deck** (identity preserved & deepened) | Shared Lumen glass tokens: deep-space obsidian `#06070f` / soft sky light `#f5f6fa`, indigo/lavender primary `#4f46e5` light · `#c4b5fd` dark, blueprint dot grid, glass panel surfaces, teal/amber/crimson status roles only | Bricolage Grotesque display + Plus Jakarta Sans body + JetBrains Mono labels | Sticky CloudCosmos control-plane header under the site wayfinder; home hero “Visualize the Invisible Cloud Scale.” with interactive topology preview (Steady state / Flash sale / AZ outage) and 6-chapter curriculum strip; `/learn` guided path with local review log and checkpoint gates; `/concepts` searchable library with category/difficulty filters and progress; 29 `/concepts/[id]` dossiers with mental model, 4-step mechanism, AWS CLI snippet + copy, failure modes, key terms, Quick check, interview angle, sticky interactive simulation, progress, and related modules; `/lab` 3-column glass Cloud Lab (4 scenarios, traffic, Auto Scaling target CPU, Cache, Read Replica, AZ failover, deploy/fault/terminate, telemetry trend + DB load + cost, logs) plus 4 guided missions saved locally | Not K8sCosmos's navy/radar-mint flight-deck console, not Docker's engineering-paper manual, not Supply Chain's oxblood evidence ledger, not a generic purple SaaS template — the glass control-plane room and live topology are reserved for cloud architecture |

**Do not reuse:** engineering-paper + signal-orange + blueprint-cobalt “dry dock” palette, manual-tab masthead with ruler stripe, chamfered exploded-container cutaway, or drawing-register specimen plates on any other topic.

**Do not reuse:** flight-deck navy + radar-mint + beacon-amber palette, Chakra Petch telemetry typography, live cluster console topology, or the Scheduler Flight Deck on any other topic.

**Do not reuse:** CloudCosmos's Lumen glass command-deck shell, indigo-on-obsidian palette, hero scenario topology preview, or Cloud Lab telemetry strip on Docker, K8s, or Supply Chain.

---

## AI — implemented identity (2026-12-22)

| Topic | Theme name | Implemented palette / material | Typography | Signature UI/UX and current surfaces | Must not look like |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/ai/ml-ai-engineering` | **Gradient Desk / training-run observatory** | Carbon ink `#0b0e11` / cool mineral paper `#eef1ed`, persimmon signal `#b43c0d` light / `#ff6a3d` dark, arctic teal `#0b7479` light / `#5ad8d2` dark, blue + green/amber/crimson status roles; hairline-ruled flat surfaces, sharp 4–6px corners, plain SVG graph-paper plots, no shadows or color gradients | Bricolage Grotesque display + IBM Plex Sans body + JetBrains Mono data | Text-only underline nav (no numbered pills/signal bar); editorial hero “From first gradient to production AI.” with live linear-regression gradient-descent plot (true/fitted lines, residual ticks, **separate loss-trace sparkline**, LR presets incl. divergence); 5-chapter ledger rows + rule-topped “how to use” guide; 4 instrument-bench cards each with a custom SVG preview (decision surface, ROC/PR, RAG ranking, GPU VRAM/cost); inverted 3-column case-file band; rule-topped practice links; persimmon terminal CTA band; `/learn` guided path with local progress + checkpoints; `/concepts` 2-column editorial index with plain-text metadata; `/concepts/[id]` open-article dossier with sticky instrument; `/labs` + 4 real local labs; `/problems` + 12 incident files; `/flashcards` 18 cards; `/cheatsheet` 18 recipes | Not K8sCosmos's navy/radar-mint flight deck, not Docker's engineering-paper manual, not Supply Chain's oxblood evidence ledger, not CloudCosmos's Lumen indigo glass command deck, not aicosmos's dark neural terminal, not a generic purple-gradient AI landing page, not a card-grid dashboard or mono-uppercase-label template |

**Do not reuse:** the carbon + persimmon + teal Gradient Desk palette, Bricolage Grotesque + JetBrains Mono pairing, coordinate-grid instrument panels, live gradient-descent hero, custom lab preview SVGs, 2-layer canvas training run, or serving/cost planner on any other topic.

---

## Per-topic upgrade ledger (2026-12-18)

| Topic | Added in baseline upgrade | Existing surface kept / fixed |
| :--- | :--- | :--- |
| `tsviz` | `/learn` blueprint path with review log + 3 phase gates; blueprinted theme tokens/fonts; wired unused `Learn.tsx`; nav contrast | 21 concepts, 50 problems + detail, playground, home |
| `browseruniverse` | `/learn` 4-orbit flight plan; `/problems` 12 forensics traces; topic “Mark explored” sync; mobile nav menu; removed fake read-only search; light muted contrast; focusable code cards | 14 visualizers, tour, sandbox, about, home |
| `reactcosmos` | `/problems` Render Clinic; scoped constellation CSS + accessible cyan text roles; nav/footer links (removed dead footer pseudo-links) | 35 topic pages/visualizers, Learn pathway, playground, about |
| `nextjscosmos` | Rebuilt home (removed fake social proof, added route cockpit); `/problems` Incident Console; Edge Cockpit tokens/fonts; playground label/contrast a11y; nav/footer | 35 concepts mastery path, error debugger, playground |
| `nodecosmos` | `/learn` 4-stage path; 15 `/problems/[id]` standalone pages; Reactor Room tokens/fonts; problem permalink; nav/footer | 12 authored lessons, 280-concept roadmap, 4 labs, playground, problems, cheatsheet, flashcards |
| `apiviz` | Expanded home; `/problems` Review Board; **wired 7 orphaned navigation routes** (`/concepts`, `/concepts/[id]`, 4 labs, `/flashcards`, `/cheatsheet`); sidebar groups; scoped CRT dark tokens + labels; kept the terminal shell intentionally dark instead of a non-functional toggle | 15-lesson learning path + detail, playground, about |
| `sqlcosmos` | Expanded home; `/learn` 5-chapter ledger; 100 `/problems/[id]` standalone pages; archive tokens/fonts; problem permalink; nav | 50 concepts, 4 labs, playground, problems, flashcards, cheatsheet |
| `mongocosmos` | `/learn` Document Atlas; 50 `/problems/[id]` standalone pages; atlas tokens/fonts; home path CTA; problem permalink; nav | 50 concepts, 4 labs, playground, problems, flashcards, cheatsheet |
| `redisviz` | `/learn` Signal Engine path; 18 `/problems/[id]` standalone pages; signal tokens/fonts; home path CTA; problem permalink; nav/footer | 15 concepts, 3 labs, playground, problems, flashcards, cheatsheet |
| `vuecosmos` | `/problems` Reactive Atelier Clinics; responsive clinic CSS; nav/footer/home links | 52-topic map, topic pages, playground, about |
| `sveltecosmos` | `/problems` Rune Forge Trials; forge clinic CSS; nav/footer/home links | 11 learn topics, runes sandbox, compiler lab, about |
| `tailwindcosmos` | `/problems` Utility Shelf puzzles; shelf CSS; nav/footer/home links | 9 learn topics, playground, token matrix, about |
| `golangviz` | `/problems` Harbor Drills; scoped Harbor theme CSS; nav/home links | 70 concepts, `/path`, labs, playground, cheatsheet, flashcards, pitfalls |
| `rustviz` | `/learn` 4-stage schematic path; **fixed 5 broken Lab concept links**; amber/emerald light contrast; nav/home links | 100 concepts, 6 labs, 100 problems + detail, 100 interview + detail, pitfalls, flashcards, cheatsheet |
| `fastapicosmos` | `/problems` ASGI Transit drills; `/cheatsheet` copy-ready recipes; Bricolage/petrol transit tokens; dark muted contrast; nav/footer/home links | 10 topics, DI graph, async lab, about |

---

## Change protocol

1. **Register first:** before a redesign, confirm the topic row here; if proposing a new theme, add it and check against all locked + implemented rows.
2. **Uniqueness gate:** no reused palette family + layout archetype + signature motif combination; no copying a guided identity; no generic dashboard look.
3. **Implement individually:** rebuild or extend one topic at a time with its registered theme; do not bulk-restyle another engine.
4. **Verify:** light/dark axe, single `<main>`/`<h1>`, 390px overflow, keyboard path, progress/notes sync smoke, unit + Playwright, visual check.
5. **Record:** update the row and add an audit note under `docs/audits/`.

## Related docs

- `docs/audits/2026-12-18-guided-engine-identities.md` — shipped identities for the 4 guided engines.
- `docs/audits/2026-12-18-fullstack-legacy-15-upgrade.md` — audit, fixes, verification for all 15 legacy Full Stack topics.
- `docs/audits/2026-12-18-live-topic-scorecard.md` — baseline scores and thin-landing list.
- `docs/audits/2026-12-17-topic-catalog-audit.md` — pending catalog cuts/merges before future rebuilds.
