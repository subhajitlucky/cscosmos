# ML/AI Engineering — flagship audit

Date: 2026-12-25
Target: `/ai/ml-ai-engineering` (“ML/AI Engineering”, slug `ml-ai-engineering`, engine `src/components/visualizers/mlai`, 55 routes)
Baseline: `f01f6da` (Gradient Desk v2 frontend + deepened curriculum)
Status: **audit complete; objective defects fixed, changes uncommitted**

## Method

- Read all production UI, math/RAG/serving/progress libraries, all 30 detailed dossiers and their technical deep dives, 18 recipes, 12 incident files, 18 flashcards, chapter primers, routing, metadata, and sitemap generation.
- Checked arithmetic and code snippets in the technical content; checked every formula/worked example that carries numeric claims.
- Exercised every route in dark/light at 1440px; scanned at 390/320/768px.
- Ran axe-core with **all rules** (not only serious/critical) on all 55 routes in dark + light.
- Fuzzed every concept widget: clicked all controls and moved every slider to its maximum; checked for NaNs/Infinity/undefined and browser errors.
- Fetched all 62 internal links; verified one `<main>`, one `<h1>`, canonical URLs, and heading-order skips.
- Keyboard checks: skip link, tab order, focus rings, mobile menu open/Tab/Escape, reduced-motion hero state.
- Computed placeholder contrast from rendered computed styles; checked touch-target sizes under coarse pointer.
- Fresh gates: typecheck, lint, unit tests, production build, bundle budget, full Playwright suite.

## Findings fixed

| Severity | Location | Finding | Fix |
| --- | --- | --- | --- |
| Major (a11y) | `src/components/visualizers/mlai/components/Navbar.tsx:51-63` | Pressing Escape while focus was inside the mobile menu removed the focused link from the DOM and dropped focus to `<body>`, losing keyboard context. | Added `toggleRef`; Escape closes the menu and returns focus to the menu toggle (`Navbar.tsx:128`). Added E2E regression test (`e2e/mlai.spec.ts`, “mobile menu Escape closes the menu and restores focus to its toggle”). |
| Major (a11y) | `src/components/visualizers/mlai/styles.css:928-931` | Light-theme search placeholder contrast was **3.89:1** (`--ml-muted` at 0.82 opacity over `--ml-surface`), below WCAG 1.4.3 for normal text. | Set placeholder opacity to `1`; measured rendered contrast is now **5.77:1** light and **6.94:1** dark. |
| Major (content) | `src/components/visualizers/mlai/data/depth/deep.ts:343` | CNN note claimed separable convolution uses `4,160` weights and is `8.9×` fewer than `36,864`; `4,160` is only the pointwise part. Correct no-bias separable count is `576 + 4,096 = 4,672` (≈7.9× fewer). | Corrected note, including both no-bias and bias-inclusive counts (`36,864 vs 4,672`; `36,928 vs 4,736`). |
| Major (content) | `src/components/visualizers/mlai/data/depth/deep.ts:176-181` | AdamW warmup scheduler snippet referenced `total_steps` without defining it (`NameError` if executed). | Defined `epochs = 3` and `total_steps = len(loader) * epochs`. |
| Major (content) | `src/components/visualizers/mlai/data/depth/deep.ts:594-599` | Transfer-learning snippet added `model.layer4` to the optimizer at `1e-5` without ever setting `requires_grad = True`; the advertised last-stage fine-tuning silently trained only the head. | Added `requires_grad = True` for `layer4` and corrected the preprocessing comment. |
| Major (content) | `src/components/visualizers/mlai/data/depth/llm.ts:470-493` | “Bounded” agent example incremented `steps` only after successful calls; repeated invalid/unknown tool calls could loop indefinitely, and `tokens` never increased. | Incremented `steps` at the top of each loop iteration so every attempt consumes budget. |
| Major (content) | `src/components/visualizers/mlai/data/cheatsheet.ts:263-270` | PSI recipe dropped live values outside the reference quantile range (`np.histogram` ignores out-of-range values), understating drift for shifted tails. | Set outer histogram edges to `-inf/+inf` so out-of-range live values land in the edge bins. |
| Minor (content) | `src/components/visualizers/mlai/data/depth/classical.ts:565-570` | Model B fold standard deviation/SE miscomputed as `0.00854` / `0.0038`; correct values from deviations are `0.0089` / `0.0040`. | Corrected worked example arithmetic and result text. |
| Minor (content) | `src/components/visualizers/mlai/data/depth/production.ts:375-381,392-398` | Worked example used rounded `z` values giving 56,448/arm while the code snippet used exact quantiles giving 56,512/arm; helper ignored its `alpha`/`power` parameters. | Reconciled on exact quantiles (`56,512/arm`, 113,024 total, 5.65→6 days) and made the helper compute `z` from `alpha`/`power` with `statistics.NormalDist`. |
| Minor (content) | `src/components/visualizers/mlai/data/depth/production.ts:570` | System-design latency budget counted 15 ms of “async off critical path” logging inside the 150 ms synchronous sum. | Budget now shows 115 ms core work + 35 ms queueing/headroom, with logging explicitly asynchronous. |
| Minor (content) | `src/components/visualizers/mlai/data/depth/framing.ts:55,241` | Ticket example cost sentence was incoherent; hashing note said collision probability is “around 99%” when `1 − exp(−5000)` is effectively 100%. | Rewrote ticket math (`50 missed × 18 = 900 min`); corrected hashing note to “essentially certain”. |
| Minor (content) | `src/components/visualizers/mlai/data/depth/llm.ts:584-586` | Guardrail validator called `.get()` on JSON before checking it was an object; arrays/strings caused `AttributeError`. | Added `isinstance(data, dict)` guard returning `not_object`. |
| Minor (content) | `src/components/visualizers/mlai/data/depth/classical.ts:595-605` | Nested grouped-CV snippet relied on `cross_val_score(..., groups=...)` forwarding groups into an inner `GroupKFold` inside `GridSearchCV`, which is fragile across scikit-learn versions. | Rewrote with an explicit outer `GroupKFold` loop and `search.fit(..., groups=...)`, scoring each outer fold. |
| Minor (content) | `src/components/visualizers/mlai/data/cheatsheet.ts:183-188` | Recipe labelled “all citations exist” as `faithful`, conflating citation validity with claim support. | Renamed to `citation_valid` and added separate rubric-based `judge_faithfulness(...)`. |
| Minor (UX/a11y) | `src/components/visualizers/mlai/pages/ConceptDetailPage.tsx:181` | TOC link “Failure modes” pointed to `#mlai-pitfalls` (Pitfalls section). | Pointed it at `#mlai-failure-modes`; all nine TOC targets now resolve. |
| Minor (a11y) | `ConceptsPage.tsx:95-104`, `ProblemsPage.tsx:76-85`, `FlashcardsPage.tsx:105-114` | Index progress bars had no `progressbar` semantics (only Learn had them). | Added `role="progressbar"`, labels, min/max, and `aria-valuenow`; verified by role. |
| Minor (SEO) | `scripts/generate-sitemap.mjs:57-61` | Sitemap listed `/ai/ml-ai-engineering/lab` and `/playground`, whose canonical tags point to `/labs/training` and `/labs`. | Excluded both non-canonical aliases; sitemap is now **5,112 URLs** (53 ML/AI URLs). |
| Minor (web guidelines) | Search pages | Search placeholders used ASCII `...` instead of `…`. | Replaced with typographic ellipsis on all three search inputs. |

## Informational / recommendations (not blocking)

1. **Client bundle weight**: every ML/AI route downloads the shared route chunk (~190.8 KB gzip, 622 KB raw) because all 30 deep dossiers are imported by client components. It fits the project budget (total 5,773.6 KB gzip; max chunk 1,010.4 KB vs 1,800 KB cap), but splitting server-rendered dossier content from client-side quiz/widget state would cut initial JS for home/index/labs routes.
2. **Shareable filters**: `/concepts`, `/problems`, and `/cheatsheet` keep search/filter state in `useState` only. Syncing filters to query params would make filtered views deep-linkable and back-button friendly.
3. **Footer link target height**: footer links measure 18 px high with 8 px vertical gaps. They pass SC 2.5.8 via the spacing exception, but increasing the row hit area to ≥24 px would be simpler and more comfortable on touch.
4. **Local-only console noise**: serving locally logs a 404 for `/_vercel/insights/script.js`; this is expected on non-Vercel hosts and not present in production analytics.

## Fresh verification (this audit)

- `npm run typecheck` — pass
- `npm run lint` — **0 errors**, 86 pre-existing warnings
- `npm test` — **89 files, 1,193 tests passed**
- `npm run build` — pass; `public/sitemap.xml` generated with **5,112 URLs**; aliases excluded
- `npm run bundle:check` — pass; total 5,773.6 KB gzip (20,000 KB budget), largest chunk 1,010.4 KB (1,800 KB budget)
- Playwright full suite — **476 passed (4.3m)** (includes new Escape-focus regression test; 15 ML/AI specs + 38 ML/AI axe specs)
- axe-core **all rules**, 55 routes × dark/light — **0 violations** at 1440px
- Overflow — **0 failing routes** at 320px, 390px, 768px
- Widget fuzz — 30/30 widgets interacted with; **0 page errors, 0 NaN/Infinity/undefined**; only local Vercel analytics 404 noise
- Internal links — **62 checked, 0 broken**
- Canonical / one h1 / heading order / skip link / focus ring — pass
- Mobile menu keyboard flow — open → Tab to first link → Escape → menu removed → focus returns to toggle
- Measured placeholder contrast — 5.77:1 light, 6.94:1 dark (after fix)

## Notes

- Findings are verified against source/tests as of `f01f6da` + this working tree. No commit or push was requested for the audit fixes.
