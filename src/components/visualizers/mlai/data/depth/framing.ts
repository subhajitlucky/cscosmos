import type { MlDepthContent } from '../concepts';

export const framingDepth: Record<string, MlDepthContent> = {
  'ml-problem-framing': {
    technical: [
      {
        title: 'From a business decision to an optimization target',
        paragraphs: [
          'Start with the action that changes after the score arrives: route a ticket, block a transaction, send equipment for inspection, rank a feed. Write the action, actor, timing, and capacity limit in one sentence. The model score is only useful through that action, so the operating point — how many alerts the team can review or what false-positive rate the product can tolerate — is part of the problem definition, not a post-processing detail.',
          'Once the action is fixed, enumerate the two errors and their costs. A false positive may consume review capacity or annoy a customer; a false negative may lose revenue or miss a safety event. Those asymmetries determine the metric, threshold, and whether the task is ranking, calibrated probability estimation, or classification. If no decision changes with better predictions, ML is the wrong intervention.',
        ],
        formula: {
          label: 'Expected cost at threshold t',
          expression: 'E[cost(t)] = C_FP · FP(t) + C_FN · FN(t) + C_review · alerts(t)',
          note: 'Choose t to minimize expected cost (or maximize value) subject to capacity such as alerts(t) ≤ review_capacity. C_FP, C_FN, and C_review are per-event business costs.',
        },
        checklist: [
          'Decision, actor, and action are written in one sentence.',
          'Error costs and review/alert capacity are quantified with the business owner.',
          'The success metric is defined at the operating point, not only as a global average.',
        ],
      },
      {
        title: 'Targets, label windows, and availability at prediction time',
        paragraphs: [
          'Define the prediction unit (user, session, order, device), the prediction timestamp t_pred, the feature cutoff, and the label window [t_pred, t_pred + Δ]. The label window must be long enough for the outcome to mature and short enough to train on recent behavior. For example, a churn label observed 30 days after a renewal date requires waiting 30 days before that example can enter training; otherwise the most recent data is silently biased toward easy negatives.',
          'For every feature, ask whether it is knowable at t_pred with the latency available in production. Features computed from future events, post-outcome notes, or delayed warehouse loads create target leakage. Label collection itself is a product process: positive definitions, edge cases, and censoring (customers who cancel before the window ends) need explicit rules before data collection starts.',
        ],
        formula: {
          label: 'Label availability constraint',
          expression: 't_pred + Δ_label ≤ t_now  and  feature_time ≤ t_pred - latency_budget',
          note: 'Δ_label is the outcome maturation window. Features must be materialized and queryable before the request deadline; anything later cannot be used at inference.',
        },
      },
      {
        title: 'Baselines, capacity, and a metric contract',
        paragraphs: [
          'Every model competes with a baseline: a keyword rule, the current manual process, popularity ranking, or a simple logistic regression. Measure the baseline on the same split, at the same operating point, with the same costs. A model that improves AUC but loses at the review capacity or latency budget is not an improvement. The baseline also catches data bugs: if a complex model barely beats a rule, inspect labels and leakage before tuning hyperparameters.',
          'Write a metric contract with one primary metric, guardrails, and a decision rule. For capacity-constrained review, precision@k or recall at a fixed precision are often more honest than global ROC-AUC. Add guardrails for latency, fairness across segments, calibration, and cost. Finally, define what online evidence will count as success and what triggers rollback; this turns the offline score into a testable hypothesis.',
        ],
        formula: {
          label: 'Recall ceiling from review capacity',
          expression: 'max recall = min(1, review_capacity / (daily_volume · prevalence))',
          note: 'If a team can review 200 items/day and 300 true positive cases arrive per day, recall cannot exceed 66.7% even with a perfect ranker. Set expectations and thresholds accordingly.',
        },
      },
    ],
    workedExample: {
      title: 'Framing a support-ticket router',
      problem:
        'A support desk receives 2,000 tickets per day. About 300 should go to the billing queue. A keyword router gets 61% macro-F1. The billing team can review 250 routed tickets per day. Routing a billing ticket to the wrong queue costs about 18 minutes of rework; sending a non-billing ticket to billing wastes 6 minutes of review.',
      steps: [
        'Prediction unit is one ticket at arrival; features must be available within 150 ms; label is "agent changed queue to billing within 24 hours".',
        'Capacity is 250 / 2,000 = 12.5% of tickets. With 300 true billing tickets per day, the maximum achievable recall is 250 / 300 = 83.3% even if every billing ticket is ranked above every non-billing ticket.',
        'If all 250 reviewed tickets were true billing cases, 50 of the 300 daily billing tickets would still be missed, costing 50 × 18 = 900 rework minutes; every non-billing alert adds 6 wasted review minutes. Compare thresholds by total minutes, not accuracy.',
        'Set primary metric: precision at alert volume 250 or recall at precision >= 0.80; guardrail: p95 scoring latency < 150 ms and per-language recall not below the baseline.',
        'Define baseline: 61% F1 keyword router. A model must beat it at the same volume before a shadow test is proposed.',
      ],
      result:
        'The team moves from "improve routing accuracy" to a testable contract: rank tickets by P(billing), inspect the top 250 per day, maximize billing recall at >= 80% precision, and keep each language slice above the rule baseline.',
      takeaway:
        'Framing converts an open-ended request into a measurable operating-point problem, exposing capacity limits before a model is trained.',
    },
    extraCode: {
      label: 'Choose an operating threshold by business cost and capacity',
      language: 'python',
      code: `import numpy as np

# y: 0/1 labels, p: predicted P(billing), review_cap: max alerts per batch
# cost_fn: rework minutes for missed billing, cost_fp: review minutes wasted
rows = []
for t in np.linspace(0.01, 0.99, 99):
    alert = p >= t
    tp = int((alert & (y == 1)).sum())
    fp = int((alert & (y == 0)).sum())
    fn = int(((~alert) & (y == 1)).sum())
    total_cost = cost_fn * fn + cost_fp * fp
    rows.append((t, tp, fp, fn, total_cost, alert.mean()))

feasible = [r for r in rows if r[5] <= review_cap]
best = min(feasible, key=lambda r: r[4])
print(f"threshold={best[0]:.2f} recalls={best[1]}/{best[1]+best[3]} cost={best[4]} min")`,
    },
    extraTerms: [
      { term: 'Decision threshold', definition: 'The score cutoff at which predictions become actions; it trades false positives against false negatives.' },
      { term: 'Cost matrix', definition: 'A table assigning business cost to each combination of prediction and true outcome.' },
      { term: 'Prediction unit', definition: 'The entity or event scored for a single decision, such as one ticket, user, or transaction.' },
    ],
    extraPitfalls: [
      'Choosing AUC-ROC as the only success metric when the product can act on only a fixed daily volume.',
      'Ignoring label maturation delay and accidentally training on recent examples whose outcomes are not known yet.',
    ],
    extraFailureModes: [
      {
        symptom: 'Model looks strong offline but the operations team says it is unusable',
        cause: 'No decision contract: outputs arrive after the action window or in a format the workflow cannot consume.',
        fix: 'Map the score to the actual queue, threshold, and timing; test with the operating team in a shadow run before launch.',
      },
    ],
  },

  'data-splits-leakage': {
    technical: [
      {
        title: 'The three leakage channels',
        paragraphs: [
          'Target leakage occurs when a feature encodes information that is only available after the label is known — a cancellation flag, a refund record, or an agent note written after a decision. Train–test contamination occurs when preprocessing that learns statistics (scaling, imputation, target encoding, feature selection, augmentation, or hyperparameter tuning) sees the validation or test data. Temporal and group leakage occur when correlated observations are split across sets: rows from the same user, device, merchant, or day can let the model memorize identity instead of generalizing.',
          'Leakage is dangerous because it improves the offline metric in a seductive way. The score rises, the model appears to solve the task, and the failure appears only after deployment when future information is unavailable. The defense is procedural, not just algorithmic: impose point-in-time feature definitions, split before any fitting, and test whether the model can identify the holdout split from its features.',
        ],
        formula: {
          label: 'Point-in-time feature constraint',
          expression: 'feature_value(x, t_pred) = value computed from events with event_time ≤ t_pred - processing_lag',
          note: 'If any feature requires a later timestamp or a post-outcome table, it is unavailable at serving and must be excluded or rebuilt as an as-of join.',
        },
        checklist: [
          'Every feature has a documented source table, join key, timestamp, and maximum allowed lag.',
          'All transforms are fit on the training fold only inside a pipeline.',
          'Correlated entities (user, device, merchant) never span train and validation.',
        ],
      },
      {
        title: 'Split geometry that mimics deployment',
        paragraphs: [
          'For independent rows, stratified random splits preserve class prevalence. When rows share an entity, use GroupShuffleSplit or GroupKFold by that entity; when the model predicts the future, use time-ordered splits with a gap that covers label maturation and feature lag. Rolling-origin evaluation trains on data up to T, validates on the next window, then steps forward and repeats, producing a distribution of scores instead of one lucky split.',
          'Group and time constraints can interact: a user appearing in both train and validation is group leakage even inside a time split. For recommendation and fraud systems, test cold-start users separately and report metrics by slice (new vs returning, head vs tail). Purged and embargoed folds are useful when labels or features overlap across time windows; the purge removes training observations whose label windows overlap validation labels, and the embargo leaves a buffer after validation to prevent serial correlation from leaking.',
        ],
        formula: {
          label: 'Walk-forward split with a gap',
          expression: 'train: t ≤ T - h - g;  validation: T - h < t ≤ T;  next fold T ← T + step',
          note: 'h is the label horizon and g is an embargo gap. Stepping the window forward gives out-of-time validation that tracks retraining cadence.',
        },
      },
      {
        title: 'Pipeline discipline and leakage audits',
        paragraphs: [
          'Build a single preprocessing pipeline: imputer, scaler, encoder, feature selector, and model are fit together on the training fold. Fit on train, transform validation and test with frozen parameters. SMOTE, augmentation, and pseudo-labeling also belong after the split, and synthetic samples must not be created from validation rows. For grouped data, pass the group vector to cross-validation so every fold respects entity boundaries.',
          'Add automated checks that would fail a model review: an adversarial validation classifier that tries to distinguish train from validation (AUC near 0.5 is good; far above 0.5 signals distribution mismatch or a split artifact), a single-feature AUC screen for suspicious features, and a feature-timestamp audit that confirms every join uses t_pred. Track leakage tests as regression tests because a seemingly innocent feature addition can silently reintroduce the bug.',
        ],
        formula: {
          label: 'Adversarial validation diagnostic',
          expression: 'AUC_adv = P(score(train) > score(validation));  0.5 = indistinguishable, > 0.8 = investigate',
          note: 'A high adversarial AUC is not automatically bad (real temporal drift also raises it), but it should be explained before trusting the validation score.',
        },
      },
    ],
    workedExample: {
      title: 'Random split vs time split on a churn model',
      problem:
        'A subscription churn model reports 0.98 validation AUC with a random 80/20 split. In production it performs near random. The dataset has 18 months of events, a retention_offer_accepted feature, and multiple rows per customer.',
      steps: [
        'Compare the event timestamps in train and validation: the random split puts later events in train and earlier events in validation, so the model can learn from future behavior patterns.',
        'Inspect feature importance: retention_offer_accepted is recorded only after a customer decides to cancel or stay, so it is target leakage; remove it and build the feature as "offer shown" at t_pred instead.',
        'Replace the random split with a time split: train on months 1–12, validate on months 13–14 with a 30-day label gap, and test on months 15–18. Group by customer so no customer spans sets.',
        'Fit the imputer and scaler inside the training window only; compute rolling features with as-of joins at the prediction date.',
        'Run adversarial validation: if train/validation remain distinguishable after removing leakage, inspect seasonality and feature freshness before modeling drift.',
      ],
      result:
        'Validation AUC drops from 0.98 to a believable 0.71, but the time-split estimate is close to the first month of shadow deployment (0.69). The team catches the leakage before shipping and now tracks a reproducible validation window.',
      takeaway:
        'A dramatic offline score is a reason to audit timestamps and split geometry, not a reason to celebrate.',
    },
    extraCode: {
      label: 'Grouped and time-aware validation in scikit-learn',
      language: 'python',
      code: `from sklearn.model_selection import GroupKFold, TimeSeriesSplit
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

# Entity-safe CV: every group stays in one fold
cv = GroupKFold(n_splits=5)
scores = []
for tr, va in cv.split(X, y, groups=user_id):
    pipe = make_pipeline(StandardScaler(), LogisticRegression())
    pipe.fit(X.iloc[tr], y.iloc[tr])
    scores.append(pipe.score(X.iloc[va], y.iloc[va]))

# Time-ordered CV: always train on the past, validate on the future
time_cv = TimeSeriesSplit(n_splits=4, gap=2)
for tr, va in time_cv.split(X_sorted):
    assert X_sorted["event_time"].iloc[tr].max() < X_sorted["event_time"].iloc[va].min()`,
    },
    extraTerms: [
      { term: 'Target leakage', definition: 'A feature that contains information about the label which is unavailable when the prediction is made.' },
      { term: 'Group leakage', definition: 'Rows from the same correlated entity appear in both training and validation splits.' },
      { term: 'Adversarial validation', definition: 'Training a classifier to separate train from validation to detect split artifacts or covariate shift.' },
    ],
    extraPitfalls: [
      'Fitting a scaler, vectorizer, or target encoder on train + validation before splitting the model.',
      'Shuffling time-series rows because "the model should not care about order".',
    ],
    extraFailureModes: [
      {
        symptom: 'Validation score is excellent but live predictions are much worse for new users',
        cause: 'Group leakage: the random split lets the model memorize returning-user behavior while cold-start users are underrepresented.',
        fix: 'Group splits by user and evaluate cold-start and returning-user slices separately; add user-level feature freshness checks.',
      },
    ],
  },

  'features-embeddings': {
    technical: [
      {
        title: 'Numeric and categorical representations',
        paragraphs: [
          'Features are where domain knowledge becomes a measurable signal. Numeric transforms should reflect the model family: linear and neural models are sensitive to scale, skew, and outliers, so use standardization, log transforms for counts or heavy tails, clipping, and missingness indicators. Tree models are invariant to monotone scaling but still benefit from meaningful thresholds, ratios, time-since-event features, and explicit missing-value handling.',
          'For categorical variables, one-hot encoding is appropriate for low-cardinality fields; frequency encoding or hashing handles medium cardinality; learned embeddings are better for high-cardinality IDs with similarity structure. Target encoding uses the label and therefore must be computed out-of-fold with smoothing. A useful formula is smoothed target encoding: category mean blended with the global prior, weighted by count, which prevents rare categories from inheriting noisy labels.',
        ],
        formula: {
          label: 'Smoothed target encoding',
          expression: 'enc(c) = (n_c · mean_c + m · prior) / (n_c + m)',
          note: 'n_c is the category count in the training fold, mean_c its historical label rate, prior the global label rate, and m a smoothing strength. Compute it out-of-fold to avoid leakage.',
        },
      },
      {
        title: 'Embeddings as learned geometry',
        paragraphs: [
          'An embedding maps sparse IDs or tokens into dense vectors so that similar entities have large dot products or small cosine distances. For recommendations, co-occurrence or sequence objectives (matrix factorization, skip-gram, two-tower networks) learn vectors where items or categories used together cluster. For tabular data, embeddings compress high-cardinality categorical fields into a small number of parameters and let rare categories share statistical strength through optimization.',
          'The distance metric matters: dot products encode magnitude as well as direction, while cosine normalizes vector length. Normalize vectors when only semantic direction should matter, and be careful with popularity bias in co-occurrence embeddings. Embedding tables can dominate parameter count: a 500,000-item catalog at 64 dimensions is 32 million floats (128 MB at 32-bit precision) before optimizer state. Hashing or reducing dimensions is sometimes necessary, and versioning embeddings with their training data is part of reproducibility.',
        ],
        formula: {
          label: 'Cosine similarity',
          expression: 'cos(u, v) = (u · v) / (||u||₂ ||v||₂) = Σᵢ uᵢvᵢ / (sqrt(Σᵢuᵢ²) · sqrt(Σᵢvᵢ²))',
          note: 'Cosine ignores vector magnitude. For learned embeddings, evaluate retrieval/nearest-neighbor quality and downstream metric separately from training loss.',
        },
        checklist: [
          'Normalize only when magnitude is not meaningful; keep dot-product semantics otherwise.',
          'Track embedding table size and include it in latency/memory budgets.',
          'Version the corpus, objective, and training date used to produce embeddings.',
        ],
      },
      {
        title: 'Feature pipelines and train–serve consistency',
        paragraphs: [
          'The same feature definition must produce identical values offline and online. In practice, offline pipelines run batch SQL over historical tables while online services call APIs or key-value stores, and subtle differences (timezone boundaries, window inclusivity, null defaults, rounding) create train–serve skew. A feature store or shared transformation library reduces duplication; when an acceptable feature store is unavailable, log the online feature vector at serving time and reuse it for training and batch audits.',
          'Aggregation windows must be anchored at t_pred: "orders in the last 30 days" means a 30-day window ending at the prediction timestamp, not the calendar month end. For high-cardinality categories, hashing controls dimensionality but introduces collisions; estimate collision risk with the birthday bound and monitor rare categories at serving time. Feature drift, missingness spikes, and out-of-range values should alert before model metrics degrade.',
        ],
        formula: {
          label: 'Hashing collision approximation',
          expression: 'P(collision) ≈ 1 - exp(-n² / (2m))',
          note: 'n distinct feature keys hashed into m buckets. With n=100k and m=1M buckets, the birthday approximation gives λ=5,000, so a collision is essentially certain (1 − e⁻⁵⁰⁰⁰); for per-row hashing with small key sets, collisions are much lower but still worth monitoring.',
        },
      },
    ],
    workedExample: {
      title: 'Choosing an embedding size for a marketplace catalog',
      problem:
        'A marketplace has 500,000 sellers and wants seller embeddings for a ranking model. One-hot encoding creates a sparse vector with 500k columns; a dense embedding at dimension 64 is proposed. The serving budget allows 256 MB for the embedding table and the team wants to know how much memory the table uses at inference (float32) and whether hash collisions would be a problem if they reduced it to 64k dimensions.',
      steps: [
        'Float32 memory for 500,000 × 64 = 32,000,000 floats; 32M × 4 bytes = 128 MB. That fits the 256 MB budget before optimizer state (training can be 2–3× larger).',
        'If each seller is stored in a 500k-sized one-hot sparse matrix, the feature itself is sparse, but the input lookup table is what costs memory; a smaller embedding dimension (e.g., 32) halves it to 64 MB with a possible accuracy tradeoff.',
        'If hashing into 64k buckets (m=65,536) instead of 500k IDs, approximate collision probability across all pairs is ~1 - exp(-(500,000²)/(2*65,536)) ≈ 1 — collisions are guaranteed across the catalog; per-row bucket assignment would overwrite seller identities.',
        'Better levers: use frequency thresholds to map rare sellers to an OOV embedding, reduce dimension for low-frequency sellers only, or store int8 quantized embeddings at serving and keep float32 for training.',
        'Evaluate retrieval and ranking metrics for d ∈ {16, 32, 64, 128} on a validation slice; pick the smallest dimension that keeps NDCG/recall within the agreed tolerance.',
      ],
      result:
        'The 64-dimensional float32 table fits in 128 MB, int8 serving weights reduce to 32 MB, and hashing was rejected for per-seller identity. The team versions the embedding table alongside the feature pipeline.',
      takeaway:
        'Embedding decisions are both modeling and capacity decisions; always compute the memory footprint and collision behavior before deploying.',
    },
    extraCode: {
      label: 'Out-of-fold smoothed target encoding',
      language: 'python',
      code: `import pandas as pd
import numpy as np

def target_encode_oof(series, y, m=20.0, n_splits=5, seed=42):
    series = series.reset_index(drop=True)
    y = pd.Series(y).reset_index(drop=True)
    prior = y.mean()
    rng = np.random.default_rng(seed)
    folds = np.arange(len(series)) % n_splits
    rng.shuffle(folds)
    out = pd.Series(index=series.index, dtype=float)
    for fold in range(n_splits):
        tr, va = folds != fold, folds == fold
        stats = y[tr].groupby(series[tr]).agg(["mean", "count"])
        enc = (stats["count"] * stats["mean"] + m * prior) / (stats["count"] + m)
        out.loc[va] = series.loc[va].map(enc).fillna(prior)
    return out`,
    },
    extraTerms: [
      { term: 'Feature hashing', definition: 'Mapping arbitrary keys to a fixed-size index space, trading collisions for bounded memory.' },
      { term: 'Train–serve skew', definition: 'Mismatch between feature computation in offline training pipelines and online serving.' },
      { term: 'Out-of-fold encoding', definition: 'Computing label-based transforms using only folds that exclude the current row.' },
    ],
    extraPitfalls: [
      'Encoding categories with target statistics on the full training set before splitting.',
      'Using raw timestamps or IDs as numeric features without checking whether the model can overfit them.',
    ],
    extraFailureModes: [
      {
        symptom: 'A feature is predictive offline but its online value frequently times out',
        cause: 'The feature requires joining multiple historical tables synchronously on the request path.',
        fix: 'Precompute and cache features by entity key, or move the feature to an asynchronous path and remove it from the synchronous scoring contract.',
      },
    ],
  },

  'label-noise': {
    technical: [
      {
        title: 'Models of label noise and the performance ceiling',
        paragraphs: [
          'Label noise is the difference between the observed label and the true target. Symmetric noise flips classes at random; asymmetric or class-dependent noise (for example, annotators missing subtle positives) changes both the optimal decision boundary and calibration. If a fraction η of labels is randomly flipped, even a perfect classifier of the true distribution sees noisy labels; the achievable accuracy on noisy data is bounded by 1 - η in the symmetric binary case, and more complex noise models require a confusion matrix between annotators and truth.',
          'Noisy labels at training time cap what the model can learn; noisy labels at evaluation time corrupt the measuring instrument. A test set with 10% wrong labels makes every comparison between models noisy and biased toward memorizing annotation artifacts. The first investment is usually a clean, audited evaluation set, followed by better training-label processes and noise-robust objectives.',
        ],
        formula: {
          label: 'Symmetric noise ceiling',
          expression: 'P(observed label correct) = 1 - η;  expected accuracy ≤ 1 - η for a perfect model',
          note: 'η is the probability that a label is flipped. With asymmetric noise, the ceiling and bias depend on per-class error rates.',
        },
      },
      {
        title: 'Annotation rubrics, agreement, and adjudication',
        paragraphs: [
          'A rubric is an interface contract for human labelers. Define each class positively, list boundary cases, specify what to do with missing evidence, and run a calibration set before scaling. Use double annotation on a random sample and compute agreement such as Cohen\'s kappa or Krippendorff\'s alpha; raw agreement overstates reliability when one class dominates. If agreement is low, improve the rubric or the task itself rather than adding more annotations.',
          'Sampling matters: annotators should not see only model-selected hard examples, and positive/negative collection should not be biased toward one annotator or source. Measure per-annotator and per-segment error rates, hold periodic gold questions, and adjudicate disagreements with a senior reviewer. For subjective targets, a majority vote of three annotators reduces independent error, but correlated annotator bias remains.',
        ],
        formula: {
          label: 'Cohen\'s kappa',
          expression: 'κ = (p_o - p_e) / (1 - p_e)',
          note: 'p_o is observed agreement and p_e is chance agreement from the marginal label frequencies. κ corrects for chance; report per-class agreement as well.',
        },
      },
      {
        title: 'Learning with noisy labels',
        paragraphs: [
          'Once noise is measured, choose an intervention proportional to its rate and structure. Small random noise can be handled by label smoothing, which trains against softened targets instead of one-hot targets. Larger or asymmetric noise calls for better clean-up: train a model with early stopping, find examples whose labels strongly disagree with out-of-fold predictions, and send the highest-confidence suspects for human review. Confident learning and noise-robust losses use the noise structure explicitly; they are not a substitute for understanding the annotation process.',
          'Separate label noise from distribution shift and feature noise. If 20% of positives are unlabeled (false negatives), downweighting suspicious positives may help recall, but treating them as true negatives harms the model. Always compare changes on the audited evaluation set and track calibration, not just accuracy, because noise-robust training often distorts predicted probabilities.',
        ],
        formula: {
          label: 'Label smoothing cross-entropy',
          expression: 'L = (1 - ε) · CE(y) + ε · (1/K) Σₖ CE(k)',
          note: 'ε controls smoothing toward a uniform distribution over K classes. It encourages less overconfidence and reduces sensitivity to some label noise.',
        },
        checklist: [
          'Audit a random sample of the validation set and measure agreement before tuning models.',
          'Report per-class precision/recall and calibration, not only aggregate accuracy.',
          'Track label-source versions when relabeling; never mix old and new rubrics without a marker.',
        ],
      },
    ],
    workedExample: {
      title: 'Three-annotator majority vote with 15% independent error',
      problem:
        'A moderation team labels each example with three annotators. Each annotator independently disagrees with the true label 15% of the time (p = 0.15) and mistakes are symmetric. What is the probability that the majority vote is wrong, and how much does a follow-up adjudication of split votes reduce errors?',
      steps: [
        'Majority is wrong when at least two of three annotators are wrong. For independent errors, P(wrong majority) = 3p²(1-p) + p³.',
        'Substitute p = 0.15: 3(0.0225)(0.85) + 0.003375 = 0.057375 + 0.003375 = 0.06075, about 6.1%.',
        'Probability of a split vote is 3p(1-p)² + 3p²(1-p) = 3(0.15)(0.7225) + 3(0.0225)(0.85) ≈ 0.325 + 0.057 = 0.382, about 38.2%.',
        'If a senior reviewer resolves the 38.2% split cases perfectly, the final error drops from 6.1% to the probability all three agree wrongly: p³ = 0.0034, or 0.34%. In practice adjudication is not perfect, so expect somewhere between 0.3% and 1%.',
      ],
      result:
        'Independent majority voting cuts label error from 15% to 6.1%; targeted adjudication of 38% of items (the split votes) can push error well below 1% at a much lower cost than triple-labeling plus adjudicating everything.',
      takeaway:
        'Measure annotator error and disagreement rates; allocate human review to the cases where it changes the label distribution most.',
    },
    extraCode: {
      label: 'Label-smoothed cross-entropy in PyTorch',
      language: 'python',
      code: `import torch
import torch.nn.functional as F

def label_smoothed_ce(logits, targets, eps=0.05):
    # logits: [batch, classes], targets: [batch] integer class ids
    n_classes = logits.size(-1)
    log_probs = F.log_softmax(logits, dim=-1)
    with torch.no_grad():
        smooth = torch.full_like(log_probs, eps / n_classes)
        smooth.scatter_(1, targets.unsqueeze(1), (1 - eps) + eps / n_classes)
    return -(smooth * log_probs).sum(dim=-1).mean()`,
    },
    extraTerms: [
      { term: 'Censoring', definition: 'When outcomes are not observed for all examples within the label horizon, biasing labels if ignored.' },
      { term: 'Asymmetric label noise', definition: 'Noise whose flip rate depends on the true class or annotator rather than being uniform.' },
      { term: 'Adjudication', definition: 'Resolving annotator disagreements with a reviewer or rubric-based process.' },
    ],
    extraPitfalls: [
      'Treating missing positive labels as clean negatives without measuring under-reporting.',
      'Improving the model before auditing whether the evaluation labels themselves are reliable.',
    ],
    extraFailureModes: [
      {
        symptom: 'A model change improves accuracy but decreases recall on a key class',
        cause: 'Noise is asymmetric; regularization or smoothing downweights rare positives that annotators often missed.',
        fix: 'Stratify the audit by class, correct positive-label recall, and evaluate per-class recall/precision against the cleaned validation set.',
      },
    ],
  },

  'class-imbalance': {
    technical: [
      {
        title: 'What imbalance actually changes',
        paragraphs: [
          'Class imbalance changes the prior probability of positives, not the definition of a useful decision. With 1% positives, predicting "negative" everywhere yields 99% accuracy and zero recall; accuracy and unweighted loss are dominated by negatives. More subtly, training with log loss on a 1% positive prior teaches the model that most inputs are negative, so predicted probabilities are calibrated to that prior. Moving the decision threshold or adjusting the prior is often more principled than resampling the data and then wondering why probabilities are miscalibrated.',
          'Ranking metrics such as ROC-AUC can look strong even when the operating point is useless, because they integrate over thresholds that the business will never use. Precision–recall AUC, precision at a fixed alert volume, recall at a fixed precision, and cost at a chosen threshold expose rare-event performance. Calibration matters whenever the score is interpreted as a probability or combined with costs across segments.',
        ],
        formula: {
          label: 'Bayes threshold under a cost matrix',
          expression: 'predict positive iff  p(y=1|x) / (1 - p(y=1|x))  >  (C_FP / C_FN)',
          note: 'The optimal odds threshold equals the ratio of false-positive cost to false-negative cost, not 0.5. When costs are equal, the threshold is 0.5.',
        },
      },
      {
        title: 'Sampling, class weights, and calibration',
        paragraphs: [
          'Class weights multiply the loss of rare examples by a factor such as N / (K · N_c), which changes the effective prior during optimization. Oversampling positives and undersampling negatives do similar things; SMOTE generates synthetic minority points by interpolating nearest neighbors, which can help nonlinear classifiers on continuous features but is risky for categorical IDs, time-series data, and calibration. Whatever the method, perform splits first and sample only inside training folds, otherwise synthetic or duplicated points leak into validation.',
          'When training data is resampled, predicted probabilities reflect the resampled prior, not the production prior. You can correct the log-odds with a prior-shift offset, or — usually simpler — keep the original training prior, train with a cost-sensitive loss, and tune the threshold on validation. Report both ranking quality and the confusion matrix at the operating threshold; track score distribution over time to detect prior changes.',
        ],
        formula: {
          label: 'Class-balanced loss weights',
          expression: 'w_c = N / (K · N_c);   w_pos / w_neg = N_neg / N_pos',
          note: 'With 10,000 rows, 100 positives (K=2), w_pos ≈ 50 and w_neg ≈ 0.505. Normalize weights so the average sample weight is 1 to keep the learning-rate scale stable.',
        },
        checklist: [
          'Split before resampling or augmentation.',
          'Choose a threshold using validation cost and capacity, then evaluate once on test.',
          'Inspect calibration and per-segment recall; rare-group performance often hides behind aggregate PR-AUC.',
        ],
      },
      {
        title: 'Evaluation, sampling bias, and threshold choice',
        paragraphs: [
          'For rare events, precision at a fixed alert count mirrors the real review queue; recall at a fixed precision mirrors the risk appetite. If the alert budget is 50 per day, rank predictions, take the top 50, and compute precision and captured positives; average precision over all thresholds can hide that only the top of the ranking is usable. For imbalanced multi-class tasks, macro-F1 weights each class equally, while micro-F1 is dominated by frequent classes — pick deliberately.',
          'Evaluate thresholds on validation data and report confidence intervals or bootstrap variability; with only 100 positive test cases, a recall estimate has a wide binomial interval (~±9 percentage points at 95% confidence). Check threshold stability across time windows and segments before deploying, and avoid choosing thresholds on the test set. In production, alert on score-distribution and positive-rate shifts in addition to performance metrics.',
        ],
        formula: {
          label: 'Precision at alert budget k',
          expression: 'precision@k = (# true positives in top-k scores) / k;   recall@k = TP@k / total positives',
          note: 'k is the number of actions the team can handle. This directly measures the value of a review queue and is robust to extreme class imbalance.',
        },
      },
    ],
    workedExample: {
      title: 'Fraud alerts with a 200-case review budget',
      problem:
        'A fraud model scores 10,000 daily transactions with 1% fraud (100 positives). Reviewers can inspect 200 alerts per day. At threshold 0.46, the model produces 350 alerts with 60 true positives and 290 false positives, so many fraud cases are missed and reviewers are overloaded. At threshold 0.80, it produces 200 alerts with 40 true positives and 160 false positives. Compare the two operating points.',
      steps: [
        'Threshold 0.46: TP=60, FP=290, FN=40. Precision = 60 / 350 = 17.1%; recall = 60 / 100 = 60%. It captures more fraud but violates the 200-case capacity by 150 alerts/day.',
        'Threshold 0.80: TP=40, FP=160, FN=60. Precision = 40 / 200 = 20%; recall = 40 / 100 = 40%. Review load is exactly at capacity.',
        'Lift over random review: random 200 alerts would capture 2 positives (1% prevalence); the threshold 0.80 queue captures 40, a 20× lift.',
        'Compare expected cost: if a missed fraud costs $300 and a false alarm costs $5, threshold 0.46 costs 40×300 + 290×5 = $13,450 review/fraud cost, while 0.80 costs 60×300 + 160×5 = $18,800 — but the team cannot process 350 alerts without extra staff, so the 0.80 queue is the feasible operating point.',
        'If increasing capacity is possible, compute the marginal cost of extra reviewers; otherwise improve ranking quality (more labeled fraud, better features) so precision@200 rises.',
      ],
      result:
        'The model is evaluated at the real capacity: precision@200 = 20% and recall = 40%, a 20× lift over random. Accuracy on the full dataset would have been 98.4% for both thresholds and told the team nothing useful.',
      takeaway:
        'Imbalance work begins with the operating point and review capacity; resampling or weights are useful only after the metric is honest.',
    },
    extraCode: {
      label: 'Cost-sensitive threshold search with sample weights',
      language: 'python',
      code: `import numpy as np
from sklearn.linear_model import LogisticRegression

model = LogisticRegression(class_weight="balanced", max_iter=1000)
model.fit(X_train, y_train)
p = model.predict_proba(X_val)[:, 1]

best = None
for t in np.linspace(0.05, 0.95, 91):
    pred = (p >= t).astype(int)
    tp = ((pred == 1) & (y_val == 1)).sum()
    fp = ((pred == 1) & (y_val == 0)).sum()
    fn = ((pred == 0) & (y_val == 1)).sum()
    cost = 25.0 * fp + 200.0 * fn   # tune to business costs
    if best is None or cost < best[0]:
        best = (cost, t, tp, fp, fn)
print(f"best cost={best[0]:.0f} at threshold={best[1]:.2f}")`,
    },
    extraTerms: [
      { term: 'Average precision', definition: 'Area under the precision–recall curve; emphasizes positive-class performance under imbalance.' },
      { term: 'Prior correction', definition: 'Adjusting predicted probabilities when training and deployment class prevalences differ.' },
      { term: 'Macro-F1', definition: 'Unweighted mean of per-class F1 scores, giving rare classes equal importance.' },
    ],
    extraPitfalls: [
      'Randomly oversampling or applying SMOTE across the full dataset before splitting.',
      'Using a 0.5 probability threshold after training on resampled data without recalibration.',
    ],
    extraFailureModes: [
      {
        symptom: 'Precision is high offline but the review queue fills with false alarms in production',
        cause: 'Base rate changed or resampling distorted the score distribution, shifting effective precision.',
        fix: 'Monitor score and alert-rate distributions, recalibrate with prior correction, and re-tune thresholds on recent validation windows.',
      },
    ],
  },

  'data-versioning': {
    technical: [
      {
        title: 'Datasets and features as versioned artifacts',
        paragraphs: [
          'A model is only reproducible if its inputs are reproducible: the raw data snapshot, schema, feature definitions, transformation code, label version, and filtering rules must be addressable by an immutable identifier. Versioning only the code fails when a pipeline reruns next week against an upstream table that silently changed. Content-addressed snapshots or table-format time travel (Delta, Iceberg, Iceberg snapshots, or immutable Parquet partitions) let you reconstruct the exact rows used for training and evaluation.',
          'Schema is part of the contract. Column names, types, nullability, units, enum sets, and join keys should be declared and validated at ingestion. Breaking schema changes (renamed columns, changed units, altered definitions such as "active user") require a new dataset or feature version, not an in-place edit. Add lineage metadata: source system, owner, freshness SLA, PII classification, and transformation commit. That metadata is what makes incidents debuggable six months later.',
        ],
        formula: {
          label: 'Dataset content identity',
          expression: 'dataset_id = H(schema_version, sorted_row_hashes, parent_dataset_ids, transform_git_sha)',
          note: 'H is a collision-resistant hash. The ID changes whenever rows, schema, upstream snapshots, or transform code change, making training runs and evaluations auditable.',
        },
        checklist: [
          'Pin a snapshot or partition range for every training, validation, and test run.',
          'Store schema, feature definitions, and owner alongside the dataset manifest.',
          'Record content hashes or table snapshot IDs in experiment metadata.',
        ],
      },
      {
        title: 'Lineage graphs and point-in-time reproducibility',
        paragraphs: [
          'Lineage is a directed acyclic graph: raw sources feed bronze/silver tables, which feed feature views and label sets, which feed training datasets and models. Each node records inputs, transformation version, run timestamp, and row counts. When a metric changes, lineage lets you answer "which upstream change touched this feature?" without guessing. Point-in-time correctness is a lineage property: the feature snapshot must be evaluated with the same as-of join semantics as serving.',
          'Backfills are risky because they rewrite history. A backfill should create a new dataset version, be idempotent, and be validated against old distributions and labels before a model is retrained on it. If a bug fix changes feature values historically, record a migration note and compare old vs new model performance on both the old and corrected snapshots. For privacy deletion requests, keep tombstones or lineage pointers so deleted rows propagate to derived datasets without breaking reproducibility for unaffected data.',
        ],
        formula: {
          label: 'Point-in-time join condition',
          expression: 'JOIN features f ON f.entity_id = e.entity_id AND f.event_time <= e.t_pred AND f.event_time > e.t_pred - window',
          note: 'Use strictly bounded windows and a tie-break on latest event_time. The join must return at most one row per feature per prediction; duplicates inflate training rows silently.',
        },
      },
      {
        title: 'Data contracts, tests, and rollback',
        paragraphs: [
          'Data contracts turn assumptions into CI checks: required columns exist and have expected types, row counts stay within bounds, null rates and distinct counts do not jump, label prevalence stays plausible, and referential keys exist in dimension tables. For streaming or batch jobs, freshness SLAs (the maximum allowed lag) are part of the contract. Fail the pipeline loudly before writing a partial snapshot that mixes old and new data.',
          'Version not just datasets but also feature definitions and label rubrics. When a feature formula changes (for example, order count inclusive of cancelled orders vs excluding them), bump the feature version and update training and serving in lockstep. Rollback means pinning the previous dataset and model version together; if the model was trained on the new snapshot, rolling back only the model binary leaves a train–serve mismatch. Keep manifest links between model version, dataset ID, feature version, and code commit.',
        ],
        formula: {
          label: 'Freshness SLA check',
          expression: 'max_event_time_in_partition >= now() - max_lag  and  partition_row_count > 0',
          note: 'If the latest partition is older than allowed or empty, block publication rather than letting a model train on stale data.',
        },
      },
    ],
    workedExample: {
      title: 'A silently changed feature definition breaks a demand model',
      problem:
        'A daily demand model trained on orders_30d performs well in staging. In production, the model underpredicts demand for stores with many cancellations. The feature computes "orders in the last 30 days": the training pipeline used completed orders only, while the online service sums all orders including cancelled ones and includes the current day.',
      steps: [
        'Lineage comparison shows the training feature view is version v1 (completed orders, 30-day window ending at t_pred) while the serving endpoint uses code v2 (all orders, window includes today, timezone UTC vs store-local).',
        'Quantify the mismatch on a validation slice: compute both definitions from raw events and compare distributions; the mean feature differs by 18% for high-cancellation stores and the model’s predicted demand is 11% lower than the correct-feature counterfactual.',
        'Fix the contract: define feature v2 explicitly (completed orders, local-day boundaries, as-of t_pred), implement the transform once in a shared library or feature store, and backfill a new immutable dataset snapshot v2.',
        'Retrain on snapshot v2 and compare v1 vs v2 models on the same evaluation window. Roll out v2 in shadow; keep the old model pinned to snapshot v1 for rollback.',
        'Add contract tests: null rate < 0.5%, mean value within ±15% of the prior week, freshness lag < 2 hours, and a direct parity test that recomputes online features for a sample of requests offline.',
      ],
      result:
        'The parity test catches the definition drift before launch. Stores with high cancellation rates see predictions corrected; model metadata now links checkpoint, snapshot ID, feature version, and git commit.',
      takeaway:
        'Data versioning is what makes rollback and root-cause analysis possible; code version alone cannot reproduce a model.',
    },
    extraCode: {
      label: 'Content-addressed dataset manifest',
      language: 'python',
      code: `import hashlib, json
from pathlib import Path

def hash_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()

manifest = {
    "schema_version": 3,
    "source_snapshot": "warehouse.sales.orders@2026-10-01",
    "files": {p.name: hash_file(p) for p in sorted(Path("data/parquet").glob("*.parquet"))},
    "transform_git_sha": "9f2c1ab",
}
manifest["dataset_id"] = hashlib.sha256(
    json.dumps(manifest, sort_keys=True).encode()
).hexdigest()
Path("data/manifest.json").write_text(json.dumps(manifest, indent=2))`,
    },
    extraTerms: [
      { term: 'Snapshot isolation', definition: 'Reading a consistent version of a table while other writes occur, enabling reproducible queries.' },
      { term: 'Backfill', definition: 'Recomputing historical data with a new or fixed pipeline and publishing it as a new version.' },
      { term: 'Data contract', definition: 'Machine-checked expectations for schema, freshness, and quality between a producer and consumers.' },
    ],
    extraPitfalls: [
      'Overwriting a training dataset in place when upstream data changes.',
      'Linking a model version to a branch name instead of an immutable snapshot and commit in experiment metadata.',
    ],
    extraFailureModes: [
      {
        symptom: 'A retrain suddenly produces a worse model with no code changes',
        cause: 'An upstream table was rebuilt with a changed feature definition or different row filters.',
        fix: 'Pin snapshots, compare content hashes and schemas, and retrain only from an explicitly approved dataset version.',
      },
    ],
  },
};
