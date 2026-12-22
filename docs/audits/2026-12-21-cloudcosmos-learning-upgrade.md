# CloudCosmos Learning & Lab Depth Upgrade — visual identity preserved

Date: 2026-12-21
Scope: `/devops/cloudcosmos` (Home, `/learn`, `/concepts`, `/concepts/[id]`, `/lab`, widget stack, simulation engine, search index)
Requirement: keep CloudCosmos’s existing smooth glass/indigo visual theme; upgrade concept/topic learning pages and the Cloud Lab ~10x without switching to a new design system.

## Theme preserved

The live visual language was kept exactly: shared Lumen glass tokens, indigo/lavender primary (`#4f46e5` light · `#c4b5fd` dark), deep-space obsidian `#06070f` / soft sky light `#f5f6fa` surfaces, rounded glass panels, monogram labels, and the blueprint dot grid. Typography remains the site stack (Bricolage Grotesque display + Plus Jakarta Sans body + JetBrains Mono data labels). No new palette or font family was introduced.

- `src/components/visualizers/cloudcosmos/styles.css` is additive and scoped to `.cloudcosmos-root`: blueprint dot grid, accessible semantic status colors (`cc-status-ok/warn/danger`), log row tints, code block, sticky helpers (offset for the site wayfinder), and reduced-motion-safe card lift.
- The existing CloudCosmos `Layout` component (previously dead because `EngineMount` skipped it) is now mounted so the lab and lessons share the original glass header/footer with Dashboard / Learning Path / Architecture Library / Cloud Lab, theme toggle, and mobile drawer. Links now use canonical `/devops/cloudcosmos/...` URLs via `RouteProvider`.
- Single `<main>` and single `<h1>` fixed (the old layout produced nested landmarks/hidden header).

## Content 10x

`data/concepts.ts` retains all 29 original concept ids and expands each dossier from a short paragraph into a complete learning unit:

- Chapter assignment across 6 chapters with objectives and checkpoint questions (`CONCEPT_CHAPTERS`), difficulty, read time, tags, AWS anchor service.
- Mental model paragraph + why it matters.
- 4-step “How it works” mechanism.
- Copy-ready AWS CLI / JSON / TypeScript snippet with label and language.
- Two misconceptions, two trade-offs, two failure modes with symptom → root cause → fix.
- Key terms, 4-option rapid quiz with explanation, interview question/answer, related modules, and a lab hint.

## Surfaces upgraded

- **Home (`/devops/cloudcosmos`)** — kept the hero “Visualize the Invisible Cloud Scale.” and glass mockup; added an interactive live-topology preview (`CloudHeroScene`: Steady state / Flash sale / AZ outage with latency, error rate, zone status, event readout), curriculum strip, featured concept cards, original architecture comparison, and closing CTA. Removed fragile opacity-hidden scroll sections that left blank bands.
- **Guided path (`/learn`)** — new page: 6 chapters, local review log, progress bar, continue-next CTA, per-concept review toggles, chapter checkpoint gates with wrong/right feedback. Persists to `cloudcosmos_progress` (local-first).
- **Library (`/concepts`)** — search across titles, definitions, tags, and AWS services; category and difficulty filters; reviewed progress card; 29 glass cards with difficulty/tags/review state; empty state with clear filters.
- **Dossier (`/concepts/[id]`)** — deep layout with mental model, steps, AWS snippet copy button, misconceptions/trade-offs, failure mode cards, key terms, quick-check quiz, interview angle disclosure, sticky interactive simulation card, review/progress card, lab hint, related modules, prev/next and lab CTA. Review and quiz state share `cloudcosmos_progress`.
- **Cloud Lab (`/lab`)** — kept the 3-column glass dashboard (simulation panel / rounded canvas / telemetry + logs). Added:
  - 4 scenario presets: Steady State, Flash Sale, AZ Outage, Cost Tune.
  - Traffic load slider + 10/40/75 presets; Auto Scaling switch + target CPU slider; Cache (Redis) and Read Replica toggles; per-AZ online/failure toggles; deploy/fault/terminate instance controls.
  - Center canvas keeps the Edge Balancer, animated traffic, and instance cards; adds data-tier strip (DB load, cache/replica state), scenario and healthy-fleet pills.
  - Telemetry adds Error Rate, CPU sparkline trend, DB load, estimated $/hr cost, and accessible log rows with clear button.
  - 4 guided missions evaluated live from simulation state and persisted to `cloudcosmos_lab_missions`.
- **Simulation engine** — new pure `lib/cloudSimulation.ts` models 20 req/s per instance, 3s boot, ELB-style unhealthy replacement, cooldown-bounded scale-out/scale-in, cache/replica latency and DB-load effects, cost, fake-AZ failure/recovery, and deterministic `stepSimulation` for unit testing. Zustand store (`useSimulationStore.ts`) wraps it with scenario/reset/log actions.
- **Interactive widgets** — all 29 concepts map to a visual model; added 6 new widgets (Autoscaling, Read Replicas/Sharding, Event-Driven fan-out, Health Checks removal from rotation, Async Processing job pipeline, Monolith vs Microservices) and rebuilt Availability (HA / Multi-AZ / fault tolerance / multi-region / DR strategy selector), Caching (4-layer request paths), Networking (gateway direction), Regions/AZs, Horizontal/Vertical scaling, Session, Stateless/Stateful, Queue, and Performance/Cost visuals in the same glass/indigo style.
- **Search + accessibility** — `/api/search-index` now includes CloudCosmos hubs and all 29 concepts; labels, roles, focus states, keyboard controls, contrast-safe status tokens, reduced-motion CSS, mobile drawer label/expanded state, and 390px overflow fixes throughout.

## Verification

- `npm run typecheck` — pass
- `npm run lint` — **0 errors**, 86 pre-existing warnings
- `npm test` — **88 files, 1,177 tests passed** (new 13-test CloudCosmos suite covering curriculum integrity, links, simulation engine, mission evaluation, progress normalization)
- `npm run build` — pass; sitemap **5,059 URLs**; route manifest `engine-cloudcosmos.json` remains **121** routes (no route removals/additions; `/learn` now renders the guided path and `/learn/:id` still opens the dossier)
- `npm run test:e2e:ci` — **423 passed (3.8m)** including:
  - `e2e/cloudcosmos.spec.ts` — 7 tests: 390px canonical/alias route loop with one main/h1 and overflow checks; hero scenario preview; `/learn` review + gate; library search/filter; dossier widget/copy/quiz/review persistence; lab deploy/fault/scenarios/AZ outage/missions; mobile menu/theme toggle.
  - `e2e/accessibility.spec.ts -g cloudcosmos` — **26 passed** (13 representative routes × dark/light axe).
- Additional local scan across all 29 concept pages + home/learn/concepts/lab in dark/light and 390px viewport: zero serious/critical axe violations, zero horizontal overflow.
- Visual review screenshots: home dark/light/mobile, learn dark/light/mobile, concepts dark, dossier dark/light/mobile, lab dark/light/mobile.

## Notes

- Changes are uncommitted; no commit/push was requested.
- No routing redirects were added or changed; existing `/cloudcosmos/...` → `/devops/cloudcosmos/...` canonicalization continues to work (verified by the alias/redirect tests).
