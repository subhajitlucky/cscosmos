# JavaScript Visualizer (`jsviz`) Audit — Phases 1 & 2

Date: 2026-12-18
Engine source: `src/components/visualizers/jsviz/`
Canonical URL: `/fullstack/jsviz`
Status: Implemented and verified (uncommitted at time of writing)

## Scope

Audited the JSViz shell and routes: home, curriculum library (`/learn`), 100 concept pages (`/topic/<id>`), playground (`/playground`), practice list (`/practice`, 50 challenges), and problem solver pages. Checked dark/light themes, 390px mobile, axe-core, hydration errors, progress persistence, and page structure.

## Baseline findings

| Area | Finding |
| :--- | :--- |
| Architecture | 100 concepts across 10 modules, all with structured content (definition, syntax, 4–7 examples, use cases, memory model, and a 10-question quiz). 7 concepts used bespoke lesson components; the remaining 93 used `JsConceptLesson`. |
| Hydration | Home threw React error #418 in the browser because the navbar read theme state inconsistently between server and client. |
| Landmarks | Route wrapper rendered a nested `<main>` inside the global CSCosmos main on every page. |
| Home / Learn | Home had only 87 visible words plus fake metrics (“0ms latency”); Learn failed light-theme contrast (11 nodes) and lacked labelled search/module controls. Navbar/Footer hardcoded `/jsviz` paths. |
| Concept pages | Generic lesson had 27 serious/critical contrast nodes; Closures bespoke lesson had 54. Two bespoke lesson systems produced inconsistent reading experiences, and no shared completion flow existed. |
| Quizzes | All 1,000 quiz questions listed the correct option first (always “A”), making the knowledge checks trivial. |
| Playground / Practice | Playground had contrast failures; Practice passed axe but used dense uppercase labels and unlabelled inputs. |

## Phase 1 — shell and curriculum browser

- Added `jsviz/styles.css` with a scoped `.jsviz-shell` theme bridge (accessible emerald primary in light, lime primary in dark, Lumen-compatible tokens) and reader text-wrap rules.
- Route wrapper imports the stylesheet, renders a single content region (no nested `<main>`), and applies the shell variables.
- Rebuilt Navbar and Footer: canonical base-path handling, `aria-current`, labelled theme toggle, mobile menu with `aria-expanded`/`aria-controls`, and a mount-gated theme read that removes the hydration mismatch.
- Rebuilt Home (real counts, starting points, module map, tools links). In the later identity pass it was restyled as a terminal/runtime inspector layout with Space Grotesk + JetBrains Mono, a call-stack/heap/event-loop panel, and lime accents.
- Rebuilt Learn: labelled search, labelled module filter, live result counts, accessible level badges, persisted completion, responsive 1/2/3-column cards, empty state.
- Added `e2e/jsviz.spec.ts` and visual-regression snapshot update.

## Phase 2 — unified guided reader, sandbox, and progress migration

- Replaced all 7 bespoke lessons and the generic lesson with one guided reader (`pages/Topic.jsx`) used by all 100 concepts:
  - Header with module, level, reading time, concept index, title, and description.
  - **The big idea** (existing definition rendered via `JsvizMarkdown`).
  - **By the end of this concept you can** (topic-specific use cases/guidelines).
  - **Mark concept complete** card gated by all 10 knowledge-check answers; completion stored in `jsviz:concepts:v1` and synced to catalog completion.
  - **Syntax at a glance** copyable code block.
  - **Worked examples**: all 4–7 examples with derived titles, explanations, and copyable code blocks.
  - **Try it yourself**: new `JsvizLessonSandbox` with editable JavaScript, Run code (Ctrl/⌘+Enter), Reset, Copy, error handling, async log capture, and a live `role="log"` console.
  - **How it works** when the content provides an explanation, plus **Under the hood** memory-model markdown.
  - **Check your understanding**: `JsvizLessonChecks` showing all 10 quiz questions with instant feedback, “Try this question again” on wrong answers, retry/reset, and completion gating.
  - Sticky desktop TOC/progress/sidebar, single-column mobile reading, notes/related/comments panel, and prev/next navigation.
- Added deterministic seeded option shuffling (`lib/quiz.ts`): all 1,000 questions now distribute correct answers evenly across A–D (previously 100% A) while staying stable per topic/question.
- Added `react-markdown`-based `JsvizMarkdown` for definitions, use cases, explanations, and memory models with accessible code/list/heading styles.
- Added progress migration (`lib/jsvizProgress.ts`, `hooks/useJsvizConceptProgress.ts`):
  - Reads legacy `jsviz-storage` `state.progress.completedTopics`.
  - Merges into versioned `jsviz:concepts:v1` once (marker `jsviz:concepts:migrated:v1`).
  - Learn and Topic share the new hook; legacy zustand store remains for solved practice problems.
- Deleted 9 old lesson components, the closures lesson subtree, unused `VisualizerCanvas`, unused `Sidebar`, and the old Home stub.
- Fixed mobile overflow on long prev/next titles by constraining nav links with `min-w-0 overflow-hidden`.

## Verification

| Check | Result |
| :--- | :--- |
| TypeScript | clean |
| ESLint (`npm run lint`) | 0 errors, 86 warnings |
| Vitest | 1,113 passed across 82 files (adds 109 JSViz tests: content invariants, quiz shuffle/migration) |
| Production build | pass, 244 static pages, sitemap 4,850 URLs |
| Bundle budget | pass |
| Playwright E2E | full suite pass; `e2e/jsviz.spec.ts` adds 7 tests (home, curriculum, guided reader, quiz gating, sandbox, migration, mobile nav) |
| Axe accessibility | all **100** topic pages pass serious/critical in dark and light; JSViz home, Learn, and 2 representative topics in permanent regression list. Problem/playground contrast follow-ups were fixed for the solver; Monaco dark comments now use a high-contrast custom theme. |
| Mobile 390px | all **100** topic pages + home/Learn/playground have zero horizontal overflow |

## Follow-ups

- Playground still has 4 dark-theme contrast nodes; problem solver has 1 dark-theme Monaco token contrast node (both pass in light theme except playground’s light theme nodes). Align both with Lumen tokens next.
- A few topic-to-legacy-content mappings are loose (for example `what-is-javascript-history-evolution-ecmascript` still uses legacy-syntax reading content and `javascript-runtime-environments-browser-vs-nodejs` uses browser-storage content). Add curated content overrides for those concepts.
- Review generated quiz wording for some auto-generated knowledge checks and review challenge validators.
