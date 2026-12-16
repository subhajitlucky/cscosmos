# CSCosmos — CoreCS Domain Audit (one by one)

**Started:** 2026-12-11 · **Commit:** `5935947` (+ working tree clean except audit docs)
**Mode:** read-only per topic — inventory, code reading, lint/test evidence, live
production-server probes (titles/canonicals/status, Playwright console checks).
One section per active CoreCS topic, in registry order. Companion to the
[2026-12-10 in-depth audit](./2026-12-10-in-depth-audit.md).

Registry baseline: CoreCS owns 18 topics — **6 active** (5 engines + 1 module) and
12 coming-soon; nothing is cross-listed into CoreCS.

---

## 1. fundamentals-of-it — IT Fundamentals *(engine: fundamentalsviz)*

**Identity:** slug `fundamentals-of-it`, domain `corecs`, engineDir `fundamentalsviz`
(`src/data/engine-routes.ts:24`), canonical `/corecs/fundamentals-of-it`.

**Scale:** 24 source files, ~5.6k LOC total (engine + route). Compact exam-notes format
(lessons model: intro, sections with body/bullets/table/code, examPoints, keyTerms, quiz)
— the post-Dec-02 replacement for generated essays (`git log`: "replace generated essays
with compact exam notes").

**Structure (verified):**
- 7 chapters (`itChapters`): computer-organization, memory-storage, number-systems,
  boolean-algebra, microprocessors, computer-software, ms-office — numbered 1–7.
- **140 problems** = 20/chapter × 7 (70 MCQ + 70 scenario types), each prerendered at
  `/problems/<id>`; 153 prerendered routes total for the engine (incl. `/embed/topic/...`).
- Route layer: `EngineMount` client dispatch (learn / learn\<chapter\> / lab / problems /
  problems\<id\>) wrapped in `ITShell` (custom CSS-var theme, nav adapts to canonical vs
  engine base path via `useITBasePath()` — better than mongo's hard-coded engine links).
- Labs are subject-native and real: block diagram explorer, number-systems converter,
  logic-gate lab (`components/labs/*`), plus `ITShell` terminal-ish chrome.
- Metadata: **complete** — `generateMetadata` emits unique title/description/canonical/OG
  for home, every chapter, lab, problems index, and every problem page (live-verified:
  absolute canonicals resolve to `cscosmos.vercel.app`), and unknown subroutes `notFound()`
  (live 404 verified). This engine is in the metadata-complete minority.
- Redirect: `/fundamentals-of-it` → 308 `/corecs/fundamentals-of-it` ✓.

**Tests:** `itviz.test.ts` (data integrity: chapter order/counts, problem counts vs
`mcq/counts.ts`, lesson shape) + `e2e/fundamentals-of-it.spec.ts` (6 tests: home, topic
navigation, lab tools with real interactions — e.g. decimal 90 → `01011010` / `0x5A`).
ESLint on the engine dirs: **0 problems**. Playwright console probe (home/learn/lab/
problem): **no hydration errors** (only `/_vercel/insights` 404 noise local to
non-Vercel serving).

**Findings:**

| # | Severity | Finding |
|---|---|---|
| F1-1 | Low | `estimatedMinutes` is **8 for every chapter** (test asserts exactly 8) and the UI displays the derived "7 topics · 56 min" — uniform placeholder metadata. Either measure real reading time or drop the claim. |
| F1-2 | Low | `data/mcq/counts.ts` hand-duplicates problem totals (140, 20/chapter) — drift risk if seeds change; mitigated by the integrity test asserting equality. Prefer deriving counts from the data and asserting against the derived values. |
| F1-3 | Info | Engine ships its own `styles.css` theme (`--it-*` vars) parallel to global tokens. Works and isolates well; just note two theming systems to keep in sync when global tokens change. |
| F1-4 | Info | `progress.ts` persists to localStorage with proper SSR guards ✓; no `dangerouslySetInnerHTML`, no eval/Function in the engine ✓. |

**Verdict:** Strong engine — the pattern the metadata-complete minority should be judged
against. No correctness, SEO, or hydration issues found. Only cosmetic metadata honesty
(F1-1) and a counts-duplication nit (F1-2).

---

## 2. program-cosmos — How Programs Execute *(engine: programviz)*

**Identity:** slug `program-cosmos`, domain `corecs`, engineDir `programviz`
(`src/data/engine-routes.ts:20`), canonical `/corecs/program-cosmos`.

**Scale:** 40 source files, ~11.3k LOC (engine + route) — roughly 2× fundamentalsviz,
driven by 8 simulator components (AssemblySimulator, ProcessSchedulerSimulator,
CompilationPipelineExplorer, EndToEndExecutionStepper, InteractiveMemoryGrid,
MemoryHierarchy, BinaryDataExplorer, CodeToBinaryPipeline) plus a pure
`lib/assemblyMachine.ts` (318 lines, 8-bit CPU: fetch/decode/execute with
addition/loop/branch presets).

**Structure (verified):**
- **Linear lesson path** (the AGENTS.md exemplar): 10 steps in `data/learningPath.ts`
  (`what-is-a-program` → `execution-summary`), each a dedicated page component;
  `/concepts` hub, `/lab`, `/playground`, `/problems` (100 MCQs = 10/category × 10).
  17 prerendered routes total.
- Route layer: single server `page.tsx` (219 lines) with `generateStaticParams`,
  per-route `generateMetadata` (unique titles/descriptions/canonicals/OG per step,
  `summary_large_image` twitter cards, per-step OG image URLs) and JSON-LD
  `LearningResource` with course `position` + `<` escaping — the most complete SEO
  implementation audited so far. Unknown subroutes `notFound()` (live 404 ✓);
  engine path 308s to canonical ✓.
- Theme/progress hygiene is correct: `hooks/useTheme.ts` wraps the app-wide provider
  (comment explicitly documents why local `matchMedia` resolving would desync), and
  `ProgressContext` dual-writes engine-local progress (`programviz-progress`) plus
  platform completion via `setTopicCompleted`, hydration-guarded.
- Tests: **3 unit suites** — `assemblyMachine.test.ts` (simulator semantics),
  `learningPath.test.ts`, `problems.test.ts` — the most-tested engine audited so far;
  plus `e2e/program-cosmos.spec.ts` (10 tests). ESLint on engine+route: **0 problems**.
  Playwright console probe (home, instruction-cycle, lab, problems): **no hydration
  errors** (only the local `_vercel/insights` artifact).

**Findings:**

| # | Severity | Finding |
|---|---|---|
| F2-1 | Medium | **Triplicate lab routes:** `/lab`, `/playground`, and `/simulation` all render the same `<Lab />` with the same title/description, each self-canonical (live-verified: 3× 200, identical `<title>`, three different canonicals; `/simulation` isn't even in `generateStaticParams` yet serves 200 dynamically). This is duplicate content with competing canonicals — the exact failure the site's canonical system exists to prevent. Fix: 308 `/playground` and `/simulation` → `/lab` (keep aliases working as redirects), or canonicalize all three to `/lab`. |
| F2-2 | Low | JSON-LD `position` is computed as `Object.keys(SUB_ROUTE_META).indexOf(subRoute) - 4` — fragile arithmetic on object key order/count; adding or reordering a route silently corrupts step positions. Derive position from the `steps` array instead. |
| F2-3 | Low | Step `estimatedTime` values are near-uniform templates ("5–7 minutes" ×8 of 10). More honest than fundamentals-of-it's flat 8, still filler-grade. |
| F2-4 | Info | `simulation` alias exists in dispatch+metadata but not `generateStaticParams` — inconsistent route inventory worth cleaning up with F2-1. |

**Verdict:** Technically the strongest engine audited so far — real simulator library
with unit tests, correct theme/progress integration, complete metadata, no hydration
issues. One real defect (F2-1 duplicate lab routes) and two cosmetic nits.

---

## 3. operating-systems — Operating Systems *(engine: osviz)*

**Identity:** slug `operating-systems`, domain `corecs`, engineDir `osviz`
(`src/data/engine-routes.ts:22`), canonical `/corecs/operating-systems`.

**Scale:** 45 source files, ~9.1k LOC. The most algorithm-dense engine audited so far:
real libraries for CPU scheduling (FCFS/SJF/SRTF/round-robin/priority in
`lib/scheduling.ts`), address translation (`lib/paging.ts`), and FAT walking
(`lib/fat.ts`), plus 9 step-through walkthrough components sharing a `StepPlayer`
(page replacement, paging, TLB, segmentation, FAT, indexed allocation, process states,
scheduler, external sort) and 3 labs (Scheduler, Paging, FileAllocation).

**Structure (verified):**
- **39 chapters** (os-fundamentals → windows-comparison) with per-chapter lessons
  (`data/lessons/<family>.ts`, each with worked-example code section enforced by test),
  `estimatedMinutes` varied 12–18 (realistic, unlike fundamentals-of-it's flat 8).
- Route layer: `EngineMount` client dispatch (learn/learn\<chapter\>/lab/problems/
  problems\<id\>) inside custom `OSShell`; `page.tsx` carries full `generateMetadata`
  (unique titles/canonicals/OG per chapter and problem — live-verified on home, learn
  index, chapter, lab, problems) and `notFound()` unknown subroutes (live 404 ✓).
  85 prerendered routes match the canonical filter (incl. `/embed/topic/...`).
- Practice bank is thin: **39 problems = exactly 1 per chapter** (34 MCQ + 5 scenario),
  vs fundamentals-of-it's 140 (20/chapter) and programviz's 100. The test *asserts*
  length 39, locking the thinness in as "coverage".
- Tests: `osviz.test.ts` unit-tests the actual algorithms (scheduling fixtures with
  metrics assertions, paging translation, FAT walk) plus full curriculum integrity
  (every chapter has a lesson with worked example, quiz answer indices in range).
  ESLint on engine+route: **0 problems**. Playwright console probe (home, chapter with
  walkthrough, lab, problems): **no hydration errors**. No
  `dangerouslySetInnerHTML`/`eval`; `progress.ts` localStorage is SSR-guarded.
  `e2e/operating-systems.spec.ts` exists.

**Findings:**

| # | Severity | Finding |
|---|---|---|
| F3-1 | Medium | **Practice depth is 1 problem per chapter** (39 total). For a 39-lesson curriculum the drill bank is token coverage — a learner can "complete" every chapter having answered one question each. Compare fundamentals-of-it (20/chapter). Expand to ≥5/chapter or drop the "drills covering every lesson" completeness claim. |
| F3-2 | Low | Metadata description hard-codes "(39 Lessons)" in two places (learn index generated in `page.tsx`) — accurate today, will silently stale when chapters are added. Derive from `osChapters.length`. |
| F3-3 | Info | The single test file is excellent but monolithic (curriculum + 3 algorithm libs); splitting by lib would localize failures. Non-urgent. |

**Verdict:** Another strong engine — real algorithms under the visualizers, complete
metadata, clean lint/tests/console. The one substantive gap is practice-bank depth
(F3-1); everything else is polish.

---

## Resolutions (2026-12-11, commits `f72a75b` / `0e3f3b7` / `4cc8ae1`, local — push pending)

| Finding | Resolution |
|---|---|
| F2-1 duplicate lab routes | **Fixed.** `/playground` and `/simulation` now 308 → canonical `/lab` (`permanentRedirect` in `page.tsx`); aliases removed from `generateStaticParams`/`SUB_ROUTE_META`/Layout nav checks. Verified live: simulation 308 direct, playground 308→308→200 chain, neither prerendered. |
| F2-2 JSON-LD position arithmetic | **Fixed.** Position derived from the `steps` array (`findIndex` on canonical path + 1). |
| F2-3 templated step times | **Fixed.** Varied per-step ranges (3–5 … 7–10); sum bounds [53, 80] still bracket the catalog estimate 55 (test-enforced). |
| F1-1 flat 8-minute estimates | **Fixed.** Per-chapter estimates 10/12/11/13/15/9/17 (= 87, rendered live as "7 topics · 87 min"); test now asserts 5–20 range; Home copy and E2E expectation updated. |
| F1-2 counts duplication | **Documented + guarded.** `counts.ts` now states the constants are the load-bearing curriculum spec; `problems.ts` already throws at build time on any drift (seed slice + merged total), and seeds verified exactly 20/chapter. |
| F3-1 one drill per chapter | **Fixed.** +2 verified drills per chapter (78 new, numbers 40–117; scheduling/paging/FAT answers hand-simulated twice, 7 ID collisions with pre-existing slugs found by test and renamed). Bank: 39 → 117 (≥3/chapter, test-enforced). |
| F3-2 hard-coded "39 Lessons" | **Fixed.** Metadata now derives the count from `osChapters.length`. |

Verification for the batch: targeted unit tests 33/33 (programviz + fundamentalsviz +
osviz suites), repo lint unchanged (0 errors / 92 warnings), full build green
(4,781 → 4,858 routes: +78 osviz problems, −1 playground alias), prod-server curl checks
(redirects, "87 min", new problem page 200 with correct title).

---
