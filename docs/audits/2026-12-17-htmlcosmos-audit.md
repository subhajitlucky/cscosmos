# HTML & Accessibility (`html-cosmos`) Topic Page Audit

Date: 2026-12-17
Engine source: `src/components/visualizers/htmlviz/`
Canonical URL: `/fullstack/html-cosmos`
Status: Implemented and verified (uncommitted at time of writing)

## Scope

Audited every route in the HTMLCosmos engine: home, concept library (`/learn`), 55 individual concept pages (`/learn/<id>`), sandbox playground (`/playground`), practice list (`/problems`), all 50 challenge pages (`/problems/<id>`), and about. Checked desktop light/dark and 390px mobile, accessibility with axe-core, unit tests, and content accuracy.

## Baseline findings

| Area | Problem |
| :--- | :--- |
| Concept pages | Sparse 2-sentence explanations, raw backticks in copy, no objectives, analogy, checks, vocabulary, pitfalls, or references. Completion was not tracked per concept. |
| Navigation and orientation | No table of contents, no progress indicator, no previous/next concept link, no notes/related topics panel. |
| Interactive learning | Only `box-model` had a lab; all other pages showed a read-only 192px preview. No editable sandbox on lesson pages. |
| Playground | Starter code contained a CSS gradient; buttons used glow shadows. Scanner claimed “100% WCAG 2.2 compliant” while checking only five surface rules and mis-checked labels globally. |
| Accessibility | Nested `<main>` inside the global CSCosmos `<main>`; unlabeled range sliders; multiple light-theme contrast failures (lime links, orange eyebrow text, difficulty badges, editor/preview headers); mobile menu button lacked an accessible name/state. |
| Practice arena | 50-flat-card list with no search, counts, or empty state; solver viewport height could clip content on small screens; feedback gave no next step. |
| Dead code | Legacy React Router files (`App.jsx`, `Sidebar.jsx`, `LearnPage.jsx`, `ConceptCard.jsx`) were unreachable and imported a package not installed in the app. |
| Visual system | Lime glows, blurred blobs, and gradient starter code conflicted with the Lumen solid-accent direction. |

## What changed

### Guided lesson reader (all 55 concepts)
- Every concept now has a complete `HtmlLesson` record in `data/lessons/` with:
  - **Big idea** in plain English
  - **Simple analogy**
  - **Try it** prompt
  - At least 3 **key terms** in plain words
  - 3 learning **objectives**
  - At least 2 detailed **sections**, most with copyable code
  - At least 2 **common mistakes**
  - 2 **quick-check questions** with explanations
  - Reading time, difficulty, and at least 2 primary docs/standards links
- Lesson layout now matches the Web Protocols guided-reader standard: breadcrumb + concept progress, sticky desktop TOC and sidebar (progress, practice, playground, tutor, revision), single-column mobile reading, 16px body text with generous line height, numbered concept sections, and prev/next navigation.
- Completion is gated by both quick-check answers and persisted in `htmlcosmos:concepts:v1`; finishing all 55 concepts syncs the catalog topic completion flag.
- Added per-lesson notes/related topics/comments panel using the shared `LessonStudyPanel`.

### Interactive learning
- Every non-visualizer concept gets `MarkupSandbox`: editable HTML, Try-it prompt, Run preview, Reset, Copy, and “Open in Playground” (passes the draft through sessionStorage).
- `BoxModelVisualizer` rebuilt with accessible labelled sliders, live regenerated CSS, a readable layer legend, and a computed rendered-box readout. Content sizing reduced so the diagram fits 390px screens without clipping.
- Playground starter code is now a complete accessible HTML document with no gradient; added an “Example with issues” preset to demonstrate the scanner.
- Extracted `auditHtml` into `lib/a11yAudit.ts` with six honest starter checks: doctype, `html lang`, document title, image alt attributes, programmatically associated form labels (for/id, wrapping label, aria-label/aria-labelledby), and an `h1`. Replaced “100% WCAG 2.2 compliant” copy with clear “starter checks, not a full audit” wording.
- Practice list gained search, difficulty filter counts, result count, empty state, and clearer hierarchy. Challenge view now fits mobile viewports, offers Reset starter, uses respectful confetti (disabled for reduced motion), and gives actionable feedback.

### Visual system and accessibility
- Removed gradients, glow shadows, blur decorations, and the orange logo glow; introduced a scoped `.htmlcosmos-shell` theme bridge so lime/olive primary controls meet AA contrast in both light and dark themes.
- Rebuilt Navbar, Footer, and Layout on Lumen tokens; removed the duplicate nested `<main>`; added accessible names and expanded state to the mobile menu; marked active navigation with `aria-current`.
- Fixed light-theme contrast on badges, links, editor/preview headers, and box-model labels; set explicit inherited text colours inside the dark editor and white preview surfaces.
- Shared reader components extracted to `src/components/learning/`: `LessonToc`, `LessonCodeBlock`, and `LessonStudyPanel`. Web Protocols now imports those shared components.
- Removed four dead React Router files, the old JSX box-model visualizer, and the unused glow-styled `CheatSheet` overlay.

## Verification

| Check | Result |
| :--- | :--- |
| TypeScript (`npx tsc --noEmit --incremental false`) | pass |
| ESLint (`npm run lint`) | 0 errors, 89 existing warnings |
| Vitest | 917 passed across 77 files (adds 120 HTMLCosmos tests) |
| Production build | pass, 244 static pages, sitemap 4,850 URLs |
| Bundle budget | pass |
| Playwright E2E | full suite pass (adds `e2e/htmlcosmos.spec.ts`) |
| Axe accessibility | 7 HTMLCosmos routes × light/dark pass with 0 serious/critical violations |
| Mobile 390px | 7 HTMLCosmos routes have zero horizontal overflow |

## Follow-ups

- Port the shared lesson-reader standard to CSS Cosmos, JSViz, React Cosmos, Node Cosmos, and SQL Cosmos.
- Review a few practice validators that enforce a specific attribute/child order; make them accept equivalent accessible markup.
- `public/llms.txt`, `README.md`, and `docs/ARCHITECTURE.md` were synced with the current 252-topic / 57-live catalog and 4,850 sitemap URLs.
