# Shared Legacy-Shell Remediation

Date: 2026-12-18
Status: Implemented and verified

## Why

The first live-topic scorecard found the 53 legacy engines shared a set of technical defects independent of their subject content: nested `<main>` landmarks, light-theme contrast failures against shared tokens, unlabelled controls, inaccessible icon-only links, a React hydration mismatch, a duplicate H1, and horizontal overflow at 390px. This pass fixes those shared shell issues across every live topic while preserving each engine's own visual identity.

## Structural and semantic fixes

- **Single `<main>` per page.** `LayoutWrapper` now renders a neutral `<div>` around self-contained engines instead of a second `<main>`. Engines that already own a `<main>` keep it; engines that relied on the wrapper got an explicit `<main>`:
  - Added `<main>` to StringAlgoViz, CryptViz, ConsensusViz, P2P Blockchain, EVM Internals, SolidityViz, AimathViz, GitCosmos, CloudCosmos, and WebSecurity.
  - Removed nested `<main>` wrappers inside GitCosmos Playground and CloudCosmos CloudLabPage.
  - Added `redisviz`, `digital-logic`, `computer-architecture`, and `memory-allocators` to the self-contained route set so they stop rendering both the global Navbar/Footer and their own shell.
- **One H1 on BlockchainViz.** The site brand in the header changed from `<h1>` to a styled `<span>`; the landing hero remains the single H1.
- **APIViz hydration.** `Layout` normalises canonical rewrite paths (`/fullstack/apiviz/...`) to the engine-local `/apiviz` path before deriving breadcrumbs/active nav state, so server and client render the same text.

## Accessible names and controls

- Theme toggle labels now match their visible text (Browser Universe, GoLang Viz), and icon-only theme buttons have accessible names (Load Balancing).
- ArrayViz `<label>` elements are linked to their input/select with `id`/`htmlFor`.
- CryptViz bento cards expose descriptive link names; PatriciaTrie GitHub links have accessible names; IT Fundamentals and DBMS link labels were removed or corrected to match visible text; Program Cosmos back link includes its visible label.
- XR Cosmos, Sync Cosmos, and System Design range/text controls have accessible names.
- APIViz sidebar toggle has an accessible name and expanded state.
- Navbars whose text labels collapse on small screens keep `aria-label` names, and footer link groups wrap instead of overflowing.

## Contrast and visual tokens

- Re-tuned light-theme text roles and dark-theme fill/text roles for the brand-token engines (Svelte, Tailwind, Sync, MQ, Microservices, LLD, Cross-Platform, Wasm, XR, Docker, Rust, Browser Universe, etc.), keeping solid accent fills and existing dark identity.
- Fixed hard-coded palette classes that ignored theme (`text-slate-500` on fixed dark panels, `bg-emerald-600`/`bg-sky-600` white-label fills, tinted badge text, low-opacity timestamps, active grid cells, etc.).
- Added adaptive on-accent tokens for C-Programming, OS Viz, Digital Logic, Architecture, and DBMS prototypes.
- No gradients were introduced.

## 390px mobile support

- Compact mobile navbars in the shared template family (Svelte, Tailwind, FastAPI, Wasm, Cross-Platform, LLD, Sync, MQ, Microservices) and icon-first mobile navs in Node Cosmos/AuthViz; brand subtitles collapse on small screens while links retain accessible names.
- Wrapped footer navigation links in ArrayViz, DockerCosmos, and SystemDesignViz.
- Added `min-w-0` to constrained grid children (C Programming home, RelatedTopics cards), and contained horizontal entrance transforms on AimathViz.

## JSViz follow-up cleanup

- Removed remaining playground contrast failures in `EventLoopStepper` and `V8GarbageCollector`.
- Custom `jsviz-dark` Monaco theme for high-contrast dark comments in the solver.
- Added curated `TOPIC_CONTENT_OVERRIDES_2027` for four loosely mapped concepts (`what-is-javascript-history-evolution-ecmascript`, `javascript-runtime-environments-browser-vs-nodejs`, `javascript-syntax-statements-expressions`, `object-array-destructuring`).

## Verification

- **57 / 57** live topic landing pages: 0 axe serious/critical violations in dark and light, single `<main>`, single `<h1>`, 0 page errors, 0 horizontal overflow at 390px.
- TypeScript clean; ESLint 0 errors; Vitest 1,113 passed; production build 244 static pages / 4,850 sitemap URLs; bundle budget passed; Playwright full suite passed after regenerating the memory-allocators visual snapshot for its self-contained shell.
