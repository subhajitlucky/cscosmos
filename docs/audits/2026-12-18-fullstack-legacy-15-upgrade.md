# Legacy Full Stack — 15-Topic Upgrade Audit

Date: 2026-12-18  
Scope: the 15 legacy Full Stack live topics (`tsviz`, `browseruniverse`, `reactcosmos`, `nextjscosmos`, `nodecosmos`, `apiviz`, `sqlcosmos`, `mongocosmos`, `redisviz`, `vuecosmos`, `sveltecosmos`, `tailwindcosmos`, `golangviz`, `rustviz`, `fastapicosmos`)  
Related: `docs/TOPIC_THEME_REGISTRY.md`, `docs/audits/2026-12-18-guided-engine-identities.md`

## Method

- Read each engine’s route (`src/app/<slug>/[[...slug]]/page.tsx` or `EngineMount.tsx`), page components, data files, navigation, and CSS tokens.
- Cross-checked every hard-coded internal engine link against the generated `.cscosmos-route-manifest/engine-<slug>.json` manifests.
- Checked feature coverage across landing, learning path, topic/lesson, lab/playground, practice/problems, and reference tools.
- Verified every new/changed surface on a production build:
  - Playwright + axe-core (WCAG 2.0/2.1 A/AA) in dark and light at 1366×900.
  - 390×844 mobile overflow + heading/landmark structure.
  - Interaction smoke tests for every new practice page and standalone problem page.
- Kept every topic’s visual identity distinct and documented; no bulk restyle of unrelated engines.

## Audit findings and fixes

### 1. Shipping bugs uncovered by the audit

| Finding | Topic | Fix |
| :--- | :--- | :--- |
| The sidebar/nav linked to 7 routes that returned 404: `/concepts`, `/protocols-lab`, `/graphql-lab`, `/dataloader-lab`, `/idempotency-lab`, `/flashcards`, `/cheatsheet` | `apiviz` | Wired all existing orphan pages into `src/app/apiviz/[[...slug]]/page.tsx` (imports, static params, segment validation) and grouped them in the sidebar. Manifest grew from 19 → 47 routes. |
| 5 homepage feature cards linked to old concept slugs that did not exist (`016-the-stack-and-heap`, `019-aliasing-xor-mutability`, `079-box-unique-heap-allocation`, `089-fearless-concurrency-threads`, etc.) | `rustviz` | Updated `Lab.tsx` links to live slugs (`stack-vs-heap-memory`, `aliasing-xor-mutability`, `what-are-smart-pointers`/`box-heap-allocation`, `os-threads-and-thread-spawn`) and corrected lesson labels. |
| An unused placeholder `Learn.tsx` existed while `/learn` was not routed | `tsviz` | Replaced with a real 3-phase Blueprint curriculum page and wired `/learn` navigation/metadata/static params. |
| Mobile navigation was hidden with no alternative; a fake read-only search input was decorative | `browseruniverse` | Added an accessible mobile menu, removed the non-functional search input; added focusable code regions and improved light muted contrast. |
| Apiviz terminal shell ignored the site theme while orphan pages used light semantic cards (`bg-card`) inside the dark CRT shell | `apiviz` | Scoped `.apiviz-root` dark semantic tokens (consistent terminal surface in both site themes) + accessible overrides for legacy pink/slate/rose text roles. |
| Missing labels/names on controls | `nextjscosmos` playground, `apiviz` labs/playground | Added range input labels, reset button names, and labels for idempotency/method/endpoint inputs. |
| Low-contrast playground / lab chips | `nextjscosmos`, `rustviz`, new practice surfaces | Re-tuned opacity/zinc log text, amber/emerald lab chips, and new theme chip tokens in both themes. |
| Dead pseudo-links in footer labeled like documentation (“React Fiber”, “Concurrent Mode”, “Work-loop” with no href) | `reactcosmos` | Replaced with real practice/topic links. |
| Fake social proof (“Trusted by 2,000+ developers”, placeholder avatars) and generic gradient marketing fluff | `nextjscosmos` home | Replaced with an interactive route-rendering cockpit, concrete mental model, real surface inventory, and honest copy. |

### 2. Thin landing pages expanded (no filler)

| Topic | Before | What was added |
| :--- | ---: | :--- |
| `apiviz` | 62 words | New home with protocol switchboard (REST / GraphQL / gRPC / tRPC details), lab cards, library/tool cards, contract review CTA, real stats. |
| `nextjscosmos` | 108 words | Interactive route cockpit (ISR, dynamic SSR, PPR/Suspense), four surface decks, “one route, four decisions” model, incident console CTA. |
| `sqlcosmos` | 108 words | Five ledger chapters overview, four lab cards, engine metrics, curated problem flow CTA. |

### 3. Missing practice surfaces added (9 topics)

Each practice page has 12 curated, subject-native cases with explanations and local progress, using its own engine theme rather than a shared template.

| Topic | Practice surface | Interaction framing |
| :--- | :--- | :--- |
| `browseruniverse` | `/problems` Pipeline Forensics | Symptom + evidence trace → diagnose mechanism → verify in DevTools |
| `reactcosmos` | `/problems` Render Clinic | Symptom + snippet → choose root cause → explanation + treatment plan |
| `nextjscosmos` | `/problems` Edge Incident Console | Severity/category queue + telemetry → apply fix → playbook + verification |
| `apiviz` | `/problems` Contract Review Board | Request under review → ruling → guardrail |
| `vuecosmos` | `/problems` Reactive Atelier Clinics | Observation + probe → diagnosis → patch |
| `sveltecosmos` | `/problems` Rune Forge Trials | Forge input → strike rune → explanation + forged fix |
| `tailwindcosmos` | `/problems` Utility Shelf Puzzles | Target CSS spec + ruler → utility class candidate → compiled CSS |
| `golangviz` | `/problems` Harbor Drills | Runtime trace → dispatch repair → explanation + repair playbook |
| `fastapicosmos` | `/problems` ASGI Transit Drills | Incident trace → dispatch fix → reroute snippet + transit line status |

Data validated by `src/components/visualizers/shared/legacy-upgrade-data.test.ts` (12 unique items, valid answer index, non-empty options/explanations for each suite).

### 4. Learning paths normalized / added where missing

- **New guided paths:** `tsviz` `/learn`, `browseruniverse` `/learn`, `nodecosmos` `/learn`, `sqlcosmos` `/learn`, `mongocosmos` `/learn`, `redisviz` `/learn`, `rustviz` `/learn`.
- **Existing subject-native paths kept and linked:** `reactcosmos` `/learn`, `apiviz` `/learn`, `vuecosmos` `/learn`, `sveltecosmos` `/learn`, `tailwindcosmos` `/learn`, `fastapicosmos` `/learn`, `nextjscosmos` 5-phase `/concepts` mastery path, `golangviz` `/path`.
- Progress is persisted locally under a topic-specific storage key; topic/lesson exploration toggles sync across the path and detail pages where applicable (`browseruniverse`).
- `fastapicosmos` also gained `/cheatsheet` with searchable, copy-ready recipes (async vs sync, yield dependencies, strict Pydantic, SSE/WebSocket cleanup, workers, domain errors, dependency overrides, async tests).

### 5. Standalone problem pages added (4 topics)

Previously single-page banks only; now each problem has a permalink and shares progress with the existing practice UI.

| Topic | Detail routes | Shared storage key | Added controls |
| :--- | ---: | :--- | :--- |
| `nodecosmos` | 15 (`/problems/1`…`/problems/15`) | `nodecosmos_solved_problems` | Single-problem quiz, explanation, prev/next, clear/retry |
| `sqlcosmos` | 100 (`/problems/ch-1`…) | `sqlcosmos_solved_problems` | Query editor, hint/solution reveal, live evaluator + result table, schema scope, prev/next |
| `mongocosmos` | 50 (`/problems/mp-1`…) | `mongocosmos_solved_problems` | MQL editor, hint/solution, live evaluator + returned JSON, collection samples, prev/next |
| `redisviz` | 18 (`/problems/rp-1`…) | `redisviz_solved_problems` | Command console with preloaded setup, live store validation, hint/reference commands, prev/next |

### 6. Theme tokens and typography implemented (all 15)

Scoped tokens prevent leakage into the shared Lumen shell; full table is in `docs/TOPIC_THEME_REGISTRY.md`. Highlights:

- `tsviz`: cream paper/navy/cobalt drafting tokens, Bricolage Grotesque + Fira Code, blueprint grid + phase gates.
- `browseruniverse`: planetarium grid, light muted contrast fix, mobile menu, flight log beacons.
- `reactcosmos`: first scoped `reactcosmos/styles.css` with accessible cyan text roles (light `#0369a1`, dark `#22d3ee`) and orbit field.
- `nextjscosmos`: HSL-triple scoped tokens (fixes Tailwind semantic utilities in light/dark), carbon + emerald, Space Grotesk + JetBrains Mono, cockpit HUD classes.
- `nodecosmos`: Reactor Room charcoal/jade/amber tokens + CSS, dial/chip classes, Plus Jakarta Sans/JetBrains Mono.
- `apiviz`: scoped CRT dark tokens + accessible legacy overrides, Bricolage Grotesque headings, sidebar grouping.
- `sqlcosmos`: archival parchment/espresso/vermilion/brass tokens, Fraunces + DM Mono, ruled ledger surface.
- `mongocosmos`: atlas ivory/forest/leaf tokens, Fraunces + Fira Code, grid-paper surface.
- `redisviz`: cream/charcoal/Redis red/amber signal tokens, Space Grotesk + JetBrains Mono, signal lanes.
- `vuecosmos`: kept existing atelier palette; added clinic layout tokens/rules within existing CSS variables.
- `sveltecosmos`: kept vermilion forge palette; added forge trial panel/specimen styles within existing tokens.
- `tailwindcosmos`: kept existing dark token shelf palette; added spec/ruler/shelf styles using `--twc-*` tokens.
- `golangviz`: new scoped Harbor stylesheet (sand/navy/Go blue/seafoam) loaded by `EngineMount`; overrides flat background; no gradient leak.
- `rustviz`: kept oxide palette; added high-contrast light overrides for lab amber/emerald chips.
- `fastapicosmos`: scoped base moved to petrol `#072a2e` / warm white `#fffdf8`, Bricolage Grotesque display, improved dark muted contrast.

### 7. Route manifest growth (new routes recorded at build time)

| Engine | Before | After |
| :--- | ---: | ---: |
| `tsviz` | 75 | 76 |
| `browseruniverse` | 19 | 21 |
| `reactcosmos` | 39 | 40 |
| `nextjscosmos` | 39 | 40 |
| `nodecosmos` | 291 | 307 |
| `apiviz` | 19 | 47 |
| `sqlcosmos` | 59 | 160 |
| `mongocosmos` | 60 | 111 |
| `redisviz` | 24 | 43 |
| `vuecosmos` | 56 | 57 |
| `sveltecosmos` | 16 | 17 |
| `tailwindcosmos` | 14 | 15 |
| `golangviz` | 77 | 78 |
| `rustviz` | 313 | 314 |
| `fastapicosmos` | 10 | 12 |

Total sitemap URLs after build: **5,078** (was 4,850).

## Verification

- `npm run typecheck` — clean.
- `npm run lint` — **0 errors** (86 pre-existing warnings; no new errors).
- `npm test` — **84 test files / 1,129 tests passed**, including the new `legacy-upgrade-data.test.ts` (9 suites).
- `npm run build` — production build succeeds; `postbuild` generated **5,078 sitemap URLs**.
- Production audit (scripted Playwright + axe-core + 390px):
  - 50 upgraded/affected routes checked in both light and dark themes: **0 serious/critical axe violations**, single `<h1>` and `<main>`, **0 horizontal overflow at 390×844**.
  - Final targeted recheck after the last Next.js playground contrast/label tweak: `/fullstack/nextjscosmos/playground` and the Apiviz shell routes passed axe in both themes.
  - All 15 groups of interactive flows verified (phase-gate checks, forensics diagnosis, clinic review, route cockpit, incident fixes, standalone SQL/MQL/Redis problem validation with shared progress, Forge/Shelf/Harbor/Transit drills, fixed Rust lab link).
- Playwright full suite — **296 passed, 1 unrelated flake**: `htmlcosmos.spec.ts` box-model slider timing test failed once under full parallel load and passed immediately on isolated rerun. All 13 new upgrade tests and all 30 new axe accessibility tests passed.
- E2E coverage added:
  - `e2e/fullstack-legacy-upgrade.spec.ts` (route reachability + interactions).
  - `e2e/accessibility.spec.ts` extended with 15 representative new learning/practice/detail routes for both themes.

## Known follow-ups (not hidden)

- `nodecosmos` contains 268 “coming soon” concept stubs in its 280-topic roadmap catalog; the new `/learn` path intentionally links only the 12 fully authored runtime lessons plus labs so it does not send learners into empty placeholders. Authoring the remaining stubs is a content project, not a shell fix.
- `vuecosmos` still falls back to a generated detail template for topics without hand-written `topicDetails`; practice clinics now cover the reactivity/code debugging gap.
- Visual regression snapshots were not regenerated because the three snapshot routes (`topics`, `memory-allocators`, `jsviz`) were not visually altered.

## Follow-up pass

- **Apiviz mobile navigation:** the sidebar was previously rendered as a fixed overlay on small screens with no mobile-aware close path. It now defaults to hidden below `md`, opens from the header toggle as an overlay with a backdrop and in-drawer close button, closes after navigation, and collapses independently on desktop. Verified at 390×844: drawer hidden initially → opens → closes, no horizontal overflow, no page errors.
- **Tsviz footer:** removed leftover boilerplate credit and replaced with a truthful CSCosmos link.
