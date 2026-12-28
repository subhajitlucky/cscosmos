export interface MlaiCheatGroup {
  id: string;
  title: string;
  subtitle: string;
}

export interface MlaiCheat {
  id: string;
  group: string;
  title: string;
  when: string;
  language: string;
  code: string;
  note: string;
}

export const MLAI_CHEAT_GROUPS: MlaiCheatGroup[] = [
  {
    id: 'training',
    title: 'Training & Data',
    subtitle: 'Leakage-free splits, reproducible training, and debugging loops.',
  },
  {
    id: 'evaluation',
    title: 'Evaluation & Metrics',
    subtitle: 'Thresholds, calibration, residual analysis, and honest validation.',
  },
  {
    id: 'llm',
    title: 'LLM, RAG & Agents',
    subtitle: 'Prompt contracts, grounded retrieval, adapters, and bounded tools.',
  },
  {
    id: 'ops',
    title: 'Serving & MLOps',
    subtitle: 'Inference serving, drift checks, cost, and rollout.',
  },
];

export const MLAI_CHEATSHEET: MlaiCheat[] = [
  {
    id: 'c-time-split',
    group: 'training',
    title: 'Time-ordered train / validation / test split',
    when: 'Any forecasting, fraud, or event data with timestamps.',
    language: 'python',
    code: `df = df.sort_values("event_time")
train = df[df["event_time"] < "2026-09-01"]
val = df[(df["event_time"] >= "2026-09-08") & (df["event_time"] < "2026-10-01")]
test = df[df["event_time"] >= "2026-10-10"]`,
    note: 'The gap between windows prevents near-future leakage through rolling features or delayed labels.',
  },
  {
    id: 'c-seed',
    group: 'training',
    title: 'Pin seeds & deterministic flags',
    when: 'Before any run you intend to compare or reproduce.',
    language: 'python',
    code: `import random, numpy as np, torch
seed = 42
random.seed(seed)
np.random.seed(seed)
torch.manual_seed(seed)
torch.cuda.manual_seed_all(seed)
torch.use_deterministic_algorithms(True, warn_only=True)`,
    note: 'Log the seed, git SHA, data snapshot, and dependency lock with the run.',
  },
  {
    id: 'c-pipeline',
    group: 'training',
    title: 'Keep preprocessing inside the CV pipeline',
    when: 'Scaling, imputing, encoding, or resampling before cross-validation.',
    language: 'python',
    code: `from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score

pipe = Pipeline([
    ("scale", StandardScaler()),
    ("clf", LogisticRegression(class_weight="balanced")),
])
scores = cross_val_score(pipe, X, y, cv=5, scoring="average_precision")
print(scores.mean(), scores.std())`,
    note: 'Every fold fits scalers on its own training portion — no leakage across folds.',
  },
  {
    id: 'c-overfit-batch',
    group: 'training',
    title: 'Tiny-batch overfit sanity test',
    when: 'A neural network loss is not moving and you need to isolate data vs optimization bugs.',
    language: 'python',
    code: `xb, yb = next(iter(train_loader))  # one small batch
for step in range(200):
    loss = loss_fn(model(xb), yb)
    opt.zero_grad(); loss.backward(); opt.step()
print("final loss:", float(loss))
# should approach ~0 on a tiny batch if model/labels/loss are wired correctly`,
    note: 'If the model cannot overfit 32 examples, the bug is not generalization.',
  },
  {
    id: 'c-lr-check',
    group: 'training',
    title: 'Learning-rate sanity checklist',
    when: 'Loss explodes, plateaus, or oscillates.',
    language: 'python',
    code: `# 1. verify lr range: 1e-5 .. 1e-2 (transformers often 1e-5..5e-5 fine-tune)
# 2. add warmup: 5% of total steps
# 3. clip grad norm: torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
# 4. log grad norm + loss at every step for first 200 steps
# 5. if fp16: prefer bf16 or enable dynamic loss scaling`,
    note: 'Loss NaN is usually LR, fp16 overflow, or an unstable loss — not the architecture.',
  },
  {
    id: 'c-class-weights',
    group: 'evaluation',
    title: 'Handle imbalance before resampling',
    when: 'Rare positives with accuracy that looks deceptively high.',
    language: 'python',
    code: `from sklearn.linear_model import LogisticRegression
from sklearn.metrics import average_precision_score, precision_recall_curve

clf = LogisticRegression(class_weight="balanced", max_iter=1000)
clf.fit(X_train, y_train)
proba = clf.predict_proba(X_val)[:, 1]
print("PR AUC:", average_precision_score(y_val, proba))
p, r, t = precision_recall_curve(y_val, proba)`,
    note: 'SMOTE/resampling only inside training folds; evaluate on the real prevalence distribution.',
  },
  {
    id: 'c-threshold',
    group: 'evaluation',
    title: 'Pick a threshold from a business constraint',
    when: 'Moving from ranking scores to deployable decisions.',
    language: 'python',
    code: `import numpy as np
from sklearn.metrics import precision_recall_curve

precision, recall, thresholds = precision_recall_curve(y_val, scores)
ok = np.where(precision[:-1] >= 0.90)[0]
best = ok[np.argmax(recall[ok])]
print(f"threshold={thresholds[best]:.3f} recall={recall[best]:.3f}")
# log this threshold with the model version`,
    note: 'Re-tune and recalibrate when base rate or score distribution shifts.',
  },
  {
    id: 'c-confusion',
    group: 'evaluation',
    title: 'Confusion matrix + slice metrics in three lines',
    when: 'Explaining errors to stakeholders or debugging a segment regression.',
    language: 'python',
    code: `from sklearn.metrics import classification_report, confusion_matrix
preds = (proba >= threshold).astype(int)
print(confusion_matrix(y_val, preds))
print(classification_report(y_val, preds, digits=3))
# repeat grouped by key segment: report(..., y_val[mask], preds[mask])`,
    note: 'Global AUC can hide a broken segment; always inspect slices that matter.',
  },
  {
    id: 'c-calibration',
    group: 'evaluation',
    title: 'Check probability calibration',
    when: 'Probabilities are used in pricing, risk, or cost calculations.',
    language: 'python',
    code: `from sklearn.calibration import calibration_curve
from sklearn.metrics import brier_score_loss

prob_true, prob_pred = calibration_curve(y_val, proba, n_bins=10)
print("Brier:", round(brier_score_loss(y_val, proba), 4))
for t, p in zip(prob_true, prob_pred):
    print(f"observed={t:.2f} predicted={p:.2f}")`,
    note: 'High AUC does not guarantee calibrated probabilities.',
  },
  {
    id: 'c-rag-eval',
    group: 'llm',
    title: 'Evaluate retrieval and grounding separately',
    when: 'Building or changing a RAG pipeline.',
    language: 'python',
    code: `retrieved = retrieve(question, top_k=5)
hits = {c.doc_id for c in retrieved}
recall_at_k = len(hits & expected_docs) / len(expected_docs)

answer = generate(question, retrieved)
citation_valid = all(citation in hits for citation in answer.citations)
faithful = judge_faithfulness(question, answer, retrieved)  # rubric-scored support check
print({"recall@5": recall_at_k, "citation_valid": citation_valid,
       "faithful": faithful, "abstained": answer.is_abstain})`,
    note: 'Track recall@k, citation validity, faithfulness, and abstention on unanswerables.',
  },
  {
    id: 'c-structured-prompt',
    group: 'llm',
    title: 'Structured output prompt with abstention',
    when: 'Any LLM call whose output feeds code or decisions.',
    language: 'python',
    code: `SCHEMA = '{"answer": string|null, "citations": string[], "confidence": "low"|"medium"|"high"}'
prompt = f"""Answer ONLY from <context>. If unsupported, answer null.
Return JSON matching {SCHEMA}.
<context>{context_with_ids}</context>
Question: {question}"""
data = json.loads(llm(prompt))  # validate schema before use`,
    note: 'Validate JSON, citations, and allowed values in application code — every time.',
  },
  {
    id: 'c-lora',
    group: 'llm',
    title: 'LoRA configuration for a first fine-tune',
    when: 'Adapting an open-weight LLM on one GPU.',
    language: 'python',
    code: `from peft import LoraConfig, get_peft_model

cfg = LoraConfig(
    r=16, lora_alpha=32, lora_dropout=0.05,
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
    task_type="CAUSAL_LM",
)
model = get_peft_model(base_model, cfg)
model.print_trainable_parameters()
# format every sample with tokenizer.apply_chat_template(...)`,
    note: 'Compare against prompt-only and RAG baselines before fine-tuning.',
  },
  {
    id: 'c-rag-chunk',
    group: 'llm',
    title: 'Chunk documents without destroying structure',
    when: 'Ingesting PDFs, Markdown, tickets, or tables into a vector store.',
    language: 'python',
    code: `def chunk(doc, size=400, overlap=60):
    words = doc.text.split()
    step = size - overlap
    for i in range(0, len(words), step):
        yield {
            "id": f"{doc.id}-{i // step}",
            "text": " ".join(words[i:i + size]),
            "source": doc.source,
            "section": doc.section,
            "updated_at": doc.updated_at,
        }
# store metadata beside the vector and filter by it at query time`,
    note: 'Keep titles, dates, and permissions as metadata; split on headings when possible.',
  },
  {
    id: 'c-vllm',
    group: 'ops',
    title: 'Serve an open model with vLLM',
    when: 'Serving an LLM with production throughput and batching.',
    language: 'bash',
    code: `vllm serve meta-llama/Llama-3.1-8B-Instruct \\
  --dtype auto \\
  --max-model-len 8192 \\
  --gpu-memory-utilization 0.90 \\
  --enable-prefix-caching \\
  --port 8000`,
    note: 'Measure p50/p95 latency and tokens/sec at real concurrency before capacity planning.',
  },
  {
    id: 'c-psi',
    group: 'ops',
    title: 'Population Stability Index for drift checks',
    when: 'Monitoring a numeric feature against a reference window.',
    language: 'python',
    code: `import numpy as np

def psi(ref, live, bins=10):
    qs = np.quantile(ref, np.linspace(0, 1, bins + 1))
    qs[0], qs[-1] = -np.inf, np.inf  # keep out-of-range live values in edge bins
    a = np.histogram(ref, bins=qs)[0] / len(ref)
    b = np.histogram(live, bins=qs)[0] / len(live)
    a = np.clip(a, 1e-4, None); b = np.clip(b, 1e-4, None)
    return float(((b - a) * np.log(b / a)).sum())

# < 0.1 stable · 0.1–0.25 investigate · > 0.25 significant shift`,
    note: 'Drift is a risk signal — correlate with delayed labels before auto-retraining.',
  },
  {
    id: 'c-serving-probe',
    group: 'ops',
    title: 'Load-test an inference endpoint',
    when: 'Before setting autoscaling or sharing a latency SLO.',
    language: 'bash',
    code: `# k6 / wrk example against OpenAI-compatible endpoint
wrk -t4 -c32 -d60s --latency \\
  -s post_payload.lua \\
  http://localhost:8000/v1/chat/completions
# record p50 / p95 / p99, throughput, error rate, and tokens/sec`,
    note: 'Measure at production-like prompt/output lengths and concurrency.',
  },
  {
    id: 'c-rollout',
    group: 'ops',
    title: 'Canary rollout with automatic rollback criteria',
    when: 'Shipping a new model version to production.',
    language: 'yaml',
    code: `rollout:
  steps: [1, 5, 25, 100]   # percent of traffic
  min_samples_per_step: 500
  guardrails:
    - p95_latency_ms <= 1200
    - error_rate <= 0.01
    - complaint_rate <= baseline + 0.002
    - business_kpi_delta >= -0.01
  rollback_on_breach: true`,
    note: 'Log model version with every request so rollback and analysis are exact.',
  },
  {
    id: 'c-data-contract',
    group: 'ops',
    title: 'Fail fast on schema or distribution breaks',
    when: 'Between ingestion and training/serving pipelines.',
    language: 'python',
    code: `assert set(required_columns) <= set(df.columns), "missing columns"
assert len(df) >= min_rows, f"only {len(df)} rows"
for col, max_null in max_null_rates.items():
    rate = df[col].isna().mean()
    assert rate <= max_null, f"{col} null rate {rate:.2%}"
assert df["event_time"].max() >= today - timedelta(days=2), "stale data"`,
    note: 'Data assertions turn silent corruption into a paged failure before bad models train.',
  },
];

export const MLAI_CHEAT_GROUP_IDS = new Set(MLAI_CHEAT_GROUPS.map((group) => group.id));
