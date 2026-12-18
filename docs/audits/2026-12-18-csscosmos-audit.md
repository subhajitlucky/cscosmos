# CSS Visualizer (`css-cosmos`) Topic Page Audit

Date: 2026-12-18
Engine source: `src/components/visualizers/cssviz/`
Canonical URL: `/fullstack/css-cosmos`
Status: Implemented and verified (uncommitted at time of writing)

## Scope

Audited all CSS Visualizer routes: home, concept library (`/concepts`), 41 individual concept pages (`/topics/<slug>` and direct alias paths), CSS Tinker Lab (`/lab`), 100-challenge arena (`/problems`), solver pages (`/problems/<id>`), and the shared navbar/footer/theme shell. Checked desktop light/dark, 390px mobile, axe-core accessibility, keyboard behavior, unit tests, and content accuracy.

## Baseline findings

| Area | Finding |
| :--- | :--- |
| Concept pages | 43 bespoke lesson components with inconsistent headers, embedded gradients/glows, duplicated H1s, and no shared reading flow. No completion tracking or quick-check gate on most concepts. |
| Orientation | No table of contents, progress rail, prev/next navigation, or notes/related panel. Home and Concepts were separate visual languages. |
| Accessibility | Duplicate `<main>` landmarks (layout wrapped inside global `<main>`); `label-content-name-mismatch` on every route; unlabelled selects/sliders and label errors on flexible labs; contrast failures in light theme on Concepts, selectors, box model, and rendering; 22–101 contrast violations on the Tinker Lab and Problems pages. |
| Layout shell | Dark-mode blur blobs and glass overlay effects; glow shadows on buttons and theme toggle; no mobile navigation menu. |
| Visualizers | 16 old visualizer components used gradients and had selector/slider/label errors; many were only reachable from bespoke lesson pages. |
| Practice arena | Light-theme difficulty/category badges failed contrast (102 nodes); solver page used a 10px–13px dense layout with low-contrast editor chrome. |
| Tinker Lab | Starter Monaco theme `vs` produced low-contrast token colours in light mode; range sliders were unlabelled; template cards had no draft handoff from lessons. |
| Dead code | Legacy concept lesson files (43), old visualizers, controls, unused UI helpers, and the unused `NotFound` page remained after route changes. |

## What changed

### Guided lesson reader (all 41 concepts)
- Every concept now has a complete `CssLesson` record in `data/lessons/` grouped into 8 files by track, with:
  - **Big idea** in plain English; **simple analogy**; **try-it prompt**.
  - At least 3 **key terms**, 3 **objectives**, 2 **detail sections** (most with code), 2 **common mistakes**, 2 **quick-check questions** with explanations, reading time, difficulty, and 2+ primary MDN/W3C references.
  - A **starter HTML/CSS demo** used directly by the interactive sandbox.
- All 41 lessons render through one reader (`pages/topics/TopicPage.tsx`) matching Web Protocols, HTMLCosmos, and the Lumen design language: breadcrumb + progress, sticky desktop TOC/sidebar, single-column mobile reading, numbered sections, example code blocks, quick checks, key terms, pitfalls, references, notes/related/comments, prev/next.
- Completion is gated by both quick-check answers, stored in `csscosmos:concepts:v1`, and synced to catalog topic completion when all 41 concepts are done.
- Curriculum order and labels are centralised in `data/curriculum.ts` (9 tracks, 41 entries) and reused by Home, Concepts, lesson prev/next, and progress counts.

### Interactive learning
- Added `CssSandbox` on every lesson: editable CSS editor, expandable HTML editor, Run preview, Reset, Copy CSS, live iframe preview, and “Open Tinker Lab” draft handoff via sessionStorage.
- Added `lib/cssPreview.ts` with a minimal baseline document so lessons about box-sizing, margins, and display modes keep real browser defaults (no hidden `border-box` reset).
- Rebuilt **CSS Tinker Lab** integration: loads a lesson draft in a clearly-labelled custom-draft state, exits draft mode when a preset is picked, always uses a dark high-contrast editor, and adds accessible names to every slider, select, and tab control.
- Rebuilt **Practice Arena** list with search, topic select, difficulty counts, solved progress, accessible badges, and empty state. Rebuilt **ProblemSolver** with a lighter accessible CSS editor textarea, labelled controls, live pass/fail criteria, role=status feedback, reduced-motion-aware confetti, and a sticky preview on desktop.
- Removed the old 43 bespoke concept components and unused visualizer/control helpers; the guided sandbox and Tinker Lab now cover the interactive surface.

### Visual system and accessibility
- Removed gradients, blur blobs, glass overlays, glow shadows, and duplicated `<main>` from the CSS shell. Added scoped `.csscosmos-shell` theme bridge for accessible amber primary tokens in light and dark themes.
- Rebuilt Navbar, Footer, Home, Concepts, ProblemList, and ProblemSolver on Lumen token classes; added mobile navigation with `aria-expanded`/`aria-controls`, active `aria-current`, and content-matching theme toggle labels.
- Fixed all contrast issues across lesson pages, playground, practice list, and solver; removed the `label-content-name-mismatch` and unlabelled-control violations.
- Simplified concepts filtering to search + track select + difficulty group; search, result counts, and progress are announced.

## Verification

| Check | Result |
| :--- | :--- |
| TypeScript (`npx tsc --noEmit --incremental false`) | pass |
| ESLint (`npm run lint`) | 0 errors, existing warnings |
| Vitest | 1,004 passed across 79 files (adds 87 CSS curriculum/lesson/preview tests) |
| Production build | pass, 244 static pages, sitemap 4,850 URLs |
| Bundle budget | pass |
| Playwright E2E | full suite pass (CSS spec now covers guided reader, checks, sandbox, Tinker Lab handoff, mobile menu) |
| Axe accessibility | all 41 lesson pages pass light + dark; 8 representative CSS routes added to axe regression suite |
| Mobile 390px | all 41 lesson pages + home/concepts/lab/problems/solver have zero horizontal overflow |

## Follow-ups

- Port the shared reader standard to JSViz, React Cosmos, Node Cosmos, and SQL Cosmos.
- Consider extracting `CssSandbox`/`MarkupSandbox` into a shared sandbox shell once the next engine is rebuilt.
- Practice challenge checks remain pattern-based; review occasional valid CSS variants that strict regex checks may reject.
- Keep documenting rebuilt engines in `README.md`, `docs/ARCHITECTURE.md`, `public/llms.txt`, and this audit folder.
