# ML/AI Engineering — frontend rework (Gradient Desk v2)

Date: 2026-12-22
Canonical URL: `/ai/ml-ai-engineering`
Scope: `src/components/visualizers/mlai/**`, `src/app/ml-ai-engineering/[[...slug]]/page.tsx`, `docs/TOPIC_THEME_REGISTRY.md`

## Why

The first launch was functional and deep, but visually read like a generic dark AI dashboard: narrow Syne headline treatment, tiny uppercase mono labels everywhere, pill chips and numbered nav buttons, nested bordered cards, soft shadows, a busy page-wide grid, and a duplicated signal bar. The request was to apply the verified frontend skill stack and raise the actual interface craft, not just add more content.

## Skills used

Loaded/reviewed before building:

- `frontend-design` — art direction grounded in the subject, typography, restraint.
- `frontend-ui-engineering` — production UI, component structure, accessibility, avoid the AI aesthetic.
- `emil-design-eng` — press feedback, hover gating, motion decisions, interaction polish.
- `mobile-native` — tap highlight, touch targets, 16px inputs, hover gating, reduced motion.
- `brainstorming` — inspect existing work before deciding the design call.

The installed frontend pack (verified against upstream source and registry audits before install):

- `emilkowalski/skills` (MIT): `emil-design-eng`, `animate`, `apple-design`, `choreograph`, `review-animations`, `animation-performance`, `mobile-native`, `break-ui`, `fix-layout-shift`, `pick-ui-library`.
- `addyosmani/agent-skills` (MIT): `frontend-ui-engineering`, `accessibility-engineering`, `performance-optimization`.

Verification notes: all 13 skills passed Socket and Agent Trust Hub scans; Snyk raised only medium advisory warnings about optional external references / browser harness / documented index operations; 12 skills are Markdown-only and `accessibility-engineering` ships one reviewed script using pinned `@axe-core/cli@4.13.0` and `pa11y@9.1.1`. The installed copies of `frontend-ui-engineering` and `apple-design` were patched locally to enforce the project-wide ban on color gradients. Hook-heavy `taste-skill` and binary/hook `impeccable` were rejected after inspection.

## Design contract — “Gradient Desk / printed research station”

- **Palette**: carbon ink `#0b0e11` dark / cool mineral paper `#eef1ed` light; persimmon signal `#ff6a3d` dark · `#b43c0d` light; arctic teal `#5ad8d2` dark · `#0b7479` light; cool blue as third data channel; semantic green/amber/crimson. No purple wash.
- **Type**: **Bricolage Grotesque** display, **IBM Plex Sans** body, **JetBrains Mono** for data/code. Kickers, metadata and chips are now sentence-case body sans; mono is reserved for numbers, labels inside instruments, and code.
- **Materials**: flat surfaces, 1px hairlines, 4–6px corners, no soft shadows, no color gradients, SVG-only graph-paper/dot patterns. Graph paper moved off the page chrome and onto the hero and dark bands.
- **Layout rhythm**: hero split → chapter ledger + guide panel → bench band with instrument cards → inverted case-file band → rule-topped practice links → solid persimmon CTA band.
- **Motion**: only purposeful press/nav feedback; `:active` scale(0.97), hover effects gated to `(hover: hover) and (pointer: fine)`, menu enter 180ms ease-out, prefers-reduced-motion collapses motion. No animated gradient or decorative loops.

### Rejected defaults

Numbered nav pills, 4-color signal bar under the wayfinder, boxed run-strip, outline display word, tiny uppercase mono labels, identical rounded cards with soft shadows, 3-column card grids everywhere, gradient text/backgrounds, generic AI purple surfaces.

## What changed

### Shell & home

- `Navbar.tsx`: removed signal strip and numbered pill links; added custom SVG descent-curve mark, underline active indicator, sentence-case body links, clean 48px mobile menu rows; kept accessible theme toggle, Escape close, `aria-expanded`/`aria-controls`.
- `Footer.tsx`: calmer three-column link ledger, matching brand mark, sentence-case metadata.
- `HeroDescent.tsx`: rebuilt plot (440×252) with margins, axis ticks, true/fit legend, clipped residuals/points, 4-cell readout ledger, separate **loss-trace sparkline** (no longer overlapping points), explicit Ready/Training/Converged/Diverged states, learning-rate segmented control, 140ms press feedback. Real MSE gradient descent, 18 deterministic points, LR presets incl. divergence at 1.4.
- `HomePage.tsx`: editorial hero with status line, loss-ledger stats, 5-row chapter ledger + “Read, break, diagnose, defend.” guide, 4 lab cards with custom SVG previews, inverted incident case-file band (3 cases), rule-topped recall/recipe links, solid persimmon closing CTA.
- `LabPreview.tsx` (new): hand-built SVG previews for decision surface, ROC/PR curves + readouts, RAG ranking + citations, and GPU/VRAM + serving metrics.

### Pages

- `/concepts`: 2-column editorial index; plain-text metadata/tags; shared search/filter rail; flat rows with hairline tops; empty state.
- `/problems`: matching 2-column case-file directory; status, category and difficulty as text, no chip piles.
- `/labs`: previews on every lab card; actions cleanly separated; how-to/turn-diagnosis notes as rule-topped blocks.
- `/learn`: flattened concept rows inside chapter blocks, readable summary sizes, progress panel restyled; button wraps full title on narrow screens.
- `/concepts/[id]` & `/problems/[id]`: open-article layout with hairline-separated sections; sticky instrument/sidebar remains a sharp panel; readable body sizes.
- `/flashcards`: larger flat card with accent top rule, teal answer state, green known state, refreshed type scale.
- `/cheatsheet`: filter rail matched to index pages, larger recipe context and notes, sharp code panels.
- `/labs/*`: sharp control shells, migrated plot/widget colors from old purple/orange/teal literals to the carbon/persimmon/teal/blue tokens; `ConvWidget` stacks on narrow screens and `AgentWidget` actions wrap at 320px.

### System & CSS

- `styles.css` rewritten around semantic tokens; removed all old gradient/SVG-tinted leftovers from the new ML/AI code (no `gradient` CSS anywhere in the topic).
- Focus-visible outlines on links/buttons/controls; inputs use 16px on mobile (no iOS zoom) and 40px controls on coarse pointers.
- Global tap highlight disabled inside scope, `touch-action: manipulation`, button text unselectable, `overscroll` left as a normal document.
- Sticky nav offset retained under the CSCosmos EngineWayfinder; embed mode (`html[data-embed='true']`) retained.
- Added 1280px breakpoints for the hero readout grid and fluid hero title so the 1024px–1440px range does not wrap awkwardly.

## Verification

- `npm run typecheck` — pass
- `npm run lint` — 0 errors, 86 pre-existing warnings
- `npm test` — 89 files, 1,192 tests passed
- `npm run build` — pass; `public/sitemap.xml` 5,114 URLs
- `npm run bundle:check` — pass; largest chunk 1,010.4 KB gzip (budget 1,800 KB), total JS 5,686.1 KB (budget 20,000 KB)
- Full Playwright suite — **475 passed (4.0m)** including `e2e/mlai.spec.ts` (14) and all `mlai` axe accessibility routes
- Local scan of **all 55 routes × dark/light** — 0 serious/critical axe violations
- Horizontal overflow scan — 0 failures at **390px**, **320px**, and **768px** across all 55 routes
- Visual review — screenshots in dark + light desktop, 1024/768 tablet, 390px mobile, mobile menu, and key labs (training/evaluation/RAG/serving).

## Notes

- All changes are uncommitted; no commit/push was requested for this rework.
- `docs/TOPIC_THEME_REGISTRY.md` updated with the new palette, typography, and signature UI so the shared theme registry stays accurate.
- Gradients remain banned project-wide per `AGENTS.md`; all patterns in this topic are SVG strokes/paths, not CSS gradients.
