# CSCosmos — In-Depth Audit

**Date:** 2026-12-10
**Target:** `/home/subhajit/project/cscosmos`
**Commit audited:** `42113f5` (`fix(deps): clear all audit vulnerabilities`, 2026-12-09)
**Mode:** read-only — no application code, data, or deployment was changed. One temporary
registry-check script was created in-repo, run, and deleted.
**Prior audits:** [2026-12-02 fullstack](./2026-12-02-fullstack-topics-audit.md) ·
[2026-12-02 SCS](./2026-12-02-scs-audit.md). Since 2026-12-02 the only commit touching
this repository is the dependency fix `42113f5` (`git log --since=2026-12-02`), so every
Dec 02 finding is re-verified below as **still open**, **fixed**, or **carried unverified**.

---

## 1. Verdict

CSCosmos is a large, healthy SSG platform with an impeccably consistent registry layer
and a weak public-metadata layer. The engineering core (routing, catalog integrity, tests,
build) is in better shape than the surface search engines and social previews see.

| Area | Rating | One-line basis |
|---|---|---|
| Registry / routing integrity | **Excellent** | 258 topics, 0 duplicate slugs, 0 orphan engines; 3 active-without-engine = exactly the 3 registered modules |
| Build & CI | **Good** | 4,756 prerendered routes; CI green (lint+test+build+E2E, 3m30s); `typescript.ignoreBuildErrors: false` |
| Security posture | **Fair** | No critical code vuln; dependency audit 0; but no CSP, client-trusted certificates, TLS verify off, third-party runtime code |
| SEO / metadata | **Poor** | Generic title + no canonical on sampled engine/hub pages; sitemap lists 105 of 4,756 routes incl. private-ish pages |
| Testing | **Fair** | 215 unit tests (data-integrity strong) + 74 E2E assertions over ~10/53 engines; coverage tooling not installed |
| Code hygiene | **Good** | 0 lint errors, 0 `@ts-ignore`, app-owned code draws **zero** codebase-doctor findings; 90 `any` warnings concentrated in visualizers |
| Performance | **Fair** | 20 MB static output; largest chunk 3.56 MB uncompressed; `<img>` without `next/image` in 11 files |

**Single highest-leverage fix (unchanged from Dec 02):** per-page `<title>` + canonical URL
generation for engine routes. It is a metadata-layer change with site-wide surface.

---

## 2. Verification evidence (run 2026-12-09/10 against `42113f5`)

| Check | Result |
|---|---|
| `npm run lint` | **0 errors**, 92 warnings (90 `@typescript-eslint/no-explicit-any`, 2 unused eslint-disable directives) across 32 files |
| `npm test` | **215 tests, 34 files, all pass** |
| `npm run build` | **exit 0**; **4,756 prerendered routes** (4,752 HTML files), 56 dynamic routes |
| CI (GitHub, run `48326394026`) | **success** — Lint/Test/Build/E2E job, 3m30s |
| `npm audit` | **0 vulnerabilities** (after `42113f5`; was 1 critical + 1 high + 8 moderate) |
| Registry check (tsx import of `topics.ts`/`engine-routes.ts`/`module-registry.ts`) | 258 topics, 0 dup slugs, 0 orphan routes — see §4 |
| Live headers (`/fullstack/jsviz`) | HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy` present; **no CSP**, no `X-Frame-Options` on this path |
| Live titles/canonicals | `/`, `/fullstack`, `/topics`, `/fullstack/jsviz`, `/dsa` → generic `CSCosmos - Computer Science Learning Hub`, **no canonical link found**; module page `/ai/ai-engineering-foundations` → unique title |
| Live 404 | `/does-not-exist-xyz` → **404** ✓ (unknown *top-level* routes are correct; unknown *engine subroutes* are the Dec 02 soft-404 issue) |
| Live sitemap | **105 URLs**; includes `/progress`, `/bookmarks`, `/review`; omits ~4,650 prerendered engine subroutes |
| Live `/api/topics` | `count: 258` ✓ current |
| codebase-doctor self-audit | 159 findings, **0 in app-owned code** (`src/app|lib|data|context`, `next.config.*`); 1 high + security items all in ignored `scratch/` probes or authviz lesson data — see §8 |
| Coverage | **Cannot run**: `@vitest/coverage-v8` is not installed (`MISSING DEPENDENCY`); CI runs plain `npm test` |

---

## 3. Scale & architecture

- **1,811 tracked files; ~313k LOC of TS/TSX.** `src/components` = 1,603 files / ~297k LOC
  (1414 TS/TSX files, the vast bulk inside `src/components/visualizers/<engine>/`);
  `src/app` = 111 files / 8.4k LOC — a genuinely thin routing layer over the engine tree,
  exactly as `AGENTS.md` prescribes. `src/lib` (13 files) + `src/data` (22 files) are small.
- The largest files are **data, not logic**: `nodecosmos/data/topics.ts` (7,331 lines),
  question/concept banks (golangviz, sqlcosmos, dbmsviz MCQ seeds ~2k lines each),
  `curriculum100Bank.js` (1.85 MB — also codebase-doctor's one performance finding).
  Largest component: `authviz` MFA/TOTP topic (2,421 lines), `cssviz` CssLab (2,036).
  This shape is appropriate for a content platform; the risk is edit/review friction in
  data files, not runtime complexity.
- **URL architecture** (`next.config.ts`, generated from the registries): canonical
  `/[domain]/[topicSlug]` is *rewritten* to the engine route; direct engine visits 308 to
  canonical; legacy/cross-listed/module aliases handled in the same generated tables.
  This is clean and data-driven — the rewrite/redirect layer needs no per-engine code.
- `src/app` pages: 72 `page.tsx` files; 30 export `metadata`/`generateMetadata` —
  but engine surface is produced by a handful of `[[...slug]]` catch-alls, so file count
  caps the achievable metadata coverage until those catch-alls emit per-subroute metadata (§6).
- Build: `next build --experimental-app-only`, `cpus: 12`, parallel compiles/traces,
  `optimizePackageImports` for lucide/framer-motion/d3/animejs/zustand et al.,
  `removeConsole` in production (excl. error/warn), `reactStrictMode: false` (carried F-16).

## 4. Registry & catalog integrity — the strongest layer

Runtime-verified via tsx import (the catalog is partly code-generated: only 88 literal
`slug:` entries in `topics.ts`, entries are built from per-domain name lists):

- **258 topics**: 53 `active`, 205 `coming-soon`; 0 duplicate slugs.
- **50 engine routes**, all resolve to a topic; the only active topics without an engine
  route are the **3 registered modules** (`ai-engineering-foundations`,
  `python-for-ai-engineering`, `computer-networks-internals-tcpip`) — 50 + 3 = 53 ✓
  exactly matching `AGENTS.md`.
- Per-domain active/coming-soon: fullstack 18/12 · dsa **2/38** · web3 8/14 ·
  security 2/11 · ai 4/**97** · corecs 6/12 · devops 5/11 · advanced 8/10.
  The catalog's long tail is AI (97 of 205 coming-soon) and DSA (38) — content roadmap
  risk, not code risk, but `/topics` and domain hubs present these honestly as coming-soon.
- **Stale published counts (F-12, still open):** `goal.json` claims 245 topics / 72 live
  engines / 70 absorbed / 2 modules / 2,500+ pages; `public/llms.txt` claims 72 modules
  live and 2,500+ pages. Actual: **258 / 53 / 50 / 3 / 4,756**. These files are the ones
  LLMs and agents read first — regenerate them from the registry (or generate at build).

## 5. Correctness risks carried from Dec 02 (presumed still present)

`git log --since=2026-12-02` shows **no code commits** other than the deps fix, so the
Dec 02 runtime findings have had no opportunity to be fixed. Status per item:

- **Hydration errors `#418` in `jsviz` and `apiviz`** — *presumed open.* Neither engine
  was touched since the Dec 02 verification. (CI E2E passes, but the smoke specs do not
  assert on console hydration errors.)
- **Soft-404s** (`gitcosmos`, `html-cosmos`, `jsviz`, `tsviz` return 200 for unknown
  subroutes) and **unknown-module-subtopic 200s** (SCS F-09) — *presumed open.*
  Top-level unknown routes correctly 404 (verified live today).
- **138 duplicate pages** (CSS 41, Git 95, AuthViz aliases) with no canonicals —
  *presumed open;* the missing-canonical layer (§6) is what makes them SEO-costly.
- **Coming-soon overclaim** (all 13 sampled pages: "Mark complete" + 4-view copy) —
  *presumed open.*

These should be re-verified in a browser before any fix is scoped; this audit did not
re-run the Dec 02 crawl.

## 6. SEO & metadata — the weakest layer (live-verified today)

- **Generic title everywhere sampled:** `/`, `/fullstack`, `/topics`, `/dsa`,
  `/fullstack/jsviz` all serve `<title>CSCosmos - Computer Science Learning Hub</title>`.
  The one sampled page with a unique title is a *module* page
  (`/ai/ai-engineering-foundations`), i.e. the metadata-complete pattern exists — in the
  module registry path, not the engine catch-all path.
- **No `<link rel="canonical">`** found on any sampled page (root layout sets none, and
  the engine catch-alls don't either). Combined with §5 duplicates + rewrite aliases,
  crawlers must guess the canonical among `/[domain]/[slug]`, `/[slug]` (308 — fine),
  cross-listed domain aliases, and duplicate subroutes.
- **Sitemap (105 URLs)** is hand-scale, not build-scale: it lists hubs and private-ish
  utility pages (`/progress`, `/bookmarks`, `/review` — all three also carry
  `X-Frame-Options: DENY`, acknowledging their sensitivity) while omitting ~4,650 of
  4,756 prerendered routes. `robots.txt` is `Allow: /` + sitemap pointer; `/api` not
  disallowed. Fix: generate the sitemap from the prerender manifest / registry at build,
  exclude utility routes, keep the engine subroutes.
- codebase-doctor's 113 SEO findings (missing title/meta) are almost all in the ignored
  local `scratch/` probe HTML, **not** shipped pages — the shipped-site SEO problem
  above is invisible to file-based checks precisely because the titles are *present but
  generic*, emitted from the root layout.

## 7. Security — Dec 02 SCS findings, re-verified against current code

| # | Dec 02 severity | Status at `42113f5` | Evidence today |
|---|---|---|---|
| F-01 | High (conditional) | **Open (conditional)** | No schema change since; auth/PII tables still created without RLS/revokes. Still entirely provider-dependent — if prod DB is Supabase public schema, treat as urgent |
| F-02 | Medium | **Open** | `@monaco-editor/react` (loader fetches Monaco from CDN at runtime, `jsviz/CodeEditor.jsx`); `solidityviz/lib/solc-loader.ts` + worker load solc at runtime; no SRI/self-host found |
| F-03 | Medium | **Open** | No CSP header live or in `next.config.ts`; tutor API key in `localStorage` (`src/lib/tutor.ts:31,48`) |
| F-04 | Medium | **Open** | `src/app/api/auth/request/route.ts`: per-email 3/10min DB check only; no IP/global limit, no Origin/Content-Type gate (verified in source) |
| F-05 | Medium | **Open** | `certificates/route.ts:51`: `completed = rows[0].completed.length` (raw length of client-synced array, duplicates count); ≥10 issues a certificate. No server-side topic validation |
| F-06 | Medium | **Open** | `src/lib/db.ts:21`: `rejectUnauthorized: false` in the SSL branch |
| F-07 | Low | Presumed open | Copy-vs-sync mismatch (no touching commits) |
| F-08 | Low | Presumed open | Partial-email exposure pattern unchanged |
| F-09 | Low | Presumed open | Unknown subtopic 200s (see §5) |
| F-10 | Low | **FIXED** | `42113f5`: full `npm audit` = **0** (prod tree was already 0) |
| F-11 | Low | **Open** | Single workflow `ci.yml`, no `permissions:` block, no `dependabot.yml`, no secret scan step |
| F-12 | Low | **Open, staler** | `goal.json`/`llms.txt` counts wrong (§4); template meta description = the generic-title problem (§6) |
| F-13 | Low | **Open** | `x-powered-by` still served on dynamic routes (no `poweredByHeader: false`); `X-Frame-Options` only on `/login`, `/progress`, `/certificate/*`; no COOP/CORP |
| F-14 | Low | **Open** | Sitemap/robots as in §6 |
| F-15 | Info | Open by design | Intentional self-XSS surfaces: `jsviz` `new Function(code)` runner (`CodeEditor.jsx:96`), `mongocosmos` query evaluator `new Function` (`mongoSubsetEvaluator.ts:453,503`), cssviz `<style>{cssText}</style>` + template HTML. All self-only; the tutor-key co-location (F-03) is the real coupling |
| F-16 | Info | **Open** | `reactStrictMode: false`; multi-MB chunks (§9) |

New micro-finding: of the four app-owned JSON-LD `dangerouslySetInnerHTML` sites, two
escape `<` (`interview`, `program-cosmos`: `.replace(/</g, '\\u003c')`) and two do not
(`webprotocols`, `websecurity`). Data is compile-time curated, so risk is low — but the
inconsistent escaping should be normalized to the escaped form.

## 8. Code quality

- **Lint:** 0 errors, 92 warnings = 90× `@typescript-eslint/no-explicit-any` + 2 unused
  `eslint-disable` directives in `mongoSubsetEvaluator.ts` (the `no-new-func` disables are
  inert because that rule isn't enabled — harmless, but they mislead readers about the
  evaluator's safety posture). Warnings concentrate in engine code, not app shell.
- **0 `@ts-ignore`/`@ts-expect-error`** in `src/` — type hygiene is genuinely good, and
  `ignoreBuildErrors: false` means the build enforces it.
- `console.log` appears in 126 files; production builds strip it (`removeConsole`,
  excl. error/warn) — acceptable, though error/warn retention means stray prod logging
  from those channels ships.
- TODO/FIXME hits are lesson content (golangviz lab exercises, tsviz problem templates),
  not engineering debt.
- **codebase-doctor self-audit:** 159 findings (1 high, 94 medium, 64 low) with **zero in
  app-owned code**. Breakdown: 113 SEO + 32 `html-missing-lang` + 8 innerHTML — all in the
  gitignored local `scratch/` probe corpus (19 MB, untracked — good hygiene, but it pollutes
  any whole-dir audit; consider scoping doctor runs or adding a baseline). The one real
  high (`child-process-exec-dynamic` in `scratch/tw-verify/check-diff.mjs`) is also scratch.
  Security: 3× `secrets-history` (commits `50b10a2`, `385bb86`) in `authviz` lesson files
  (`builder/expand_animations.py`, `topicAnimations.ts`, `pages/Home.tsx`) — credential-
  *shaped* strings in teaching content; values withheld by the tool, needs a human glance
  to confirm they are illustrative placeholders (very likely for an auth-course corpus) and
  then a baseline entry if so. 1× `.env.example` sensitive-assignment (keys are the usual
  public config names; values are placeholders).

## 9. Testing

- **Unit:** 215 tests / 34 files pass. Distribution is bimodal: strong data-integrity
  suites (`catalog`, `engine-routes`, `topic-meta`, `exercises`, interview, role-roadmaps,
  module-registry, learning-validation) plus lib tests (tutor, review, network-module),
  and engine tests for **16 of 50 engines** (networkcosmos 4 files, programviz 3, cssviz 2,
  aicosmos 2, and 11 singletons). **34 engines have no unit test file.**
- **Coverage: unmeasurable today** — `@vitest/coverage-v8` is not in devDependencies, so
  `--coverage` errors with `MISSING DEPENDENCY`. CI runs plain `npm test`. Adding the
  package + thresholds (as `aaharai` already does) would make the 215-test suite legible.
- **E2E:** 10 Playwright specs (~74 `test()` calls) covering ~10 engines (c, css, dbms,
  mongo, network, os, program, sql, webprotocols, fundamentals-of-it) + CI runs them
  post-build. No axe/a11y assertions anywhere (`axe` absent from specs and `package.json`).
- CI is one job (lint → test → build → E2E smoke), 3m30s, green at `42113f5`.

## 10. Performance & build output

- **4,756 prerendered routes**, 20 MB in `.next/static`. Largest client chunk:
  **3.56 MB uncompressed** (one chunk; next 2.27 MB, then ≤1 MB). With
  `optimizePackageImports` already tuned for the heavy deps, the remaining lever is
  per-engine lazy boundaries — most engines already route-split via catch-alls, so this
  mostly matters for the landing/hub first load. (Chunk identity: hashed Turbopack output;
  the 3.56 MB chunk's head shows bundled base64 code — identify via build manifest before
  optimizing.)
- Images: raw `<img>` in 11 files vs `next/image` imported in exactly 1 — thumbnail/card
  imagery gets no responsive sizing or lazy defaults from the framework. Impact depends on
  imagery weight (most visualizers are canvas/SVG infographic, which mitigates this).
- `curriculum100Bank.js` (1.85 MB source) ships as part of jsviz content data — fine for
  SSG, worth a look only if it's inlined into a client chunk.

## 11. Accessibility

- No automated a11y testing (no axe in E2E; codebase-doctor's a11y findings are all in
  ignored scratch HTML; app-owned code: 0 doctor a11y findings).
- Thematic compliance (light/dark contrast) is a stated AGENTS.md rule with no automated
  check. Dec 02 noted unnamed controls (low) — presumed open.
- Cheapest step: add an axe pass over the ~10 existing E2E specs' pages (hub, one module,
  2–3 representative engines in both themes) — the harness already exists.

---

## 12. Prioritized roadmap

**P0 — metadata/canonical layer** (site-wide, mostly mechanical):
1. `generateMetadata` in the engine catch-all + domain/hub pages: unique title +
   description from the topic registry (`shortDescription` exists per topic) and
   `alternates.canonical` = `/[domain]/[slug][subpath]`; root layout keeps the brand title only as template suffix.
2. Generate `sitemap.xml` from the prerender manifest/registry at build; drop
   `/progress`, `/bookmarks`, `/review`, auth routes; add engine subroutes.
3. Regenerate (or build-generate) `goal.json` + `public/llms.txt` counts from the registry: 258 / 53 / 50 / 3 / 4,756.

**P1 — correctness from Dec 02:** re-verify then fix jsviz/apiviz hydration, soft-404
subroutes (return `notFound()` for unknown slugs in the 4 engines + module registry),
duplicate-page canonicalization (folds into P0-1).

**P1 — security quick wins:** CSP header (nonce-based for the theme-init script);
`poweredByHeader: false`; normalize JSON-LD `<` escaping on webprotocols/websecurity;
IP/global limit + Origin check on magic-link request; server-side distinct-topic
validation for certificates; decide F-01 by confirming the prod DB provider posture.

**P2 — hardening:** self-host Monaco/solc or pin + SRI (F-02); DB TLS verification
where the provider allows chain validation (F-06); CI `permissions: contents: read` +
`dependabot.yml` (F-11); confirm-or-baseline the authviz credential-shaped strings.

**P3 — measurability:** add `@vitest/coverage-v8` + thresholds in CI; axe pass in E2E;
burn down the 90 `any` warnings by engine priority (authviz/mongo evaluators first —
they're also the `new Function` surfaces); remove the 2 stale eslint-disable directives;
`reactStrictMode` flip-on test; `next/image` for card/thumbnail imagery.

---

## Appendix — key numbers

| Metric | Value |
|---|---|
| Tracked files / TS-TSX LOC | 1,811 files / ~313k LOC (components ~297k) |
| Topics / active / coming-soon | 258 / 53 / 205 |
| Engines / modules | 50 / 3 |
| Prerendered routes | 4,756 (4,752 HTML) |
| Static output | 20 MB; largest chunk 3.56 MB uncompressed |
| Lint | 0 errors, 92 warnings (90 `any`) |
| Unit tests | 215 passed / 34 files; coverage tooling absent |
| E2E | 10 specs, ~74 tests, ~10 engines |
| npm audit | 0 (full tree) |
| Live sitemap URLs | 105 (incl. 3 utility pages) |
