# DockerCosmos — Topic Rebuild Audit

Date: 2026-12-21
Topic: `/devops/dockercosmos` (cross-listed at `/fullstack/dockercosmos`)
Engine: `src/components/visualizers/dockercosmos`
Theme: **Container Yard / stencil stack**

## Audit findings that drove the rebuild

1. **Scope collision with K8sCosmos.** The catalog entry was “Docker & Kubernetes Visualizer (Containers, Pods)” and four of the 11 concepts were Kubernetes control-plane, Pod, Service, and Ingress material already owned by `/devops/k8scosmos`.
2. **Theme missing from the registry.** The topic used a generic dark/sky shell that was not tracked in `docs/TOPIC_THEME_REGISTRY.md`.
3. **No mobile navigation.** The old header dropped its navigation links below desktop widths.
4. **Homepage dumped raw visualizers.** There was no explanation of how `docker run` moves from CLI to kernel and no clear start/practice route.
5. **No guided path or practice surface.** There was no review log, phase gate, phase-split curriculum, incident practice, or shared progress model.
6. **Thin concept and lab wrappers.** Concepts were mostly prose with one generic check; labs had no objective, steps, or completion tracking.
7. **Accessibility and coverage gaps.** Flashcards used a clickable `div`, several controls lacked labels, and Dockercosmos had zero dedicated E2E coverage.
8. **Light-theme contrast leaks.** A full axe sweep over every route found nested OverlayFS/Ingress panels using the dark terminal accent on a light tint, plus an unfocusable scrollable terminal output in the CLI sandbox.

## What changed

1. **Short identity and scope split**
   - Catalog name changed to **Docker & Containers (Namespaces, Images, Networking)**.
   - Metadata tags/related links updated in `src/data/topic-meta.ts` (`estimatedMinutes: 60`).
   - Four Kubernetes concepts removed from Dockercosmos and replaced by Docker/Linux container dossiers.
   - `308` redirects in `next.config.ts` keep old concept links working from `/dockercosmos/...`, `/devops/dockercosmos/...`, and `/fullstack/dockercosmos/...`:
     - `k8s-control-plane-architecture` → `/devops/k8scosmos/concepts/control-plane`
     - `k8s-pod-lifecycle-probes` → `/devops/k8scosmos/concepts/pod`
     - `k8s-services-kube-proxy-iptables` → `/devops/dockercosmos/k8s-lab`
     - `k8s-ingress-controllers` → `/devops/dockercosmos/k8s-lab`

2. **Unique theme registered**
   - Added **Container Yard / stencil stack** to `docs/TOPIC_THEME_REGISTRY.md`.
   - Palette: cool concrete `#edf2f2` / engine-slate `#0b1318`, Docker cobalt `#15528f` (dark `#7db7ff`), industrial lime `#4f6200` (dark `#bfd45a`), verification teal `#0b6b63` (dark `#7fe0d2`), alert crimson.
   - Typography: Bricolage Grotesque display + Plus Jakarta Sans body + JetBrains Mono.
   - Signature motifs: stencilled layer rails, crate-tag badges, port-tag labels, stamped review status.
   - All tokens and `.dc-*` classes are scoped under `.dockercosmos-root` and use solid accents only (no gradients).

3. **Shell and routing**
   - Added scoped `Navbar` (desktop + mobile drawer + theme toggle) and `Footer`.
   - Route branch serves every surface inside the single site shell with exactly one `<main>` and one `<h1>`.
   - Added `/learn`, `/concepts`, `/concepts/[id]`, `/labs`, `/build-cache-lab`, `/problems`, and `/problems/[id]` alongside preserved `/namespaces-lab`, `/overlayfs-lab`, `/cgroups-lab`, `/playground`, `/flashcards`, `/cheatsheet`, and `/k8s-lab`.
   - Route manifest regenerated: **37** `/dockercosmos/...` routes; sitemap regenerated with **5,127 URLs**.

4. **Curriculum and pure logic**
   - `data/topics.ts`: **12 dossiers across 4 phases** — Engine & Isolation, Layers & Storage, Networks & Hardening, Run & Operate.
   - `data/problems.ts`: **12 incident scenarios**, one mapped to every dossier.
   - `lib/containerModel.ts`: pure hardening score, user-defined-network DNS resolution, signal/exit-code outcomes, and Compose readiness model.
   - `data/cheatsheet.ts`: **13** Docker operations recipes across 4 sections.
   - `data/flashcards.ts`: **12** container interview cards across 4 categories.

5. **Homepage**
   - Interactive five-stage `docker run` runtime trace (CLI → dockerd → containerd → runc → kernel) with command and role evidence.
   - Stats row, four-phase engine map, and surface cards for learn, concepts, labs, problems, recipes, and the Kubernetes bridge.

6. **Learn path and concept dossiers**
   - `/learn`: four phases, local review log (`dockercosmos_learn_progress`), progress bar, reset, and four phase-gate questions that unlock when correct.
   - `/concepts`: search and phase-filter catalog with local reviewed state.
   - `/concepts/[id]`: mental model, definition, checks, numbered mechanism steps, interactive widget, copyable artifact, failure/fix pair, quick check with retry, related dossiers, and previous/next navigation.
   - Widgets: four reused engine visualizers (namespaces, cgroups v2/OOM, OverlayFS CoW, multi-stage cache) plus eight new interactive models (runtime stack, volume mounts, bridge/NAT hops, container DNS, hardening posture, signal outcome, Compose readiness, debugging flow).

7. **Labs, CLI sandbox, and Kubernetes bridge**
   - `/labs`: hub with per-lab local completion tracking (`dockercosmos_lab_progress`).
   - `LabFrame` gives each lab an objective, try-this sequence, completion control, and related dossier link.
   - Added `/build-cache-lab` for BuildKit multi-stage cache behavior.
   - `/playground` (`DockerCliPlayground`) rewritten as a Docker-only simulated daemon console (`ps`, `inspect`, `logs`, `stats`, `network`, `images`, `volume`, `system df`) with presets; scrollable output is now keyboard-focusable and labelled.
   - `/k8s-lab` preserves the Pod lifecycle, Service routing, Ingress, and CNI visualizers as a clearly labeled bridge into K8sCosmos instead of a hidden second Kubernetes curriculum.

8. **Practice, recall, and recipes**
   - `/problems` is an incident docket with search, phase filters, evidence blocks, answer checking, explanation/fix reveal, next-unsolved navigation, and shared local progress (`dockercosmos_practice_progress`).
   - `/problems/[id]` serves standalone cases that read/write the same progress key.
   - `/flashcards` is a keyboard-operable card button (`Enter`/`Space` flips, `aria-pressed` state, category filters, previous/next/controls).
   - `/cheatsheet` has searchable sections and copy-to-clipboard recipe buttons.

9. **Accessibility and theming fixes**
   - Added `--dc-code-panel`, `--dc-code-panel-line`, `--dc-code-lime`, and `--dc-primary-solid` tokens for terminal-style nested panels and resolved an undefined variable reference.
   - Fixed light-theme contrast in OverlayFS layer cards and Ingress routing steps; removed leftover purple/blue K8s chip styling in bridge visualizers.
   - Every key page was swept in dark and light themes with axe-core across all 37 dockercosmos routes at 390px.

10. **Tests, manifests, and verification**
    - Added `data/dockercosmos.test.ts` (9 tests) covering curriculum integrity, mapping, recipes, cards, and container-model helpers.
    - Added `e2e/dockercosmos.spec.ts` (11 tests) covering all 37 canonical routes, 390px overflow, old K8s redirects from all three prefixes, runtime trace, learn gates, widgets, labs, CLI sandbox, incident progress, flashcards, recipes, mobile nav, and dark/light axe across every concept and lab.
    - Added 10 Dockercosmos entries to `e2e/accessibility.spec.ts`.
    - Regenerated `.cscosmos-route-manifest` and `public/sitemap.xml`.

## Verification

- `npm run typecheck` — pass
- `npm run lint` — **0 errors**, 86 pre-existing warnings (no new warnings in Dockercosmos files)
- `npm test` — **86 files, 1,151 tests passed** (Dockercosmos suite: 9 passed)
- `npm run build` — pass; `.cscosmos-route-manifest/engine-dockercosmos.json` has 37 routes; sitemap has **5,127 URLs**
- `npx playwright test e2e/dockercosmos.spec.ts` — **11 passed** (all 37 routes return 200 at 390px with one `<h1>`/`<main>` and no horizontal overflow; all 25 key surfaces × dark/light axe clean)
- `npx playwright test e2e/accessibility.spec.ts -g dockercosmos` — **20 passed** (10 routes × dark/light)
- Full `npm run test:e2e` — **354 tests: 353 passed**, with one unrelated pre-existing `jsviz` knowledge-check timing failure that passed immediately in isolation (`1 passed` in 1.3s). The earlier baseline was 323 tests; +31 are the new Dockercosmos coverage.
- Visual inspection of dark/light desktop and 390px screenshots: home, learn, concepts, hardening dossier, labs, overlayfs-lab, k8s-lab, problems, flashcards, cheatsheet. No gradients; the Container Yard palette reads distinctly from Node, Rust, Supply Chain, and K8sCosmos.

## Notes / not changed

- Changes are uncommitted; production deployment was not run in this audit.
- Contest Radar was not touched.
- Kubernetes remains available through `/devops/k8scosmos` and the intentionally scoped `/dockercosmos/k8s-lab` bridge.
