# Guided Engine Visual Identities

Date: 2026-12-18
Status: Implemented and verified

## Why this pass exists

The first guided-reader rebuild standardized Web Protocols, HTMLCosmos, CSS Visualizer, and JSViz on one shared Lumen reader shell. Readability, accessibility, mobile behaviour, and completion checks improved, but the four engines began to look interchangeable.

This pass keeps the shared learning grammar and accessibility guarantees while restoring a distinct visual identity for each engine:

**Shared learning grammar (unchanged):** big idea → objectives/guidelines → syntax and examples → hands-on lab → checks → key terms / pitfalls / references → notes and prev/next.

**Shared primitives (unchanged):** `LessonToc`, `LessonCodeBlock`, `LessonStudyPanel`, quick-check gating, local completion storage, catalog sync, focus states, 390px support, solid accents with no gradients.

## Engine identities

| Engine | Identity | Landing page | Lesson page | Type & colour |
| :--- | :--- | :--- | :--- | :--- |
| **Web Protocols** (`/fullstack/webprotocols`) | Protocol field guide / network exchange log | Serif hero, interactive request trace from DNS to cache, practice-by-level breakdown | Dark request/response exchange bar (`GET /protocols/... → 200 OK`), serif display title, cyan/emerald palette | Fraunces display + Inter + JetBrains Mono; cyan/emerald on Lumen surfaces |
| **HTML & Accessibility** (`/fullstack/html-cosmos`) | Warm editorial element specimen | Asymmetric hero + live `specimen.html` semantic outline, integrated stats band, numbered reading-flow list, foundation bookmarks | Orange top rule, “Element specimen” header with tag, icon tile and specimen metadata column, serif section titles, orange/lime accents | Fraunces display + Inter; burnt orange + olive/lime |
| **CSS Visualizer** (`/fullstack/css-cosmos`) | Colourful bento design playground | Bento hero with four solid-colour fact tiles, colour-coded nine-track map, three colour-coded moves, beginner list + dark lab spotlight, rose practice band | Track-colour top bar, colour-coded swatch panel with track/index, Syne display title, track-accent big-idea border and section numbers | Syne display + Inter; accessible per-track accents for all nine tracks in light and dark |
| **JavaScript Visualizer** (`/fullstack/jsviz`) | Terminal / runtime inspector | Dark terminal window with prompt line, runtime inspector (call stack, heap, microtasks, event loop), inline readout strip, `// module_01` primer and module command map | Dark terminal path bar (`~/jsviz/topic/...`), concept/level readout, lime accent title, terminal console sandbox | Space Grotesk display + JetBrains Mono labels + Inter body; lime/emerald on dark terminal surfaces |

## Accessibility notes

- CSS track accents are defined as accessible text roles per theme (dark accents in light mode, light accents in dark mode with matching `--track-on` text colours).
- Dark hero panels (JSViz terminal, Web Protocols exchange bar, JSViz lesson header) use high-contrast slate/lime text pairs in both themes.
- Home and lesson routes for all four engines pass axe serious/critical checks in dark and light, plus 390px mobile overflow checks.
- The JSViz dark visual-regression snapshot was regenerated for the terminal home.

## Verification

- TypeScript clean, ESLint 0 errors.
- Vitest: 82 files / 1,113 tests passing.
- Playwright: full suite passing (252 tests at last full run; targeted suites re-run after this pass).
- Axe + mobile targeted suites for `webprotocols|htmlcosmos|csscosmos|jsviz`: 73 passed.
- Affected E2E suites (`webprotocols`, `htmlcosmos`, `css-cosmos`, `jsviz`, visual regression): 38 passed.
