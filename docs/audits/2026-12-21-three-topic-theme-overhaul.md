# Three-Topic Visual Overhaul — K8sCosmos, DockerCosmos, Supply Chain Security

Date: 2026-12-21
Scope: `/devops/k8scosmos` (rebuilt), `/devops/dockercosmos` (visual/UX redesign), `/security/supplychain` (visual/UX redesign)
Design skills applied: `frontend-design`, `premium-frontend-design`, `frontend-design-ultimate`, `frontend-skill`, `ui-ux-pro-max`, `responsive-design`

## Why this pass was needed

The previous DockerCosmos and Supply Chain rebuilds shared the same visual grammar — pill navbar, dark hero card with a right-hand trace panel, four stat cards, rounded card grids, two-column dossier sidebars — so they read as recolored variants of one template and felt soulless. K8sCosmos was still the legacy “K8s Scheduler” Tailwind app with duplicate URLs, no mobile nav, passive icon animations, and contrast/a11y failures.

Research inputs used to shape the new experiences:

- Stripe docs’ side-by-side contextual tutorial format (concept beside live artifact/action).
- `kubernetes3d`, `kubelearn`, Kubernetes Scheduler Lab and Kubernetes, explained — live cluster state, packet/event movement, filter/score transparency.
- Prism and algorithms.live — learn by predicting, scrubbing, and proving rather than watching looped decoration.
- Brilliant / Khan Academy style editorial clarity for long-form learning surfaces.
- DevPortal Awards examples for progressive disclosure and coherent learning paths.

## Design rule now enforced

The three topics use **three different layout archetypes, palettes, type stacks, and signature interactions** — not a shared component template. Each row is recorded in `docs/TOPIC_THEME_REGISTRY.md`:

| Topic | Theme | Type | Archetype | Signature interaction |
| :--- | :--- | :--- | :--- | :--- |
| K8sCosmos | **Cluster Control Tower / live flight deck** | Chakra Petch + IBM Plex Sans + JetBrains Mono | Dark full-bleed control room with hairline grids, flight strips, slab telemetry | Live cluster console with Deploy / Pending / Preempt scenarios + Scheduler Flight Deck running a real filter/score/preemption engine |
| DockerCosmos | **Dry Dock / exploded container manual** | Bricolage Grotesque + Inter + JetBrains Mono | Daylight engineering paper manual with numbered manual tabs, chamfered plates, ruler rules; foundry dark mode | Five-slab exploded container cutaway (CLI → dockerd/containerd → runc → OverlayFS → kernel) and test-bay floor |
| Supply Chain | **Evidence Ledger / court-record broadsheet** | Fraunces + Inter + DM Mono | Editorial masthead, edition index, drop caps, double rules, marginalia case files, archival stock + oxblood/forest | Interactive custody ledger with artifact passport, five sealed handoffs, and post-signing tamper test |

## 1. K8sCosmos — full rebuild

**New identity:** `/devops/k8scosmos` is now **K8sCosmos · Cluster Control** with the **Cluster Control Tower / live flight deck** theme:

- Fonts: self-hosted Chakra Petch (500/600/700) + IBM Plex Sans (400/500/600) added to `public/fonts` and `src/fonts.css`; JetBrains Mono for data.
- Palette: flight-deck navy `#050c14`/`#07111b`, radar mint `#69f0d0` (text-safe `#075e53` light), beacon amber `#ffba3d` (text-safe `#8a4300` light), telemetry cobalt `#7ab5ff` (`#1757b8` light), alert crimson; icy light theme.

**New shared components and data**

- `components/ClusterHero.tsx`: interactive live cluster console with three scenarios (Deploy, Pending, Preempt), control-plane component row, node/pod topology, scheduler queue, event readout, step dots and keyboard-accessible controls.
- `components/Navbar.tsx` + `Footer.tsx`: sticky control-room chrome that sits below the site wayfinder (fixing the old hidden wayfinder), mobile drawer, theme toggle, canonical links.
- `components/Widgets.tsx`: 12 interactive concept models — cluster map, control-plane flow, pod lifecycle, scheduling pipeline, resource fit, requests vs limits, labels/selectors, affinity map, taint gate, priority/preemption, replica scaling, autoscaling loop.
- `data/topics.ts`: replaced 28 thin legacy entries with **28 detailed dossiers across four 7-dossier sectors** — definition, mental model, why it matters, 4-step mechanism, controls, artifact/commands, pitfall/fix, quick check, related links, tags.
- `data/problems.ts`: **12 incident scenarios** mapped across the curriculum with realistic `kubectl` evidence transcripts.
- `data/cheatsheet.ts`: **16 copy-ready kubectl recipes** across 4 runbook sections.
- `data/flashcards.ts`: **16 keyboard recall cards** across 4 categories.
- `lib/scheduler.ts`: rewritten pure scheduler engine supporting required node affinity, node selector, taints/tolerations, pod affinity & anti-affinity, GPU extended resources, LeastAllocated / MostAllocated / BalancedAllocation scoring, priorities, preemption with protected-pod exclusion, and structured per-node filter/score results. Four scenarios: standard cluster, dedicated GPU pool, anti-affinity cap, preemption pressure.

**New/updated surfaces**

- `/devops/k8scosmos` — dark control-room hero, live cluster console, 6-stage reconciliation ticker, four-sector path, Scheduler Flight Deck preview, incident samples, field toolkit.
- `/learn` — four-sector guided path with local flight log (`k8scosmos_learn_progress`) and sector clearance gates.
- `/concepts` — searchable/filterable dossier board with local review toggles.
- `/concepts/[id]` — mission dossier with sector rail, mechanism steps, live widget, manifest/commands, failure/control, quick check, related links, prev/next.
- `/labs` — lab hub with Scheduler Flight Deck, kubectl Field Terminal, and networking bridge hand-off.
- `/lab` — **Scheduler Flight Deck**: scenario picker, scoring strategy switch, preemption toggle, cluster floor with per-node CPU/memory/GPU meters and pod slots, decision inspector with per-node filter reasons and score bars, pending/running queue table, per-pod schedule action, add-node control, collapsed/expanded event stream, local scenario progress (`k8scosmos_lab_progress`).
- `/playground` — **kubectl Field Terminal**: 17 realistic command transcripts, guided preset rail, run/input form, output copy, what-to-notice panel, session history.
- `/problems` + `/problems/[id]` — 12-file incident desk with evidence transcripts, local shared progress (`k8scosmos_practice_progress`).
- `/flashcards` — 16-card flight deck with Enter/Space flip, category filters, shuffle, local known marks.
- `/cheatsheet` — searchable kubectl runbook with copy buttons.

**Routing and SEO fixes**

- Collapsed legacy duplicate concept URLs to one canonical URL: `/k8scosmos/<id>`, `/devops/k8scosmos/<id>`, `/k8scosmos/learn/<id>`, `/devops/k8scosmos/learn/<id>`, `/k8scosmos/topic/<id>`, `/devops/k8scosmos/topic/<id>` all `308` to `/devops/k8scosmos/concepts/<id>`.
- Unknown dossiers/problems now return real `404` (`notFound()`) instead of `200 Concept not found`.
- Sitemap/route manifest reduced from 117 K8s URLs to **49 canonical routes** (home, learn, concepts, 28 dossiers, labs, lab, playground, problems, 12 problems, flashcards, cheatsheet); sitemap total 5,059 URLs.
- Removed dead legacy engine files (`EngineMount`, old `App.tsx`, `Sidebar`, `store`, old visualizer stack, old concepts data).
- Search index now includes all 28 K8s dossiers, 12 problems, and hub surfaces.

## 2. DockerCosmos — Dry Dock redesign

Rebuilt visible experience around an industrial manual:

- Updated `.dockercosmos-root` tokens and shared widget theme to engineering paper `#f1eee7` / foundry graphite `#0c0f12`, signal orange, blueprint cobalt, verification teal; typography Bricolage Grotesque + Inter + JetBrains Mono.
- New `components/DockerHero.tsx`: interactive five-slab exploded container cutaway (CLI → dockerd + containerd → runc → OverlayFS + volumes → Linux kernel) with chamfered slabs, zone ruler, readout panel, command, and facts.
- New `dd-*` pages/components:
  - manual-tab `Navbar` + ruler stripe and mobile drawer; graphic `Footer`.
  - `Home`: dark/light technical-paper hero with cutaway, short 4-chapter manual contents, embedded dark CLI bench, breakdown-ticket list, appendix directory.
  - `Learn`: work-order manual with local progress ruler, 4 chapter sheets, plate rows, and QA sign-off gates.
  - `Concepts`: drawing register with search/chapter/difficulty filters and specimen plates.
  - `ConceptDetail`: teardown sheet with left chapter/related rail, bench model, fault/correction table, acceptance check.
  - `Labs`: test-bay floor rows + tool appendix.
  - `LabFrame`: test-bay briefing layout (objective, run sequence, sign-off) wrapping all existing labs.
  - `Problems` / `ProblemDetail`: breakdown ticket queue and report sheet.
  - `Flashcards`: cargo-tag recall cards with local known tracking (`dockercosmos_flashcard_progress`).
  - `CheatSheet`: pocket ops recipe wall with sidebar index and copy.
  - `K8sLab`: relabeled bridge bay.

## 3. Supply Chain Security — Evidence Ledger redesign

Rebuilt visible experience around an editorial court-record broadsheet:

- Updated `.supplychain-root` tokens and widget theme to archival stock `#f3ede2` / ink black-burgundy `#130b0e`, oxblood `#8f1d2c` (`#ff9aa2` dark), verified forest `#1d5b44` (`#8fe3bd` dark), bronze rule; typography Fraunces + Inter + DM Mono.
- New `components/EvidenceLedger.tsx`: interactive custody chain (Source → Dependencies → Build → Signature → Deploy), artifact passport, tamper-after-signing toggle flipping seal and digest verification state.
- New `ev-*` pages/components:
  - double-rule masthead with edition line and index; editorial `Footer`.
  - `Home`: front-page lead story + “In this edition” index, full interactive custody ledger, 4-column chapter broadsheet, dark Provenance Forge spread, incident file rows, closing CTA.
  - `Learn`: accountable ledger path with ruled chapter sheets, review stamps, cross-examination gates.
  - `Concepts`: archive index rows with large serif numerals, search and chapter tabs.
  - `ConceptDetail`: case file with drop cap, working-model callout, steps, interactive exhibit, evidence artifact, failure/control table, checklist, cross-check, sticky marginalia rail.
  - `Lab`: Provenance Forge rewritten as a workbench with numbered configuration fieldsets, radio identity cards, achieved-level slab, verdict timeline, denied-reason record, verification commands block.
  - `Problems` / `ProblemDetail`: incident file index and report sheet.
  - `CheatSheet`: grouped recipe index with copy-ready commands.

## Verification

- `npm run typecheck` — pass
- `npm run lint` — **0 errors**, 86 pre-existing warnings
- `npm test` — **87 files, 1,164 tests passed** (new K8s suite included)
- `npm run build` — pass; manifests: Dockercosmos **37** routes, Supply Chain **30**, K8sCosmos **49**; sitemap **5,059 URLs**
- Full Playwright suite — **390 passed (2.9m)** including:
  - `e2e/k8scosmos.spec.ts` (12 tests)
  - rewritten `e2e/dockercosmos.spec.ts` (11 tests)
  - rewritten `e2e/supplychain.spec.ts` (10 tests)
  - `e2e/accessibility.spec.ts` — 60 Dockercosmos / Supply Chain / K8sCosmos tests × dark/light all passed
- Manual screenshot review at 1440px dark/light and 390px mobile for all three homepages, catalogs, concept dossiers, labs, labs hub, terminal, problems, flashcards and recipes.
- Search-index tests pass with new K8sCosmos, DockerCosmos and Supply Chain concept/problem entries.

## Notes

- Changes are uncommitted; no push was requested.
- Existing non-topic files, catalog, auth, and billing setup were not changed.
