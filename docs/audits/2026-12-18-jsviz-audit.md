# JavaScript Visualizer (`jsviz`) Audit — Phase 1

Date: 2026-12-18
Engine source: `src/components/visualizers/jsviz/`
Canonical URL: `/fullstack/jsviz`
Status: Phase 1 implemented and verified (uncommitted at time of writing); lesson-reader migration remains Phase 2.

## Scope

Audited the JSViz shell and public routes: home, curriculum library (`/learn`), 100 concept pages (`/topic/<id>`), playground (`/playground` — event loop stepper, V8 GC simulator, code sandbox), practice list (`/practice`, 50 challenges), and problem solver pages. Checked dark/light themes, 390px mobile, axe-core, hydration errors, and page structure.

## Baseline findings

| Area | Finding |
| :--- | :--- |
| Architecture | 100 concepts across 10 modules, all with existing structured content (definition, syntax, 4–7 examples, use cases, memory model, and a 10-question quiz). 7 concepts use bespoke lesson components; the remaining 93 use `JsConceptLesson`. |
| Hydration | Home threw React error #418 (HTML mismatch) in the browser because the navbar read theme state inconsistently between server and client. |
| Landmarks | Route wrapper rendered a nested `<main>` inside the global CSCosmos main on every page. |
| Home | Only 87 visible words, fake/meaningless metrics (“0ms latency”), neon pulse animations, no clear explanation of how lessons work, no link to Practice in the hero. |
| Learn | Light-theme contrast failures (11 axe nodes), glowing progress bar and module dots, dense 5-column cards with 10–12px text, no labelled search/module controls, footer and navbar links hardcoded to `/jsviz` instead of the canonical base. |
| Concept pages | Generic lesson: 27 serious/critical contrast nodes in light and dark; Closures bespoke lesson: 54 contrast nodes. Two different visual languages between bespoke and generic lessons. |
| Playground / Practice | Playground had 4 contrast failures; Practice passed axe but used dense uppercase table labels and unlabelled inputs. |
| Shared shell | Navbar/Footer used inline JS variables and uppercase mono labels; no base-path handling (`/fullstack/jsviz` vs `/jsviz`); mobile menu lacked a clear active state. |

## Phase 1 — delivered

- Added `jsviz/styles.css` with a scoped `.jsviz-shell` theme bridge: accessible emerald primary in light mode, lime primary in dark mode, Lumen-compatible surface/text/border tokens, focus-visible ring, and reader text-wrap rules.
- Route wrapper now imports the scoped styles, renders a single `<div>` content region instead of a nested `<main>`, and applies the shell variables so legacy pages also pick up the improved theme tokens.
- Rebuilt `Navbar` on Lumen tokens: base-path-aware links, `aria-current`, accessible theme toggle label, mobile menu with `aria-expanded`/`aria-controls`, and a consistent mount effect that removes the hydration mismatch.
- Rebuilt `Footer` with dynamic counts (100 concepts, 10 modules, 50 challenges), canonical-base links, and no hardcoded `/jsviz` paths.
- Rebuilt **Home** as a clear learning overview: 735 visible words, real counts, how the curriculum works, first six beginner concepts, all 10 modules, and direct links to Learn, Playground, and Practice. No hydration errors; 0 axe serious/critical in dark and light; zero mobile overflow.
- Rebuilt **Learn** as a searchable curriculum browser: labelled search input, labelled module `<select>`, live result count, accessible level badges, persisted completion state, responsive 1/2/3-column cards, empty state, and reset controls. 0 axe serious/critical in dark and light; zero mobile overflow.
- Added `e2e/jsviz.spec.ts` (home, curriculum filters, mobile menu) and extended accessibility/mobile route lists with `/fullstack/jsviz/learn`.
- Updated the dark visual-regression snapshot for the new Home.

## Verification (Phase 1)

| Check | Result |
| :--- | :--- |
| TypeScript | pass |
| ESLint (`npm run lint`) | 0 errors, existing warnings |
| Vitest | 1,004 passed across 79 files (unchanged; JSViz content/unit tests to be added in Phase 2) |
| Production build | pass, 244 static pages, sitemap 4,850 URLs |
| Bundle budget | pass |
| Axe | JSViz home + Learn pass light/dark; new E2E tests pass |
| Mobile 390px | home, Learn, playground zero overflow; mobile menu usable |

## Phase 2 — next for JSViz

1. **Unified guided lesson reader for all 100 concepts** using the existing structured content (definition → big idea, syntax, examples, use cases, memory model, 10-question quiz) plus a per-topic enrichment layer for analogies, key terms, objectives, and pitfalls.
2. **Interactive lesson sandbox** with a consistent accessible editor and console (replacing the mixed bespoke/generic lesson UIs).
3. **Progress migration** from the legacy `jsviz-storage` zustand key to a versioned concept-completion store that syncs catalog completion.
4. **Playground cleanup**: fix remaining contrast failures, label controls, and align the Event Loop/GC simulators with Lumen tokens.
5. **Practice/solver cleanup**: accessible labels, lighter editor surface, proofread challenge validation, and consistent 50-challenge navigation.
6. Remove legacy bespoke lesson components and unused visualizers once the 100-concept guided reader is live.
