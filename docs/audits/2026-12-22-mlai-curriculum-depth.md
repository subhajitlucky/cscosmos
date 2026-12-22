# ML/AI Engineering — curriculum depth expansion

Date: 2026-12-22
Scope: `src/components/visualizers/mlai/data/**`, `pages/ConceptDetailPage.tsx`, `pages/LearnPage.tsx`, `pages/CheatSheetPage.tsx`, `styles.css`

## Why

The original dossiers averaged roughly 550 words including code, quiz, and metadata. Each mechanism step was one or two sentences, there were no derivations, formulas, quantitative worked examples, second implementation patterns, or chapter-level technical primers. In practice the “curriculum” read as a topic outline, not a technical course.

## What changed

### 1. New depth schema & content model

`concepts.ts` now merges the 30 curated base dossiers with `MLAI_DEPTH` from `data/depth/`:

- `technical: MlDeepSection[]` — **3 deep technical sections per dossier**, each with at least two substantial paragraphs, and at least one formula per dossier.
- `formula?: { label, expression, note }` — plain-text/Unicode formulas with variable explanations (e.g., bias–variance decomposition, Gini gain, KV-cache memory, PSI, power sample size, LoRA parameter count, RRF).
- `workedExample: { title, problem, steps, result, takeaway }` — quantitative step-by-step calculation for every concept.
- `extraCode: MlCode` — a second runnable implementation pattern per dossier.
- Expanded practice: **6 key terms** (was 3), **4 pitfalls** (was 2), **3–4 failure modes** (was 2).
- Reading time updated from 7–8 min to **21–22 min** per dossier; chapter totals on `/learn` recalculate automatically.

Depth content lives in five chapter modules:

- `data/depth/framing.ts` — framing, splits/leakage, features/embeddings, label noise, imbalance, data versioning
- `data/depth/classical.ts` — linear/logistic, trees/ensembles, losses/regularization, bias–variance, metrics/thresholds, cross-validation
- `data/depth/deep.ts` — neural networks/backprop, optimizers/schedules, init/normalization, CNNs/vision, sequence/attention, transfer learning
- `data/depth/llm.ts` — tokenization/embeddings, prompt/context, RAG, LoRA/PEFT, agents/tools, LLM evals/guardrails
- `data/depth/production.ts` — experiment tracking, serving/inference, monitoring/drift, online evaluation, GPU economics, system design

Aggregator: `data/depth/index.ts` exports `MLAI_DEPTH`; `concepts.ts` throws during module load if any dossier is missing depth, preventing silent regressions.

### 2. Chapter primers on `/learn`

`MLAI_CHAPTERS` now includes:

- `primer: string[]` — two-paragraph technical introduction for each of the five chapters.
- `keyIdeas: string[]` — four technical invariants/takeaways per chapter.

`LearnPage` renders these in a bordered “Chapter primer” panel above the goal, concept list, and checkpoint for each chapter.

### 3. Dossier reading experience

`ConceptDetailPage` now renders:

- A **“In this dossier”** anchor navigation strip (Mental model, How it works, Technical deep dive, Worked example, Code, Failure modes, Key terms, Quick check, Interview) with scroll-margin offsets for the sticky header.
- **Technical deep dive** with numbered sections, readable paragraphs, formula cards, and checklist bullets.
- **Worked example** card (problem, numbered steps, result, takeaway).
- **Code artifact** and a **Second implementation pattern** block with its own copy action (`Copy example 2`, distinct accessible name).
- All new sections use semantic headings (`h2` section titles, `h3` subsections) and light/dark AA-contrast tokens.
- Scrollable code blocks are keyboard-focusable (`tabIndex={0}`) to satisfy `scrollable-region-focusable` on long code lines.

Styling added in `styles.css`: dossier TOC, deep-dive typography, formula cards, worked-example card, chapter primer grid, scroll-margin anchors, and preserved flat/Gradient Desk v2 visual language (no gradients, sharp corners, hairline rules).

### 4. Quality-gate tests

`data/mlai.test.ts` adds a dedicated test (now 16 tests in the suite) enforcing for all 30 dossiers:

- exact 1:1 coverage of `MLAI_DEPTH` keys vs `CONCEPTS` ids
- ≥3 technical sections; ≥2 paragraphs each; paragraph length > 140 chars
- at least one formula per concept with non-trivial label/expression/note
- worked example with problem, ≥3 steps, result, takeaway
- `extraCode` length > 80 chars
- ≥4 pitfalls, ≥3 failure modes, ≥6 key terms, reading time > 15 min
- each chapter has ≥2 primer paragraphs (> 120 chars each) and ≥4 key ideas

## Verification

- `npm run typecheck` — pass
- `npm run lint` — 0 errors, 86 pre-existing warnings
- `npm test` — **89 files, 1,193 tests passed**
- `npm run build` — pass; sitemap 5,114 URLs
- `npm run bundle:check` — pass; total JS 5,773.0 KB gzip (budget 20,000 KB), largest chunk 1,010.4 KB (budget 1,800 KB)
- Full Playwright suite — **475 passed (3.8m)**
- All 55 routes × dark/light axe scan — **0 serious/critical violations**
- Overflow scan — **0 failures at 320px, 390px, and 768px**
- Visual review — dossier top/TOC, technical deep dive, formula card, worked example, second code block, chapter primer, and mobile deep-dive screenshots in dark/light

## Notes

- All changes are uncommitted on top of `4222359`; no commit/push requested yet.
- No new runtime dependencies were added; depth content is statically typed data shipped in the existing client bundles within the existing JS budget.
