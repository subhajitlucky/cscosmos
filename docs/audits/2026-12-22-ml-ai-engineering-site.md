# ML/AI Engineering — first flagship topic site

Date: 2026-12-22
Canonical URL: `/ai/ml-ai-engineering` (topic slug `ml-ai-engineering`, engine dir `src/components/visualizers/mlai`)
Route: `src/app/ml-ai-engineering/[[...slug]]/page.tsx` (canonical `/ai/...` rewrite via `engineRoutes`; direct engine URLs 308 to canonical)

## Goal

Build the first complete ML/AI engineering site in CSCosmos — not a landing page or a thin course index, but a subject-native learning desk with a distinct identity, deep curriculum, real interactive math, honest simulations, incident diagnosis, recall, and recipes.

## Theme — **Gradient Desk / training-run observatory**

Registered in `docs/TOPIC_THEME_REGISTRY.md` as its own AI identity.

> **Frontend rework (2026-12-22):** the visual system was rebuilt around the carbon/mineral-paper palette, Bricolage Grotesque + JetBrains Mono, editorial ledgers, and crisp instrument previews. See `docs/audits/2026-12-22-mlai-frontend-rework.md` for the current implementation; the original build record below is preserved as history.
>
> **Curriculum depth expansion (2026-12-22):** every dossier now includes a three-section technical deep dive with formulas, a quantitative worked example, a second implementation pattern, 6 key terms, 4 pitfalls and 3–4 failure modes; each chapter has a primer and key ideas. See `docs/audits/2026-12-22-mlai-curriculum-depth.md`.

- Palette (original build): aubergine ink `#0c0813` / cool chalk-lilac `#f4f0f8`; replaced in the rework by carbon ink `#0b0e11` / cool mineral paper `#eef1ed`, persimmon signal `#b43c0d` light · `#ff6a3d` dark, arctic teal `#0b7479` light · `#5ad8d2` dark, with green/amber/crimson status roles. Solid accents only — no color gradients.
- Typography (current): **Bricolage Grotesque** display + **IBM Plex Sans** body + **JetBrains Mono** data/code.
- Signature UI: run-strip header with 4-color signal bar beneath the CSCosmos EngineWayfinder, split hero with a **live linear-regression gradient-descent instrument** (real MSE gradients, 18 deterministic points, LR presets including divergence at lr 1.4, loss trace), graph-paper panels, square-ish instrument cards, monospace metrics.
- Scoped CSS only: `src/components/visualizers/mlai/styles.css` under `.mlai-root`.

## Curriculum & content

- `data/concepts.ts`: **30 dossiers across 5 chapters of 6**, each with mental model, why-it-matters, 4-step mechanism, runnable code artifact, 2 pitfalls, 2 failure mode → cause → fix entries, 3 key terms, 4-option quiz + explanation, interview Q&A, 3 related dossiers, a lab reference, and a widget key.
  - 01 Framing, Data & Labels (6)
  - 02 Models, Losses & Evaluation (6)
  - 03 Deep Learning & Representation (6)
  - 04 LLM & Generative AI Engineering (6)
  - 05 Production ML & MLOps (6)
- Chapter checkpoints with wrong/right feedback in `MLAI_CHAPTERS`.
- `data/problems.ts`: **12 incident files** with evidence transcripts, 4-option diagnosis, explanation, fix playbook, related dossiers, and optional lab link.
- `data/flashcards.ts`: **18 recall cards** across Data / Evaluation / Deep Learning / LLM / Production.
- `data/cheatsheet.ts`: **18 copy-ready recipes** in 4 groups (Training & Data, Evaluation & Metrics, LLM/RAG/Agents, Serving & MLOps).

## Real local labs (no LLM/network calls)

1. **Training Run** (`/labs/training`, also `/lab`) — a real 2-layer neural network (2 → hidden → 1, tanh/ReLU, BCE loss, full-batch backprop, L2) trained in the browser on seeded 2D datasets (clusters, concentric rings, XOR, spirals). Canvas decision surface, live loss curve, epoch/loss/accuracy metrics, learning-rate presets including an unstable 8.0, +10 epoch stepping, pause, reset. Pure math lives in `lib/mlMath.ts` and is unit tested.
2. **Evaluation & Threshold Lab** (`/labs/evaluation`) — seeded binary scores for balanced / rare-fraud / noisy scenarios; threshold slider, precision/recall/F1/accuracy/alert rate, confusion matrix, real ROC and PR curves with AUC, and business presets (max F1, precision ≥ 90%, alert budget ≤ 20%).
3. **RAG Workbench** (`/labs/rag`) — 10-document fictional Northstar Cloud handbook, local chunking (24/42/64 words), signed-hash TF-IDF embeddings, cosine + keyword hybrid scoring, optional rerank boost, ranked chunks with semantic/keyword/score breakdowns, extractive grounded draft with citations, token estimate, and honest abstention messaging. Clearly labeled as retrieval + extractive preview (no fake LLM synthesis).
4. **Serving & GPU Cost Lab** (`/labs/serving`) — transparent planning model across T4/A10G/L40S/H100, 1.5B–70B, FP16/INT8/INT4, batch size 1–32, cache hit 0–80%: VRAM fit/OOM, p95 latency, throughput, effective tokens/s, cost per 1M tokens, SLO checks, and profile presets. Explicitly labeled as a planning model to validate with load tests.

## Surfaces

- **Home** — split hero with real gradient-descent hero; 5-chapter route; lab bench cards; incident preview; recall/recipe cards; CTA.
- **Guided path** (`/learn`) — 5 chapters, 30 rows, local review log, progress bar, continue CTA, chapter checkpoints persisted to `mlai_progress`.
- **Curriculum** (`/concepts`) — search across titles/summaries/tags/chapters, chapter and difficulty filters, reviewed state, 30 cards, empty state.
- **Dossier** (`/concepts/[id]`) — mental model, mechanism steps, copyable code, pitfalls/failure modes, key terms, quick-check quiz, interview disclosure, sticky interactive instrument (30 widget kinds across `DataWidgets`, `ModelWidgets`, `DeepWidgets`, `LlmWidgets`, `OpsWidgets`), progress, practice link, related dossiers, prev/next.
- **Labs hub** (`/labs`) and individual lab pages under `/labs/[lab]`.
- **Incident desk** (`/problems`, `/problems/[id]`) — 12 case files with local attempted/solved state (`mlai_problem_progress`).
- **Recall** (`/flashcards`) — keyboard-flippable cards, category filter, shuffle, known tracking (`mlai_flashcard_progress`).
- **Recipes** (`/cheatsheet`) — search/group filters, copy buttons.
- Single `<main>` and `<h1>`; sticky nav offset below the site wayfinder; mobile drawer with Escape close; theme toggle via shared Lumen theme context.

## Wiring

- `src/data/topics.ts` — new active flagship topic “ML/AI Engineering” (`ml-ai-engineering`) at the top of the AI section.
- `src/data/engine-routes.ts` — `{ domain: 'ai', topicSlug: 'ml-ai-engineering', engineDir: 'mlai' }`.
- `src/data/topic-meta.ts` — difficulty/minutes/tags/prerequisites/related override (valid catalog slugs).
- `src/data/role-roadmaps.ts` — added to AI stage 1.
- `src/components/LayoutWrapper.tsx` + `src/lib/portfolio.ts` — self-contained subsite and reserved handle.
- `src/app/api/search-index/route.ts` — hubs, 30 concepts, 12 incidents added.
- `src/app/atlas/page.tsx` + `e2e/advanced.spec.ts` — atlas count updated from 252 to 253 modules after the new active topic.
- `next.config.ts` did not need manual changes: `engineRoutes` derives canonical rewrite `/ai/ml-ai-engineering` → `/ml-ai-engineering` and 308 redirect back to canonical.

## Verification

- `npm run typecheck` — pass
- `npm run lint` — **0 errors**, 86 pre-existing warnings
- `npm test` — **89 files, 1,192 tests passed** (new 15-test suite covering curriculum, problems, recipes, flashcards, linear descent, neural training, metrics/curves, RAG retrieval/abstention, serving model, progress helpers)
- `npm run build` — pass; sitemap **5,114 URLs** (+55 canonical ML/AI routes); `.cscosmos-route-manifest/engine-ml-ai-engineering.json` records **55 routes**
- `npm run bundle:check` — pass (largest chunk 1,010.4 KB gzip under 1,800 KB budget; total JS 5,686.4 KB under 20,000 KB budget)
- `e2e/mlai.spec.ts` — **14 passed**: all 55 routes at 390px with one main/h1 and no overflow; engine-path redirects; hero descent; guided path; library; dossier widget/copy/quiz/review persistence; training lab; evaluation lab; RAG lab; serving lab; incident file; flashcards; recipes; mobile nav/theme.
- `e2e/accessibility.spec.ts -g mlai` — **38 passed** (19 representative routes × dark/light axe)
- Full Playwright suite — **475 passed (3.7m)** including all prior topics and the two new ML/AI specs.
- Additional local scan of all **55 routes × dark/light**: zero serious/critical axe violations; zero horizontal overflow at 390px.
- Screenshots reviewed in dark/light desktop and 390px mobile for home, learn, concepts, dossier, labs, training/evaluation/RAG/serving labs, incident, flashcards, and recipes.

## Notes

- All changes are **uncommitted**; no commit or push was made.
- Previous CloudCosmos working-tree changes from 2026-12-21 remain uncommitted alongside this work.
- No secrets, auth, billing, or GCP configuration were touched.
