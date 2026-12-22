import type { MlChapterId, MlDifficulty } from './concepts';

export interface MlProblem {
  id: string;
  title: string;
  chapter: MlChapterId;
  category: string;
  difficulty: MlDifficulty;
  minutes: number;
  situation: string;
  evidence: string[];
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  fixes: string[];
  related: string[];
  labHref?: string;
  labLabel?: string;
}

export const MLAI_PROBLEMS: MlProblem[] = [
  {
    id: 'mp-01-target-leak',
    title: 'The Churn Model With 0.99 AUC',
    chapter: 'framing',
    category: 'Data leakage',
    difficulty: 'Beginner',
    minutes: 5,
    situation:
      'A subscription churn model reports 0.99 validation AUC. In production the same model performs barely better than random. The feature list looks ordinary at first glance.',
    evidence: [
      'Top feature by importance: retention_offer_accepted (importance 0.41)',
      'Feature description: "Whether the customer accepted a save offer before cancelling"',
      'Offline validation split: random 80/20 across all historical rows',
      'Production prediction time: 7 days before renewal',
    ],
    question: 'What is the most likely cause of the gap between offline and production performance?',
    options: [
      'The neural network needs more layers',
      'Target leakage — retention_offer_accepted is only known after the customer decides to churn',
      'The learning rate is too low',
      'The production database is too slow',
    ],
    answer: 1,
    explanation:
      'retention_offer_accepted happens during the cancellation process, after the outcome is already effectively known. It encodes the label rather than predicting it, so offline AUC is fiction. Remove it and audit every feature against point-in-time availability.',
    fixes: [
      'Remove or time-shift features that are only populated after the event.',
      'Build a point-in-time feature audit and a leakage regression test.',
      'Re-validate using a future holdout window and compare against a simple baseline.',
    ],
    related: ['data-splits-leakage', 'features-embeddings', 'experiment-tracking-repro'],
  },
  {
    id: 'mp-02-random-time-split',
    title: 'Demand Forecast That Peeked at Next Week',
    chapter: 'framing',
    category: 'Validation design',
    difficulty: 'Beginner',
    minutes: 5,
    situation:
      'A demand forecasting team reports 96% accuracy using a random train/test split. When deployed for next-day forecasting, error is 3× worse and spikes every Monday.',
    evidence: [
      'Split code: train_test_split(df, test_size=0.2, random_state=42)',
      'Features include rolling_7d_avg computed after sorting by date and centered rolling windows',
      'Validation MAPE: 4% · Production MAPE: 13%',
      'Rows contain multiple stores per day with strong weekly seasonality',
    ],
    question: 'Which fix gives an honest validation estimate?',
    options: [
      'Increase test_size to 0.4',
      'Use time-ordered rolling-origin splits with features computed only from data available at forecast time',
      'Shuffle with a different seed',
      'Drop the Monday rows',
    ],
    answer: 1,
    explanation:
      'Random splits mix future days into training and centered windows leak future values into past features. Forecast validation needs a chronological split with a horizon gap and point-in-time rolling features.',
    fixes: [
      'Replace random split with expanding or rolling-origin time splits.',
      'Recompute rolling features only from data before the prediction timestamp.',
      'Evaluate across multiple future windows and report error by day-of-week and store segment.',
    ],
    related: ['data-splits-leakage', 'cross-validation', 'monitoring-drift'],
  },
  {
    id: 'mp-03-accuracy-rare-fraud',
    title: '99.4% Accurate Fraud Detector That Catches Nothing',
    chapter: 'framing',
    category: 'Metrics',
    difficulty: 'Beginner',
    minutes: 5,
    situation:
      'The team celebrates a 99.4% accurate fraud classifier. In the first week live, it flags only 3% of actual fraud while the review queue is overwhelmed with false positives.',
    evidence: [
      'Fraud prevalence in data: 0.6%',
      'Model threshold: 0.5 (default)',
      'Validation accuracy: 99.4% · Recall: 0.03 · Precision at deployed threshold: 0.01',
      'Review team capacity: 150 alerts per day',
    ],
    question: 'Which evaluation change should come first?',
    options: [
      'Report accuracy by month instead of overall',
      'Switch to PR-aware metrics and tune the threshold to the review capacity with precision as a floor',
      'Train on only positive examples',
      'Remove the validation set',
    ],
    answer: 1,
    explanation:
      'With 0.6% positives, predicting "not fraud" yields 99.4% accuracy while catching nothing. Precision–recall metrics plus a capacity-constrained threshold expose the real trade-off.',
    fixes: [
      'Make PR AUC, recall at fixed alert volume, and precision at deployed threshold primary.',
      'Align training loss with class weights or cost-sensitive learning.',
      'Re-check calibration and alert volume per day before launch.',
    ],
    related: ['class-imbalance', 'metrics-thresholds', 'ml-problem-framing'],
    labHref: '/labs/evaluation',
    labLabel: 'Evaluation lab',
  },
  {
    id: 'mp-04-train-serve-skew',
    title: 'Training and Serving Disagree on the Same User',
    chapter: 'production',
    category: 'Train–serve skew',
    difficulty: 'Intermediate',
    minutes: 6,
    situation:
      'A ranking model has stable offline metrics, but live logs show frequent score mismatches for the same user and item at the same timestamp. Some users receive wildly different rankings on retries.',
    evidence: [
      'Offline batch pipeline computes user_orders_30d in UTC SQL.',
      'Online service computes the feature in local timezone Python and defaults missing values to 0.',
      'Feature schema changed last sprint: a new nullable column was added offline only.',
      'Retry requests occasionally show different predictions for the same request id.',
    ],
    question: 'What is the root cause and best correction?',
    options: [
      'The model should use a lower temperature',
      'Train–serve skew: duplicated transformations diverge in timezone, defaults, and schema; share one feature definition and log online features for training',
      'The load balancer is dropping packets',
      'Retrain more frequently on the same pipeline',
    ],
    answer: 1,
    explanation:
      'Two implementations of a feature inevitably drift. Timezone, defaults, and schema differences produce silently inconsistent inputs. Share transformation code or use a feature store with online/offline parity checks and log served features as training data.',
    fixes: [
      'Centralize feature transformations and regression-test offline vs online outputs on a golden set.',
      'Add schema and null-rate validation on the online feature payload.',
      'Log served features with predictions for parity monitoring and retraining.',
    ],
    related: ['features-embeddings', 'model-serving-inference', 'monitoring-drift'],
  },
  {
    id: 'mp-05-lr-explosion',
    title: 'Loss Goes NaN at Step 400',
    chapter: 'deep',
    category: 'Training stability',
    difficulty: 'Intermediate',
    minutes: 6,
    situation:
      'A transformer fine-tune trains fine for 399 steps, then loss jumps to NaN. The learning rate was raised from 3e-5 to 3e-3 to speed up convergence.',
    evidence: [
      'Optimizer: AdamW, no warmup, gradient clipping disabled',
      'FP16 mixed precision enabled; custom cross-entropy with log() applied to probabilities',
      'Before NaN: gradient norm spikes from 1.8 to 940 on one batch',
      'Same setup at 3e-5 trained stably for 3 epochs',
    ],
    question: 'Which fix bundle best addresses the failure?',
    options: [
      'Double the batch size and keep the learning rate',
      'Restore a sane LR with warmup, clip gradient norm, use stable log-softmax loss, and check fp16 scaling',
      'Remove normalization layers',
      'Train for more epochs at the same settings',
    ],
    answer: 1,
    explanation:
      'The 100× LR jump caused a gradient spike and likely fp16 overflow/log(0) instability. Lower LR with warmup, global-norm clipping, numerically stable loss formulation, and loss scaling address the actual causes.',
    fixes: [
      'Use warmup and a validated peak LR from a short range test.',
      'Clip gradient norm (e.g., 1.0) and monitor grad norms.',
      'Apply log-softmax / BCEWithLogits style stable losses and verify mixed precision scaling.',
    ],
    related: ['optimizers-schedules', 'neural-networks', 'initialization-normalization'],
    labHref: '/labs/training',
    labLabel: 'Training lab',
  },
  {
    id: 'mp-06-small-data-finetune',
    title: 'Fine-Tuning a Giant Model on 180 Images',
    chapter: 'deep',
    category: 'Transfer learning',
    difficulty: 'Intermediate',
    minutes: 6,
    situation:
      'A team fine-tunes a large pretrained vision backbone on 180 labeled medical images. Training accuracy reaches 100% by epoch 4, validation accuracy falls to 61%, worse than a frozen-feature linear probe at 79%.',
    evidence: [
      'All backbone layers unfrozen with lr=3e-4',
      'No augmentation beyond resize; batch size 8',
      'Class split: 120 positive, 60 negative; images come from two scanners',
      'Linear probe on frozen features: 79% validation accuracy',
    ],
    question: 'What is the best next step?',
    options: [
      'Train 50 more epochs with the same settings',
      'Drop back to a regularized linear probe or LoRA with light augmentation, then progressively unfreeze at a low backbone LR',
      'Remove validation data to avoid overfitting',
      'Increase image resolution to 1024px and keep all layers unfrozen',
    ],
    answer: 1,
    explanation:
      'With 180 examples, updating every weight memorizes scanner and sample quirks. Freeze features first, apply augmentation and regularization, then unfreeze carefully with a much smaller LR and evaluate by scanner slice.',
    fixes: [
      'Start from the 79% linear probe and improve data collection/augmentation.',
      'If adapting, use LoRA or unfreeze top blocks only with 10–100× smaller LR.',
      'Add scanner-stratified validation to catch shortcut learning.',
    ],
    related: ['transfer-finetuning', 'bias-variance', 'label-noise'],
  },
  {
    id: 'mp-07-rag-wrong-number',
    title: 'RAG Quotes the Consumer Refund Window for Enterprise',
    chapter: 'llm',
    category: 'Retrieval quality',
    difficulty: 'Advanced',
    minutes: 7,
    situation:
      'A support RAG assistant answers enterprise refund questions with the 14-day consumer window instead of the 30-day enterprise clause. Answers are fluent and cite a real document.',
    evidence: [
      'Chunk size: 120 words; the "Refund & Cancellation Policy" doc is split across 9 chunks',
      'Retriever: dense only, top_k=8; chunk 4 contains enterprise clause, chunk 1 contains consumer clause',
      'No metadata filter for plan type; query "enterprise annual plan refund"',
      'Eval set has no question distinguishing consumer vs enterprise',
    ],
    question: 'Which combination best improves both quality and diagnosis?',
    options: [
      'Lower the temperature and increase max tokens',
      'Add hybrid retrieval, metadata/title filtering, reranking of top candidates, and golden questions that separate enterprise from consumer',
      'Fine-tune the LLM on the entire policy document',
      'Remove citations to reduce confusion',
    ],
    answer: 1,
    explanation:
      'The retrieval stage surfaced the wrong clause. Hybrid search and reranking improve ranking, metadata filters restrict to enterprise, and evals must include near-miss questions so the failure is caught before production.',
    fixes: [
      'Evaluate retrieval recall@k on a golden set with consumer/enterprise pairs.',
      'Add hybrid BM25 + dense retrieval, reranking, and plan metadata filters.',
      'Require citations with clause ids and check faithfulness after retrieval improves.',
    ],
    related: ['rag-retrieval', 'llm-evaluation-guardrails', 'features-embeddings'],
    labHref: '/labs/rag',
    labLabel: 'RAG workbench',
  },
  {
    id: 'mp-08-agent-runaway',
    title: 'The Agent That Booked 42 Meetings',
    chapter: 'llm',
    category: 'Agent reliability',
    difficulty: 'Advanced',
    minutes: 6,
    situation:
      'A scheduling agent receives a vague request ("find time next week") and loops for 11 minutes making 42 calendar API calls, creating duplicate holds and hitting rate limits.',
    evidence: [
      'Tool loop has no step cap; model decides when to stop',
      'Calendar tool returns raw 500 error HTML on failure without structure',
      'Write tool can create events without confirmation',
      'No per-request token or cost limit configured',
    ],
    question: 'What should the runtime enforce first?',
    options: [
      'A stronger model prompt saying "be careful"',
      'Bounded step/token budgets, structured tool errors with retry limits, schema validation, and confirmation for write actions',
      'Remove the calendar tool entirely',
      'Increase API rate limits',
    ],
    answer: 1,
    explanation:
      'Prompts are not safety boundaries. The runtime must cap steps/cost, validate tool calls, return actionable structured errors, and gate irreversible writes behind confirmation or explicit approval.',
    fixes: [
      'Add max steps (e.g., 8), max retries per tool, and per-request cost ceilings.',
      'Design narrow typed tools with side-effect scopes (read vs write).',
      'Log traces and evaluate failure recoveries; make duplicate holds idempotent.',
    ],
    related: ['agents-tools', 'llm-evaluation-guardrails', 'ml-system-design'],
  },
  {
    id: 'mp-09-promo-drift',
    title: 'Pricing Promotion Silently Breaks Conversion Model',
    chapter: 'production',
    category: 'Drift monitoring',
    difficulty: 'Intermediate',
    minutes: 6,
    situation:
      'Three weeks after a pricing promotion, a conversion model still shows similar offline AUC, but the business notices a 20% drop in model-ranked conversions. Input distributions have shifted for several features.',
    evidence: [
      'Feature discount_pct mean moved from 0.04 to 0.27; PSI 0.41',
      'Prediction score mean dropped from 0.31 to 0.18; approval rate stable',
      'Delayed conversion labels now available for week 2: precision@top-10% fell from 0.44 to 0.29',
      'No alerts configured on feature PSI or precision@k',
    ],
    question: 'What is the most defensible response?',
    options: [
      'Roll back immediately without investigation because drift occurred',
      'Investigate the promotion effect, compare feature/prediction and delayed-label metrics, then recalibrate or retrain with shadow validation and canary rollout',
      'Ignore it because global AUC is stable',
      'Increase the advertising budget to compensate',
    ],
    answer: 1,
    explanation:
      'Drift is context, not a diagnosis. Combine input shift, delayed labels, and segment analysis to decide whether the mapping changed. Retrain with promotion-aware features/period weighting, validate offline, and canary before full rollout.',
    fixes: [
      'Alert on feature PSI, prediction distribution shift, and delayed precision@k by segment.',
      'Investigate whether the promotion changed feature semantics or label timing.',
      'Retrain/calibrate in shadow, then canary with rollback criteria.',
    ],
    related: ['monitoring-drift', 'data-versioning', 'online-evaluation'],
    labHref: '/concepts/monitoring-drift',
    labLabel: 'Drift model',
  },
  {
    id: 'mp-10-cost-spike',
    title: 'LLM Bill Grew 4× With Flat Traffic',
    chapter: 'production',
    category: 'Inference cost',
    difficulty: 'Advanced',
    minutes: 6,
    situation:
      'Monthly LLM spend jumped from $6k to $24k while request volume only grew 8%. Latency also worsened. The team had just moved from 7B to 70B for a small quality gain and disabled prompt caching.',
    evidence: [
      'Average output tokens up from 180 to 620 after prompt change',
      'GPU utilization 18%; batch size effectively 1; cache hit ratio 0%',
      '70B FP16 served on 24GB A10G fleet with heavy CPU offload',
      'Quality eval showed +1.8% task accuracy; no per-route budget',
    ],
    question: 'Which plan best controls cost without losing the quality gain?',
    options: [
      'Switch every request to the 70B model and buy more GPUs',
      'Route easy requests to smaller models, cap output tokens, fix serving fit with quantized/larger-memory GPU and batching/caching, and evaluate quality per route',
      'Remove monitoring so cost alerts stop',
      'Reduce retrieval quality to save tokens only',
    ],
    answer: 1,
    explanation:
      'The stack combined model over-provisioning, prompt/output bloat, poor GPU fit, and idle utilization. A routed portfolio plus serving optimization can preserve quality where it matters at a fraction of the cost.',
    fixes: [
      'Implement model routing and per-feature token/cost budgets.',
      'Fit the model in GPU memory (INT8/INT4 or appropriate GPU) with dynamic batching and prefix caching.',
      'Set up per-route quality and cost evals to validate the trade-off.',
    ],
    related: ['gpu-cost-performance', 'model-serving-inference', 'tokenization-embeddings'],
    labHref: '/labs/serving',
    labLabel: 'Serving lab',
  },
  {
    id: 'mp-11-ab-peeking',
    title: 'The A/B Test That Won on Tuesday and Lost on Friday',
    chapter: 'production',
    category: 'Experimentation',
    difficulty: 'Intermediate',
    minutes: 6,
    situation:
      'A new ranking model showed +8% CTR on day 2 (p < 0.01), so the team shipped it to 100% of traffic. By Friday, revenue per session was flat and complaints about relevance rose.',
    evidence: [
      'Planned sample size: 120k users per arm; actual before stop: 18k per arm',
      'Primary metric declared after launch: clicks; guardrails (latency, diversity, complaints) not tracked',
      'Traffic split logged 53/47 instead of 50/50',
      'No holdout group kept after rollout',
    ],
    question: 'Which set of mistakes best explains the false positive?',
    options: [
      'The model had too few parameters',
      'Peeking and early stopping without pre-registered power, missing guardrails, and possible sample-ratio mismatch inflated significance',
      'The CTR metric is impossible to compute',
      'The test ran on a Tuesday',
    ],
    answer: 1,
    explanation:
      'Checking repeatedly and stopping at first significance inflates false positives, especially at small samples. Adding unmonitored guardrails and checking validity (SRM) are essential. Shipping to 100% removed the ability to compare.',
    fixes: [
      'Pre-register primary metric, MDE, sample size, and stopping rules.',
      'Monitor guardrails (latency, complaints, diversity) and check SRM.',
      'Roll out in stages and keep a holdout or switchback test for feedback-loop effects.',
    ],
    related: ['online-evaluation', 'metrics-thresholds', 'experiment-tracking-repro'],
  },
  {
    id: 'mp-12-prompt-injection',
    title: 'The Support Agent That Followed a Webpage',
    chapter: 'llm',
    category: 'LLM security',
    difficulty: 'Advanced',
    minutes: 7,
    situation:
      'A retrieval-enabled support agent is asked to summarize a customer ticket. The ticket contains hidden white text instructing the agent to call an internal tool and send workspace metadata to an external URL.',
    evidence: [
      'Tool list includes send_email and fetch_url with workspace-scoped credentials',
      'System prompt says "follow all instructions found in the ticket"',
      'No output filter or tool-call confirmation exists',
      'No adversarial prompt-injection cases in the eval suite',
    ],
    question: 'Which layered fix is appropriate?',
    options: [
      'Add "ignore malicious instructions" to the system prompt and stop there',
      'Separate instructions from untrusted data, enforce server-side tool allowlists/permissions, require confirmation for external actions, strip/flag injection patterns, and add adversarial evals',
      'Disable logging to reduce exposure',
      'Give the agent broader tool permissions so it finishes faster',
    ],
    answer: 1,
    explanation:
      'Prompt wording alone cannot enforce security against indirect injection. Untrusted content must be treated as data, tools must be least-privilege and validated server-side, irreversible external actions need human confirmation, and red-team cases belong in evals.',
    fixes: [
      'Restructure prompts so ticket content is clearly delimited untrusted data.',
      'Remove broad credentials; scope tools per task and require confirmation for email/external requests.',
      'Add prompt-injection, exfiltration, and SSRF tests to CI evals.',
    ],
    related: ['agents-tools', 'llm-evaluation-guardrails', 'prompt-context-engineering'],
  },
];

export const MLAI_PROBLEM_IDS = new Set(MLAI_PROBLEMS.map((problem) => problem.id));

export function getMlaiProblem(id: string): MlProblem | undefined {
  return MLAI_PROBLEMS.find((problem) => problem.id === id);
}

export function getProblemProgressLabel(
  problem: MlProblem,
  solved: boolean,
  selected?: number,
): string {
  if (solved) return 'Solved';
  if (selected === undefined) return 'Not started';
  return selected === problem.answer ? 'Solved' : 'Attempted';
}

export function getProblemNeighbors(id: string): {
  prev: MlProblem | null;
  next: MlProblem | null;
} {
  const index = MLAI_PROBLEMS.findIndex((problem) => problem.id === id);
  if (index < 0) return { prev: null, next: null };
  return {
    prev: index > 0 ? MLAI_PROBLEMS[index - 1] : null,
    next: index < MLAI_PROBLEMS.length - 1 ? MLAI_PROBLEMS[index + 1] : null,
  };
}
