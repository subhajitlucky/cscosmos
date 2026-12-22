import { MLAI_DEPTH } from './depth';

export type MlChapterId =
  | 'framing'
  | 'classical'
  | 'deep'
  | 'llm'
  | 'production';

export type MlDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type MlWidgetKind =
  | 'framing'
  | 'splits'
  | 'embedding'
  | 'noise'
  | 'imbalance'
  | 'repro'
  | 'boundary'
  | 'tree'
  | 'regularization'
  | 'bias-variance'
  | 'thresholds'
  | 'cross-val'
  | 'neural-forward'
  | 'optimizer'
  | 'init-norm'
  | 'conv'
  | 'attention'
  | 'finetune'
  | 'tokenizer'
  | 'context-budget'
  | 'rag'
  | 'lora'
  | 'agent'
  | 'guardrails'
  | 'tracking'
  | 'serving'
  | 'drift'
  | 'ab-test'
  | 'gpu-cost'
  | 'system-design';

export interface MlStep {
  title: string;
  detail: string;
}

export interface MlFailureMode {
  symptom: string;
  cause: string;
  fix: string;
}

export interface MlKeyTerm {
  term: string;
  definition: string;
}

export interface MlQuiz {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface MlCode {
  label: string;
  language: string;
  code: string;
}

export interface MlFormula {
  label: string;
  expression: string;
  note: string;
}

export interface MlDeepSection {
  title: string;
  paragraphs: string[];
  formula?: MlFormula;
  checklist?: string[];
}

export interface MlWorkedExample {
  title: string;
  problem: string;
  steps: string[];
  result: string;
  takeaway: string;
}

export interface MlConcept {
  id: string;
  title: string;
  chapter: MlChapterId;
  difficulty: MlDifficulty;
  minutes: number;
  tags: string[];
  summary: string;
  mentalModel: string;
  whyItMatters: string;
  mechanism: MlStep[];
  technical: MlDeepSection[];
  workedExample: MlWorkedExample;
  code: MlCode;
  extraCode: MlCode;
  pitfalls: string[];
  failureModes: MlFailureMode[];
  keyTerms: MlKeyTerm[];
  quiz: MlQuiz;
  interview: { question: string; answer: string };
  related: string[];
  labRef: { href: string; label: string; note: string };
  widget: MlWidgetKind;
}

export interface MlDepthContent {
  technical: MlDeepSection[];
  workedExample: MlWorkedExample;
  extraCode: MlCode;
  extraTerms: MlKeyTerm[];
  extraPitfalls: string[];
  extraFailureModes: MlFailureMode[];
}

export interface MlChapter {
  id: MlChapterId;
  number: number;
  label: string;
  title: string;
  tagline: string;
  summary: string;
  primer: string[];
  keyIdeas: string[];
  objective: string;
  gate: MlQuiz;
}

export const MLAI_CHAPTERS: MlChapter[] = [
  {
    id: 'framing',
    number: 1,
    label: 'Chapter 01',
    title: 'Framing, Data & Labels',
    tagline: 'Define the target before touching a model.',
    summary:
      'Turn a fuzzy business goal into a measurable ML task, design leakage-free splits, engineer features, handle noisy labels and imbalance, and version data like code.',
    primer: [
      'Applied ML begins with a decision, not an algorithm. Before training, specify the prediction unit, label window, timestamp availability, operating threshold, and cost matrix. Those choices determine whether a split is valid and whether the metric represents the product.',
      'Data work is causal work. Temporal and group structure define what information the model may see at inference; every transform is fit inside training folds; label quality and class prevalence bound achievable performance and shape calibration.',
    ],
    keyIdeas: [
      'Point-in-time correctness: features and labels must be reproducible from data available at prediction time.',
      'Split by the deployment unit — time, user, session, or group — never by rows when correlation exists.',
      'Metrics are defined at an operating point with explicit false-positive and false-negative costs.',
      'Data versioning, label rubrics, and class prevalence are part of the model contract, not preparation.',
    ],
    objective:
      'Write an ML problem statement with a metric, baseline, split strategy, and data contract before training anything.',
    gate: {
      question:
        'You randomly split time-series data and get 0.98 AUC offline, but production performance is close to random. What is the most likely cause?',
      options: [
        'The model is too small',
        'Future information leaked through the random split',
        'The learning rate is too high',
        'There are too many features',
      ],
      answer: 1,
      explanation:
        'Random splits let future observations land in training while earlier ones sit in validation. The model memorizes the future, then fails on live data. Split time-series data by time with a gap.',
    },
  },
  {
    id: 'classical',
    number: 2,
    label: 'Chapter 02',
    title: 'Models, Losses & Evaluation',
    tagline: 'Predict, measure, and resist overfitting.',
    summary:
      'Build strong baselines with linear models, trees, and boosting; understand bias–variance and regularization; and select models with metrics and validation that match the real decision.',
    primer: [
      'Classical models are transparent function approximators: linear and logistic models expose margins and coefficients; trees partition feature space by axis-aligned splits; ensembles average or boost bias and variance. Evaluation compares them under the same split and loss.',
      'Metrics are decision summaries. Confusion matrices count thresholded outcomes; ROC measures ranking across all thresholds; PR curves focus on positive-class precision and recall; calibration checks whether predicted probabilities match observed frequencies; cross-validation estimates variability across resamples.',
    ],
    keyIdeas: [
      'Separate empirical risk (training loss) from generalization risk (held-out loss and decision metrics).',
      'Regularization trades variance for bias and must be tuned on validation folds, not the test set.',
      'Ranking metrics (ROC-AUC, PR-AUC) and operating-point metrics (precision/recall/F1 at a threshold) answer different questions.',
      'Calibration is a property of probabilities, not ranking; it matters whenever thresholds or expected costs drive decisions.',
    ],
    objective:
      'Choose a loss, validation scheme, and threshold that reflect the business cost instead of a default accuracy score.',
    gate: {
      question:
        'A fraud model has 0.5% positive cases. It predicts “not fraud” for every row and reports 99.5% accuracy. What should you inspect instead?',
      options: [
        'Accuracy and training loss',
        'Precision–recall AUC and recall at a fixed precision/alert budget',
        'R² and MSE',
        'BLEU and perplexity',
      ],
      answer: 1,
      explanation:
        'Accuracy is dominated by the majority class. PR AUC focuses on the positive class, and recall at a fixed precision matches an alert budget an operations team can actually handle.',
    },
  },
  {
    id: 'deep',
    number: 3,
    label: 'Chapter 03',
    title: 'Deep Learning & Representation',
    tagline: 'Build networks that train stably and generalize.',
    summary:
      'Move from backpropagation to optimizers, initialization, normalization, CNNs, attention, and transfer learning — with debugging instincts for loss curves and gradients.',
    primer: [
      'Deep networks compose affine maps with nonlinearities and train by reverse-mode automatic differentiation. The forward pass saves activations; the backward pass applies the chain rule to compute gradients; the optimizer updates parameters. Stability depends on initialization, activation scale, gradient magnitude, and step size.',
      'Architecture encodes inductive bias. Convolutions share weights locally, attention mixes tokens by content, normalization layers control activation statistics, and residual connections preserve gradient flow. Optimizers and schedules shape convergence, while transfer learning and parameter-efficient tuning reuse pretrained representations.',
    ],
    keyIdeas: [
      'Backpropagation is the chain rule applied efficiently over a computation graph, not a separate learning rule.',
      'Training stability is a joint property of initialization, normalization, learning rate, and loss scale.',
      'Architecture choices encode assumptions about locality, translation equivariance, or pairwise token interaction.',
      'Vanishing/exploding gradients and overfitting are diagnosed from curves, per-layer statistics, and ablations — not guesses.',
    ],
    objective:
      'Train and diagnose a neural network using the right architecture, optimizer, schedule, and regularization for the data type.',
    gate: {
      question:
        'Training loss keeps falling while validation loss rises after epoch 8. What should you try first?',
      options: [
        'Increase the learning rate',
        'Early stop plus stronger regularization or more data, and check the validation split',
        'Remove normalization layers',
        'Train for many more epochs',
      ],
      answer: 1,
      explanation:
        'A widening train–validation gap is classic overfitting. Stop on validation, add regularization or augmentation, or get more diverse data before changing architecture.',
    },
  },
  {
    id: 'llm',
    number: 4,
    label: 'Chapter 04',
    title: 'LLM & Generative AI Engineering',
    tagline: 'Design context, retrieval, tools, and trust.',
    summary:
      'Engineer tokenization and embeddings, prompts and context budgets, RAG pipelines, LoRA fine-tuning, tool-using agents, and evaluation plus guardrails for non-deterministic systems.',
    primer: [
      'LLM systems operate on tokens and probability distributions. Tokenization maps text into subword IDs; embeddings map IDs into vectors; self-attention mixes contextual information using query-key dot products; decoding chooses tokens. Context is a finite budget shared by instructions, history, retrieved evidence, tools, and output.',
      'Reliability comes from system design, not prompt phrasing alone. Retrieval grounds answers in cited chunks, LoRA adapts weights with low-rank updates, agents run inside schemas and step budgets, and evaluations separately score retrieval, faithfulness, safety, latency, and cost.',
    ],
    keyIdeas: [
      'Tokens are the unit of context, latency, and cost; budget them explicitly.',
      'Separate retrieval quality from generation faithfulness so failures are localized.',
      'LoRA freezes base weights and learns low-rank updates, cutting trainable parameters by orders of magnitude.',
      'Agents need constrained tools, typed schemas, retry caps, and confirmation gates; guardrails are system invariants.',
    ],
    objective:
      'Build a grounded, evaluated, and defended LLM system instead of a brittle prompt wrapper.',
    gate: {
      question:
        'A RAG system gives a confident wrong answer and cites a document that does not support the claim. What is the highest-leverage fix?',
      options: [
        'Raise the temperature',
        'Improve retrieval, require grounded citations, and evaluate retrieval and faithfulness separately',
        'Increase the output token limit',
        'Fine-tune the model on more facts',
      ],
      answer: 1,
      explanation:
        'Fluent answers are not evidence. Fix retrieval quality, require claims to map to cited chunks, and score faithfulness separately from retrieval recall so failures are localized.',
    },
  },
  {
    id: 'production',
    number: 5,
    label: 'Chapter 05',
    title: 'Production ML & MLOps',
    tagline: 'Ship models that stay useful after launch.',
    summary:
      'Track experiments, serve models within latency budgets, monitor drift and online behavior, run honest A/B tests, control GPU cost, and design end-to-end ML systems.',
    primer: [
      'Production ML is a feedback system. Experiments must be reproducible, serving must meet latency and memory budgets, and monitoring must connect inputs, predictions, and delayed outcomes across schema, drift, and performance layers.',
      'Deployment is gradual: shadow, canary, and A/B tests require proper interference control and guardrail metrics. Cost is governed by GPU memory, quantization, batching, KV-cache, and caching; retraining triggers and rollback paths keep the system safe as distributions change.',
    ],
    keyIdeas: [
      'Reproducibility requires versioned code, data, hyperparameters, and environment — an experiment run is an artifact.',
      'Serving tradeoffs live on the latency/throughput/cost/memory frontier; measure rather than guess.',
      'Monitor input drift, prediction drift, and delayed outcomes separately; drift is a signal, not automatically a failure.',
      'Online evaluation needs randomization, sufficient power, and pre-registered guardrails; rollback is a first-class feature.',
    ],
    objective:
      'Operate a model as a monitored product with rollback, retraining triggers, and cost/latency budgets.',
    gate: {
      question:
        'Three months after launch, offline AUC is unchanged, but an input feature distribution shifted noticeably. What is the right response?',
      options: [
        'Ignore it because AUC is stable',
        'Inspect feature and prediction drift with delayed labels, then retrain or recalibrate if thresholds degrade',
        'Delete the model immediately',
        'Increase batch size',
      ],
      answer: 1,
      explanation:
        'Offline AUC cannot see live covariate shift. Monitor inputs, outputs, and delayed outcomes together; investigate the shift and retrain or recalibrate when business thresholds degrade.',
    },
  },
];

type MlConceptSeed = Omit<MlConcept, 'technical' | 'workedExample' | 'extraCode'>;

const BASE_CONCEPTS: MlConceptSeed[] = [
  // -------------------------------------------------------------------------
  // Chapter 1 — Framing, Data & Labels
  // -------------------------------------------------------------------------
  {
    id: 'ml-problem-framing',
    title: 'Framing ML Problems & Metrics',
    chapter: 'framing',
    difficulty: 'Beginner',
    minutes: 7,
    tags: ['product', 'metrics', 'baseline'],
    summary:
      'Translate a business goal into a prediction target, decision, metric, and baseline before choosing a model.',
    mentalModel:
      'A model is a component inside a decision loop. Start from the decision the prediction changes, the cost of each mistake, and the simplest baseline that already creates value. Only then pick a target, label, and metric that mirror that decision.',
    whyItMatters:
      'Most failed ML projects were framed wrong before training started. A crisp problem statement prevents optimizing a metric nobody uses and makes offline evaluation meaningful.',
    mechanism: [
      {
        title: 'Name the decision and the actor',
        detail:
          'Write who acts differently because of the prediction — a reviewer, a ranking system, a clinician — and what action they take.',
      },
      {
        title: 'Choose the target and label window',
        detail:
          'Define the prediction unit (user, session, order), label horizon, and what counts as a positive outcome.',
      },
      {
        title: 'Pick one primary metric and guardrails',
        detail:
          'Optimize a decision-aligned metric such as recall at 90% precision and constrain latency, fairness, cost, or false-positive budget.',
      },
      {
        title: 'Set a baseline and success bar',
        detail:
          'Compare against a rule, a heuristic, or the current process. A model must beat the baseline at equal or lower cost.',
      },
    ],
    code: {
      label: 'A one-page problem frame in Python comments',
      language: 'python',
      code: `# Decision: send a support ticket to the "billing" queue or not
# Unit: one ticket, scored within 5 seconds of arrival
# Label: agent changed queue to billing within 24 hours (positive=1)
# Primary metric: recall @ precision >= 0.92
# Guardrails: p95 latency < 150 ms, cost < $0.0002 / ticket
# Baseline: keyword rule currently routes 61% of tickets correctly`,
    },
    pitfalls: [
      'Starting with "let us use a transformer" instead of the decision and label.',
      'Optimizing a proxy such as click-through when the real goal is retention or trust.',
    ],
    failureModes: [
      {
        symptom: 'Stakeholders say the model is accurate but useless',
        cause: 'The metric does not match the action threshold or cost of mistakes.',
        fix: 'Rewrite the metric around the actual decision and review costs; report precision/recall at the operating point.',
      },
      {
        symptom: 'Label collection drags on for weeks',
        cause: 'The target or prediction horizon was never defined precisely.',
        fix: 'Write an explicit labeling spec with positives, negatives, edge cases, and a label window before collecting data.',
      },
    ],
    keyTerms: [
      { term: 'Prediction target', definition: 'The exact quantity or event the model estimates.' },
      { term: 'Operating point', definition: 'The threshold or policy at which model scores become decisions.' },
      { term: 'Baseline', definition: 'A simple non-ML or simple-ML rule the model must beat.' },
    ],
    quiz: {
      question: 'A team can review only 50 alerts per day. Which metric framing fits best?',
      options: [
        'Overall accuracy across all records',
        'Recall among the top 50 highest-risk records plus precision in that alert queue',
        'Training loss on the held-out set',
        'Model parameter count',
      ],
      answer: 1,
      explanation:
        'The review capacity fixes the operating point at 50 alerts/day. You care how many true positives are captured in that queue (precision at 50) and what fraction of all true positives that covers.',
    },
    interview: {
      question: 'How do you turn a vague request like "use AI to improve support" into an ML problem?',
      answer:
        'Find the decision and its owner, define the prediction unit, label, horizon, and costs, pick a decision-aligned metric with guardrails, and establish a baseline. If no decision changes from the prediction, ML is probably not the right tool.',
    },
    related: ['data-splits-leakage', 'metrics-thresholds', 'online-evaluation'],
    labRef: {
      href: '/concepts/metrics-thresholds',
      label: 'Metrics & threshold explorer',
      note: 'See how moving the operating point trades precision against recall.',
    },
    widget: 'framing',
  },
  {
    id: 'data-splits-leakage',
    title: 'Data Splits, Leakage & Validation',
    chapter: 'framing',
    difficulty: 'Beginner',
    minutes: 8,
    tags: ['validation', 'leakage', 'split'],
    summary:
      'Create train, validation, and test splits that mimic deployment while blocking target, temporal, and group leakage.',
    mentalModel:
      'Your validation split is a simulation of the future. If any information in validation was available when the model would not have had it in production, the score is fiction. Split by time, user, or group whenever rows are correlated.',
    whyItMatters:
      'Leakage produces glowing offline numbers and silent production failures. Correct splitting is the cheapest reliability upgrade in applied ML.',
    mechanism: [
      {
        title: 'Define what one example is and how it arrives',
        detail:
          'Decide whether the deployment sees users, sessions, devices, or time windows; correlated rows must stay in the same split.',
      },
      {
        title: 'Choose split strategy before features',
        detail:
          'Use random split for i.i.d. rows, group split for repeated users, and time-ordered splits with a gap for forecasting.',
      },
      {
        title: 'Fit every transform on training only',
        detail:
          'Scaling, imputation, target encoding, feature selection, and vocabulary building must never see validation or test data.',
      },
      {
        title: 'Keep an untouched test set and shadow holdout',
        detail:
          'Use validation for iteration, test once for the final estimate, and hold out the most recent period for a realistic check.',
      },
    ],
    code: {
      label: 'Time-aware split for a fraud model',
      language: 'python',
      code: `import pandas as pd

df = events.sort_values("event_time")
train = df[df["event_time"] < "2026-09-01"]
val = df[(df["event_time"] >= "2026-09-08") & (df["event_time"] < "2026-10-01")]
test = df[df["event_time"] >= "2026-10-10"]  # fresh future window

assert train["event_time"].max() < val["event_time"].min() < test["event_time"].min()`,
    },
    pitfalls: [
      'Running feature selection or SMOTE on the full dataset before splitting.',
      'Randomly splitting rows from the same user or day across train and test.',
    ],
    failureModes: [
      {
        symptom: 'Offline AUC 0.99, production AUC 0.72',
        cause: 'A feature like "refund issued" is only known after the outcome occurs.',
        fix: 'Audit features for point-in-time availability and build a leakage test that recomputes features as of prediction time.',
      },
      {
        symptom: 'Model memorizes returning users but fails on new users',
        cause: 'Random row split puts the same users in train and validation.',
        fix: 'Use GroupShuffleSplit or GroupKFold by user/device id and evaluate cold-start performance separately.',
      },
    ],
    keyTerms: [
      { term: 'Target leakage', definition: 'A feature that carries information about the label that is unavailable at prediction time.' },
      { term: 'Group leakage', definition: 'Correlated rows from the same entity appear in both train and validation.' },
      { term: 'Point-in-time correctness', definition: 'Features contain only data known before the prediction timestamp.' },
    ],
    quiz: {
      question: 'You normalize features using the mean and standard deviation of the combined train+test set. What is wrong?',
      options: [
        'Nothing, normalization is unsupervised',
        'Test statistics leak into training and distort the validation estimate',
        'It slows training',
        'It changes the labels',
      ],
      answer: 1,
      explanation:
        'Even unsupervised transforms leak information from the validation distribution. Fit scalers and encoders on the training fold only, then apply them unchanged to validation and test.',
    },
    interview: {
      question: 'How would you validate a next-day demand forecasting model?',
      answer:
        'Use rolling-origin or expanding-window time splits with a gap between train and validation where required. Never shuffle. Evaluate on multiple future windows, and simulate retraining cadence to check stability.',
    },
    related: ['label-noise', 'cross-validation', 'experiment-tracking-repro'],
    labRef: {
      href: '/concepts/cross-validation',
      label: 'Cross-validation explorer',
      note: 'Compare a leaky split with grouped and temporal folds.',
    },
    widget: 'splits',
  },
  {
    id: 'features-embeddings',
    title: 'Feature Engineering & Embeddings',
    chapter: 'framing',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['features', 'embeddings', 'categorical'],
    summary:
      'Turn raw signals into numeric representations — scaled, encoded, aggregated, and learned embeddings — that generalize.',
    mentalModel:
      'Features are the language you give the model. Trees want informative splits and invariant transforms; linear and neural models need scaling and meaningful distances. Embeddings learn compact geometry where similar entities are close.',
    whyItMatters:
      'Better features often beat a fancier model, especially on tabular data. Representation choices also determine whether the model can be served cheaply and explained.',
    mechanism: [
      {
        title: 'Audit raw signals and timestamps',
        detail:
          'List availability at prediction time, freshness, missingness patterns, and join keys before writing transforms.',
      },
      {
        title: 'Transform numeric and categorical fields',
        detail:
          'Impute with train statistics, scale for linear/neural models, and encode high-cardinality categories with hashing, target encoding, or embeddings.',
      },
      {
        title: 'Aggregate behavioral history safely',
        detail:
          'Compute rolling windows anchored at prediction time, then store them in a feature store or batch pipeline with lineage.',
      },
      {
        title: 'Learn embeddings where similarity matters',
        detail:
          'Train item/entity embeddings from co-occurrence or sequences so nearest neighbors and downstream models share one geometry.',
      },
    ],
    code: {
      label: 'ColumnTransformer keeps preprocessing inside the model pipeline',
      language: 'python',
      code: `from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression

pre = ColumnTransformer([
    ("num", Pipeline([("imp", SimpleImputer(strategy="median")),
                      ("sc", StandardScaler())]), ["age", "orders_30d"]),
    ("cat", OneHotEncoder(handle_unknown="ignore", min_frequency=20), ["country", "plan"]),
])

clf = Pipeline([("pre", pre), ("lr", LogisticRegression(max_iter=1000))])
clf.fit(X_train, y_train)`,
    },
    pitfalls: [
      'Computing aggregate features over the full dataset instead of as of prediction time.',
      'Using one-hot encoding on a 500k-cardinality id column.',
    ],
    failureModes: [
      {
        symptom: 'Offline features look great but serving requests time out',
        cause: 'Online feature computation joins five slow tables on the request path.',
        fix: 'Precompute features into a feature store, cache them by entity key, and make online lookups single-digit milliseconds.',
      },
      {
        symptom: 'Training and serving predictions disagree',
        cause: 'Feature logic is implemented twice — offline SQL and online Python — with different defaults.',
        fix: 'Share a single transformation definition or log online features and reuse them for training.',
      },
    ],
    keyTerms: [
      { term: 'Embedding', definition: 'A dense vector representation learned so similar items sit close together.' },
      { term: 'Target encoding', definition: 'Replacing a category with a smoothed statistic of its training labels.' },
      { term: 'Feature store', definition: 'A system serving consistent offline and online feature values.' },
    ],
    quiz: {
      question: 'Why is target encoding prone to leakage?',
      options: [
        'It creates too many columns',
        'Each row\'s encoded value uses its own label unless computed out-of-fold',
        'It only works with images',
        'It removes missing values',
      ],
      answer: 1,
      explanation:
        'Target encoding uses labels, so computing it on the full training set leaks each row\'s own outcome into its feature. Use smoothed out-of-fold encoding.',
    },
    interview: {
      question: 'When would you use a learned embedding instead of one-hot encoding?',
      answer:
        'When a categorical field has high cardinality or meaningful similarity structure — users, products, merchants — and you want compact dense vectors that share statistical strength and support nearest-neighbor lookups.',
    },
    related: ['tokenization-embeddings', 'data-splits-leakage', 'rag-retrieval'],
    labRef: {
      href: '/labs/rag',
      label: 'RAG retrieval lab',
      note: 'See embeddings and cosine similarity drive retrieval over real chunks.',
    },
    widget: 'embedding',
  },
  {
    id: 'label-noise',
    title: 'Labels, Annotation & Noise',
    chapter: 'framing',
    difficulty: 'Intermediate',
    minutes: 7,
    tags: ['labels', 'annotation', 'noise'],
    summary:
      'Design labeling guidelines, measure annotator agreement, and keep noisy labels from becoming a hidden performance ceiling.',
    mentalModel:
      'Labels are measurements with error bars. If 12% of positives are mislabeled, no model can exceed roughly 88% accuracy in expectation — and validation metrics get noisy too. Label quality is a first-class engineering metric.',
    whyItMatters:
      'Teams often chase architectures when the ceiling is label noise. Measuring and cleaning labels raises both model quality and trust in evaluation.',
    mechanism: [
      {
        title: 'Write a decision-grade rubric',
        detail:
          'Define positives, negatives, edge cases, and priority rules with concrete examples; test it on a calibration set.',
      },
      {
        title: 'Measure agreement and audit slices',
        detail:
          'Double-label a sample, compute Cohen\'s kappa or Krippendorff\'s alpha, and inspect disagreements by annotator and segment.',
      },
      {
        title: 'Model uncertainty in labels',
        detail:
          'Use soft labels, label smoothing, loss reweighting, or confident learning to downweight likely mistakes.',
      },
      {
        title: 'Audit test labels more strictly than training labels',
        detail:
          'Your evaluation set should be gold-standard; a noisy test set makes every comparison untrustworthy.',
      },
    ],
    code: {
      label: 'Measure inter-annotator agreement with scikit-learn',
      language: 'python',
      code: `from sklearn.metrics import cohen_kappa_score

kappa = cohen_kappa_score(annotator_a, annotator_b, weights="quadratic")
print(f"agreement kappa = {kappa:.3f}")
# < 0.4 weak, 0.4-0.6 moderate, 0.6-0.8 substantial, > 0.8 strong
if kappa < 0.6:
    print("Refine the rubric and recalibrate annotators before scaling collection.")`,
    },
    pitfalls: [
      'Assuming labels from legacy systems are ground truth.',
      'Only single-annotating ambiguous examples and never auditing disagreements.',
    ],
    failureModes: [
      {
        symptom: 'A new model architecture barely moves validation accuracy',
        cause: 'A large share of training and validation labels are wrong, creating a hard ceiling.',
        fix: 'Audit a random sample, measure agreement, clean the validation set, and apply label smoothing or noise-robust loss.',
      },
      {
        symptom: 'The model learns annotator quirks instead of the task',
        cause: 'One annotator or batch supplied most positives with a systematic bias.',
        fix: 'Balance annotator assignment, review per-annotator metrics, and stratify audits across sources.',
      },
    ],
    keyTerms: [
      { term: 'Inter-annotator agreement', definition: 'A statistic measuring how consistently annotators assign the same label.' },
      { term: 'Label smoothing', definition: 'Training on softened targets to reduce overconfidence from noisy labels.' },
      { term: 'Gold set', definition: 'A carefully audited evaluation dataset treated as ground truth for decisions.' },
    ],
    quiz: {
      question: 'Which action most directly protects offline comparisons from noisy labels?',
      options: [
        'Increase batch size',
        'Audit and clean the validation/test labels and double-label a sample',
        'Add more layers to the model',
        'Lower the learning rate',
      ],
      answer: 1,
      explanation:
        'A trustworthy evaluation set is the measuring instrument. If validation labels are wrong, you cannot tell whether a change helped.',
    },
    interview: {
      question: 'How do you estimate the label noise rate without a fully clean dataset?',
      answer:
        'Double-label a random sample and measure disagreement, audit high-confidence disagreements between models and annotators, or use confident learning to rank likely mislabeled examples for human review.',
    },
    related: ['data-splits-leakage', 'metrics-thresholds', 'monitoring-drift'],
    labRef: {
      href: '/labs/evaluation',
      label: 'Evaluation lab',
      note: 'Interactively see how changing labels/thresholds alters metrics and error analysis.',
    },
    widget: 'noise',
  },
  {
    id: 'class-imbalance',
    title: 'Class Imbalance & Sampling',
    chapter: 'framing',
    difficulty: 'Intermediate',
    minutes: 7,
    tags: ['imbalance', 'sampling', 'thresholds'],
    summary:
      'Handle rare-event targets with the right metric, threshold choice, class weights, and sampling strategies.',
    mentalModel:
      'Imbalance is not a bug by itself — it is a mismatch between the default 0.5 threshold and the real cost of mistakes. Fix the metric and threshold first, then use class weights or sampling to help the model learn rare patterns.',
    whyItMatters:
      'Fraud, disease, churn, and defect detection are rare-event problems. Optimizing accuracy or resampling blindly can make probabilities useless and precision collapse.',
    mechanism: [
      {
        title: 'Replace accuracy with PR-aware metrics',
        detail:
          'Track precision–recall AUC, recall at fixed precision, lift at the operating threshold, and calibration of scores.',
      },
      {
        title: 'Start with class weights or focal loss',
        detail:
          'Weighting the minority class in the loss often beats naive resampling and preserves better-calibrated probabilities.',
      },
      {
        title: 'Resample only inside training folds',
        detail:
          'SMOTE or undersampling must never run on validation or test data; it changes the base rate and corrupts evaluation.',
      },
      {
        title: 'Tune the threshold on validation to match cost',
        detail:
          'Use a cost matrix or alert-capacity budget to pick the threshold and report precision/recall at that point.',
      },
    ],
    code: {
      label: 'Class-weighted training with precision-recall curve',
      language: 'python',
      code: `from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_recall_curve, average_precision_score

clf = LogisticRegression(class_weight="balanced", max_iter=1000)
clf.fit(X_train, y_train)
proba = clf.predict_proba(X_val)[:, 1]

precision, recall, thresholds = precision_recall_curve(y_val, proba)
print("PR AUC:", round(average_precision_score(y_val, proba), 3))
# pick the threshold that meets the alert budget`,
    },
    pitfalls: [
      'Applying oversampling to the whole dataset before splitting.',
      'Comparing models only by ROC AUC when the positive class is tiny and precision matters.',
    ],
    failureModes: [
      {
        symptom: 'Model looks great offline but operations ignores the alerts',
        cause: 'Precision at the deployed threshold is far below the review team\'s tolerance.',
        fix: 'Set precision from the review capacity, choose the threshold from validation, and report the queue\'s expected precision and recall.',
      },
      {
        symptom: 'Predicted probabilities are systematically distorted after resampling',
        cause: 'Training on 50/50 resampled data changes the base rate the model learned.',
        fix: 'Prefer class weights, or recalibrate probabilities after resampling before using them in cost calculations.',
      },
    ],
    keyTerms: [
      { term: 'Base rate', definition: 'The proportion of positive examples in the data.' },
      { term: 'PR AUC', definition: 'Area under the precision–recall curve, sensitive to rare positives.' },
      { term: 'Threshold moving', definition: 'Choosing a decision cutoff different from 0.5 to match costs.' },
    ],
    quiz: {
      question: 'Why should SMOTE be applied only to training folds?',
      options: [
        'It is slow on validation data',
        'Synthetic minority points in validation inflate scores and distort the real base rate',
        'SMOTE changes labels',
        'It only works on images',
      ],
      answer: 1,
      explanation:
        'Validation must mirror production, where positives remain rare. Synthesizing validation positives makes the task look much easier than it is.',
    },
    interview: {
      question: 'A team resampled a 1% positive dataset to 50/50 and now wants calibrated probabilities for pricing. What do you do?',
      answer:
        'Either train with class weights or correct the base-rate odds after training using the known sampling ratio (log-odds shift), then validate calibration on the untouched population distribution.',
    },
    related: ['metrics-thresholds', 'label-noise', 'loss-regularization'],
    labRef: {
      href: '/labs/evaluation',
      label: 'Evaluation lab',
      note: 'Move the threshold and watch precision, recall, and the confusion matrix shift.',
    },
    widget: 'imbalance',
  },
  {
    id: 'data-versioning',
    title: 'Data Versioning & Lineage',
    chapter: 'framing',
    difficulty: 'Intermediate',
    minutes: 7,
    tags: ['data', 'lineage', 'reproducibility'],
    summary:
      'Treat datasets, schemas, and feature definitions as versioned artifacts with lineage back to raw sources.',
    mentalModel:
      'Code is only one third of a model. The dataset snapshot, feature transformations, and environment complete the recipe. If you cannot point to exact versions of all three, you cannot reproduce or audit a result.',
    whyItMatters:
      'When a metric shifts, the first question is "what changed?". Data versioning and lineage turn that from a multi-day mystery into a diff.',
    mechanism: [
      {
        title: 'Content-address raw and processed data',
        detail:
          'Store immutable snapshots with hashes or time-travel pointers (DVC, LakeFS, Delta Lake) instead of overwriting CSV files.',
      },
      {
        title: 'Version schema and feature definitions',
        detail:
          'Track column types, nullability, and owners; fail the pipeline early on breaking changes.',
      },
      {
        title: 'Record lineage from source to label',
        detail:
          'Link every training run to raw inputs, transformation commits, and labeling run IDs.',
      },
      {
        title: 'Sample and document datasets',
        detail:
          'Publish datasheets with coverage, known gaps, and collection process so consumers understand limits.',
      },
    ],
    code: {
      label: 'Snapshot, hash, and validate a dataset with a schema contract',
      language: 'python',
      code: `import hashlib, json, pandas as pd

df = pd.read_parquet("data/raw/events_2026_10.parquet")
digest = hashlib.sha256(df.to_csv(index=False).encode()).hexdigest()[:12]

manifest = {
    "snapshot": f"events-2026-10-{digest}",
    "rows": len(df),
    "schema": {col: str(dtype) for col, dtype in df.dtypes.items()},
    "source_commit": "a1b2c3d",
}
with open("data/manifests/events_2026_10.json", "w") as fh:
    json.dump(manifest, fh, indent=2)`,
    },
    pitfalls: [
      'Pointing scripts at a mutable "latest.csv" path.',
      'Only versioning training data and forgetting the feature pipeline code.',
    ],
    failureModes: [
      {
        symptom: 'A previous week\'s experiment cannot be reproduced',
        cause: 'The dataset was overwritten in place and no snapshot hash was recorded.',
        fix: 'Make snapshots immutable and log the snapshot id and transform commit with every run.',
      },
      {
        symptom: 'Training pipeline silently drops half the rows after an upstream schema change',
        cause: 'A column type changed and null rows were filtered without an alert.',
        fix: 'Add schema contracts and row-count/anomaly assertions to the data pipeline.',
      },
    ],
    keyTerms: [
      { term: 'Data lineage', definition: 'The traceable path from raw source data through transforms to a model or report.' },
      { term: 'Immutable snapshot', definition: 'A read-only copy of data identified by content hash or version.' },
      { term: 'Schema contract', definition: 'An agreed column schema enforced at ingestion boundaries.' },
    ],
    quiz: {
      question: 'What is the minimum set of artifacts needed to reproduce a training run?',
      options: [
        'The model weights only',
        'Code commit, data snapshot, preprocessing config, and environment lock',
        'Notebook output HTML',
        'The final metrics screenshot',
      ],
      answer: 1,
      explanation:
        'Weights alone cannot be regenerated. Repro needs the code, exact data, feature transforms, hyperparameters, and dependency environment.',
    },
    interview: {
      question: 'How would you debug a sudden metric drop in a weekly retraining pipeline?',
      answer:
        'Compare the new snapshot and feature distributions with the previous run, diff pipeline code and schema, inspect label source changes, and check for upstream outages. Versioned manifests make each diff explicit.',
    },
    related: ['data-splits-leakage', 'experiment-tracking-repro', 'monitoring-drift'],
    labRef: {
      href: '/concepts/experiment-tracking-repro',
      label: 'Reproducibility contract',
      note: 'Pin code, data, seed, and environment to see what breaks when one moves.',
    },
    widget: 'repro',
  },

  // -------------------------------------------------------------------------
  // Chapter 2 — Models, Losses & Evaluation
  // -------------------------------------------------------------------------
  {
    id: 'linear-logistic',
    title: 'Linear & Logistic Regression',
    chapter: 'classical',
    difficulty: 'Beginner',
    minutes: 8,
    tags: ['baseline', 'regression', 'classification'],
    summary:
      'Use linear models as fast, interpretable baselines for continuous prediction and probability estimation.',
    mentalModel:
      'Linear regression fits a weighted sum to minimize squared error. Logistic regression passes that weighted sum through a sigmoid to model log-odds. Both draw a straight decision surface — powerful when features are meaningful, and a great sanity check before complex models.',
    whyItMatters:
      'Linear models train in seconds, explain direction and magnitude of effects, and often match heavy models on small or sparse tabular data. Skipping them hides whether complexity actually buys anything.',
    mechanism: [
      {
        title: 'Scale and encode features',
        detail:
          'Standardize numeric features and encode categories so coefficients are comparable and optimization converges.',
      },
      {
        title: 'Fit weights by minimizing a loss',
        detail:
          'Ordinary least squares minimizes MSE; logistic regression minimizes binary cross-entropy over probabilities.',
      },
      {
        title: 'Read coefficients as effect sizes',
        detail:
          'In logistic regression, exp(weight) is an odds ratio per unit change; always inspect uncertainty and collinearity.',
      },
      {
        title: 'Regularize and set the threshold',
        detail:
          'L2 shrinks unstable weights, L1 selects features, and logistic outputs need a decision threshold tuned to costs.',
      },
    ],
    code: {
      label: 'Baseline logistic regression with scaled features',
      language: 'python',
      code: `from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score

model = make_pipeline(
    StandardScaler(),
    LogisticRegression(C=1.0, max_iter=1000),
)
model.fit(X_train, y_train)
scores = model.predict_proba(X_val)[:, 1]
print("AUC:", round(roc_auc_score(y_val, scores), 3))`,
    },
    pitfalls: [
      'Interpreting a coefficient as causal without controlling for confounders.',
      'Leaving features unscaled so regularization penalizes large-scale columns unfairly.',
    ],
    failureModes: [
      {
        symptom: 'Linear model underfits wildly non-linear interactions',
        cause: 'A straight decision surface cannot represent the relationship without feature interactions.',
        fix: 'Add polynomial or interaction features, or move to a tree/neural model after confirming the baseline gap.',
      },
      {
        symptom: 'Predictions are unstable across folds',
        cause: 'Multicollinearity or a tiny positive class makes coefficient estimates swing.',
        fix: 'Remove redundant features, add L2 regularization, and inspect bootstrap confidence intervals.',
      },
    ],
    keyTerms: [
      { term: 'Odds ratio', definition: 'Multiplicative change in odds per one-unit increase in a feature.' },
      { term: 'Decision boundary', definition: 'The surface where predicted probability crosses the threshold.' },
      { term: 'Collinearity', definition: 'Features that are strongly correlated, making individual coefficients unstable.' },
    ],
    quiz: {
      question: 'In logistic regression with standardized features, what does exp(w) represent for a feature?',
      options: [
        'The probability of the positive class',
        'The multiplicative change in odds for a one-standard-deviation increase in that feature',
        'The model accuracy',
        'The variance of the feature',
      ],
      answer: 1,
      explanation:
        'Logistic regression predicts log-odds. Exponentiating a coefficient gives the odds ratio for a one-unit (here one standard deviation) increase holding other features fixed.',
    },
    interview: {
      question: 'Why should you always build a logistic regression baseline before a gradient-boosted model?',
      answer:
        'It is fast, interpretable, and sets the reference for whether complexity is worth it. Inspecting coefficients often reveals leakage, wrong signs, or features that already explain most of the signal.',
    },
    related: ['bias-variance', 'loss-regularization', 'metrics-thresholds'],
    labRef: {
      href: '/labs/training',
      label: 'Training lab',
      note: 'Train a real model from scratch and watch loss fall over epochs.',
    },
    widget: 'boundary',
  },
  {
    id: 'trees-ensembles',
    title: 'Trees, Forests & Gradient Boosting',
    chapter: 'classical',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['trees', 'ensembles', 'boosting'],
    summary:
      'Use decision trees for interpretable splits and ensembles for strong tabular performance.',
    mentalModel:
      'A decision tree recursively splits data to reduce impurity, capturing interactions and thresholds automatically but overfitting if grown deep. Random forests average many deep trees to cut variance; gradient boosting adds shallow trees sequentially to fit the residual errors of the current ensemble.',
    whyItMatters:
      'Gradient-boosted trees still dominate many tabular problems — pricing, churn, risk — because they handle mixed feature types and non-linear interactions with modest tuning and strong accuracy.',
    mechanism: [
      {
        title: 'Control tree depth and leaf size',
        detail:
          'Max depth, min samples per leaf, and pruning bound variance; tiny trees learn underfit noise.',
      },
      {
        title: 'Ensemble with bagging or boosting',
        detail:
          'Random forests bootstrap rows and features in parallel; boosting trains trees sequentially on gradients of the loss.',
      },
      {
        title: 'Tune learning rate, depth, and rounds together',
        detail:
          'Shallow trees plus a small learning rate need more rounds; watch early stopping on validation.',
      },
      {
        title: 'Inspect gain and partial dependence',
        detail:
          'Use permutation importance or SHAP on validation to verify the model uses sensible signal rather than leakage.',
      },
    ],
    code: {
      label: 'Early-stopped gradient boosting with a validation set',
      language: 'python',
      code: `from lightgbm import LGBMClassifier
from sklearn.metrics import roc_auc_score

model = LGBMClassifier(
    n_estimators=2000,
    learning_rate=0.03,
    num_leaves=31,
    min_child_samples=40,
    subsample=0.8,
    colsample_bytree=0.8,
    random_state=42,
)
model.fit(
    X_train, y_train,
    eval_set=[(X_val, y_val)],
    eval_metric="auc",
    callbacks=[__import__("lightgbm").early_stopping(100, verbose=False)],
)
print("best iteration:", model.best_iteration_)
print("val AUC:", round(roc_auc_score(y_val, model.predict_proba(X_val)[:, 1]), 3))`,
    },
    pitfalls: [
      'Growing trees until training error is zero and calling it a better model.',
      'Trusting built-in feature importance on correlated or high-cardinality features.',
    ],
    failureModes: [
      {
        symptom: 'Boosting model crushes training data but loses to logistic regression on validation',
        cause: 'Trees are too deep and the learning rate is high, memorizing noisy rows.',
        fix: 'Reduce depth/leaves, lower learning rate, increase min_child_samples, and enable early stopping on validation.',
      },
      {
        symptom: 'Model performs poorly on a future time window despite great random-CV AUC',
        cause: 'Boosting exploits patterns that do not persist; validation split did not respect time.',
        fix: 'Validate with time-ordered windows and monitor drift; compare against a simpler, stable baseline.',
      },
    ],
    keyTerms: [
      { term: 'Bagging', definition: 'Averaging models trained on bootstrap samples to reduce variance.' },
      { term: 'Gradient boosting', definition: 'Sequentially fitting trees to the negative gradient of the loss.' },
      { term: 'Early stopping', definition: 'Halt training when validation performance stops improving.' },
    ],
    quiz: {
      question: 'What is the main difference between random forests and gradient boosting?',
      options: [
        'Forests can only classify; boosting only regresses',
        'Forests train deep trees in parallel on bootstrap samples; boosting fits shallow trees sequentially to residuals',
        'Boosting does not use decision trees',
        'Forests require no validation data',
      ],
      answer: 1,
      explanation:
        'Bagging averages independent high-variance trees to reduce variance. Boosting reduces bias by adding trees sequentially, each correcting the current ensemble\'s errors.',
    },
    interview: {
      question: 'How do you detect that a gradient-boosted model is overfitting during tuning?',
      answer:
        'Watch validation loss/AUC against training curve, use early stopping, and inspect learning curves as rounds increase. If training metrics keep improving while validation stalls or degrades, reduce depth/leaves, raise regularization or min leaf size, or lower the learning rate.',
    },
    related: ['bias-variance', 'loss-regularization', 'cross-validation'],
    labRef: {
      href: '/concepts/bias-variance',
      label: 'Bias–variance explorer',
      note: 'Fit curves of increasing complexity and watch train vs validation error diverge.',
    },
    widget: 'tree',
  },
  {
    id: 'loss-regularization',
    title: 'Loss Functions & Regularization',
    chapter: 'classical',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['loss', 'regularization', 'overfitting'],
    summary:
      'Choose losses that match the prediction distribution and constrain model capacity with penalties and stops.',
    mentalModel:
      'The loss tells the optimizer what "wrong" means; regularization tells it what "unnecessarily complicated" means. Together they define the optimization target — a model can only be as good as that target is aligned with the real world.',
    whyItMatters:
      'Picking cross-entropy instead of MSE, or Huber instead of squared error for outliers, changes everything downstream. Regularization is how you trade training fit for generalization.',
    mechanism: [
      {
        title: 'Match loss to the output distribution',
        detail:
          'MSE for Gaussian noise regression, MAE/Huber for robust regression, binary cross-entropy for probabilities, categorical cross-entropy for classes.',
      },
      {
        title: 'Add explicit capacity penalties',
        detail:
          'L2 (weight decay) shrinks weights smoothly; L1 pushes sparse weights; dropout randomly masks activations during training.',
      },
      {
        title: 'Constrain training with early stopping and data',
        detail:
          'Stop on validation, augment data, or add noise — often the most effective regularizers.',
      },
      {
        title: 'Tune regularization strength on validation',
        detail:
          'Sweep lambda or dropout on a log scale, check both train and validation curves, and never tune on the test set.',
      },
    ],
    code: {
      label: 'Huber loss with L2 weight decay in PyTorch',
      language: 'python',
      code: `import torch
import torch.nn as nn

loss_fn = nn.HuberLoss(delta=1.0)
optimizer = torch.optim.AdamW(model.parameters(), lr=3e-4, weight_decay=1e-2)

for xb, yb in train_loader:
    pred = model(xb).squeeze(-1)
    loss = loss_fn(pred, yb)
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()`,
    },
    pitfalls: [
      'Using accuracy as a loss function for gradient-based training — it has no useful gradients.',
      'Adding heavy L2 everywhere when the real problem is a leakage or train/test distribution shift.',
    ],
    failureModes: [
      {
        symptom: 'A few outlier targets dominate regression training',
        cause: 'Squared error gives outliers quadratically large gradients.',
        fix: 'Inspect outliers, clean bad labels, or switch to Huber/quantile loss and clip targets.',
      },
      {
        symptom: 'Training loss is low but probabilities are miscalibrated',
        cause: 'Label smoothing or heavy regularization softened predictions without recalibration.',
        fix: 'Check reliability diagrams and recalibrate (Platt/isotonic) on a held-out calibration set.',
      },
    ],
    keyTerms: [
      { term: 'Weight decay', definition: 'An L2 penalty on weights that discourages overly large parameters.' },
      { term: 'Huber loss', definition: 'A loss that behaves quadratically near zero and linearly for large errors.' },
      { term: 'Calibration', definition: 'How closely predicted probabilities match observed frequencies.' },
    ],
    quiz: {
      question: 'Why is Huber loss often preferred over MSE when targets contain occasional extreme outliers?',
      options: [
        'It is always faster to compute',
        'Its gradient is bounded for large errors, so outliers do not dominate training',
        'It works only for classification',
        'It removes the need for validation data',
      ],
      answer: 1,
      explanation:
        'MSE grows quadratically, so a few large residuals can pull the model disproportionately. Huber switches to a linear penalty beyond delta, making training robust to outliers.',
    },
    interview: {
      question: 'What is the difference between L1 and L2 regularization in practice?',
      answer:
        'L1 tends to drive some coefficients exactly to zero, producing sparse feature selection. L2 smoothly shrinks all weights and handles correlated features better. ElasticNet combines both and is useful when features are correlated and sparse.',
    },
    related: ['bias-variance', 'linear-logistic', 'optimizers-schedules'],
    labRef: {
      href: '/concepts/bias-variance',
      label: 'Regularization explorer',
      note: 'Add L2 strength to a fitted curve and watch the validation error fall.',
    },
    widget: 'regularization',
  },
  {
    id: 'bias-variance',
    title: 'Bias, Variance & Overfitting',
    chapter: 'classical',
    difficulty: 'Beginner',
    minutes: 7,
    tags: ['overfitting', 'generalization', 'learning-curves'],
    summary:
      'Diagnose whether a model is underfitting or overfitting from learning curves, then apply the right fix.',
    mentalModel:
      'Expected error decomposes into bias (wrong assumptions), variance (sensitivity to the training sample), and irreducible noise. Simple models have high bias and low variance; complex models the reverse. The sweet spot minimizes validation error, not training error.',
    whyItMatters:
      'It tells you exactly what to do next: more data and less capacity for variance; richer features and more capacity for bias. Without this lens, teams add complexity blindly.',
    mechanism: [
      {
        title: 'Read the train–validation gap',
        detail:
          'High training error with similar validation error is underfitting (bias). Low training error with much worse validation error is overfitting (variance).',
      },
      {
        title: 'Plot learning curves over dataset size',
        detail:
          'If validation error is still falling with more data, collect more; if both curves plateau far apart, reduce complexity or regularize.',
      },
      {
        title: 'Sweep capacity and record both errors',
        detail:
          'Vary polynomial degree, tree depth, or hidden units; watch the U-shaped validation curve.',
      },
      {
        title: 'Apply the targeted fix and re-check',
        detail:
          'Variance: regularization, more data, augmentation, early stopping. Bias: better features, larger model, less regularization.',
      },
    ],
    code: {
      label: 'Learning-curve diagnostic for bias vs variance',
      language: 'python',
      code: `import numpy as np
from sklearn.model_selection import learning_curve

sizes, train_scores, val_scores = learning_curve(
    model, X, y, cv=5, scoring="roc_auc",
    train_sizes=np.linspace(0.1, 1.0, 6), n_jobs=-1,
)
tr, va = train_scores.mean(1), val_scores.mean(1)
print("gap at full data:", round(tr[-1] - va[-1], 3))
# large gap + high val -> variance; small gap + low val -> bias`,
    },
    pitfalls: [
      'Adding regularization to an underfitting model and calling it a day.',
      'Using a single random split to judge generalization instead of cross-validation or a robust holdout.',
    ],
    failureModes: [
      {
        symptom: 'Validation score improves with every added feature but production does not',
        cause: 'Feature selection or model selection is overfitting the same validation set.',
        fix: 'Use nested cross-validation or a separate final test set and limit adaptive reuse of validation.',
      },
      {
        symptom: 'Model performs poorly on both train and validation',
        cause: 'High bias — the model or features are too weak for the relationship.',
        fix: 'Add informative features/interactions, relax regularization, or increase model capacity.',
      },
    ],
    keyTerms: [
      { term: 'Bias', definition: 'Systematic error from overly simple model assumptions.' },
      { term: 'Variance', definition: 'Error from sensitivity to fluctuations in the training sample.' },
      { term: 'Learning curve', definition: 'A plot of train and validation error as training set size grows.' },
    ],
    quiz: {
      question: 'Train AUC is 0.99 and validation AUC is 0.71. Which fix is most appropriate?',
      options: [
        'Increase model capacity',
        'Reduce variance: regularize, simplify or gather more data, and verify there is no leakage',
        'Lower the validation threshold to 0.3',
        'Remove cross-validation',
      ],
      answer: 1,
      explanation:
        'The large train–validation gap signals variance. Simplify or regularize the model, add data or augmentation, and check for leakage before assuming you need more complexity.',
    },
    interview: {
      question: 'Validation error is still decreasing as you increase training set size. What does that suggest?',
      answer:
        'The model is variance-limited on the current data size: more representative data is likely to help. If both curves have plateaued close together at a high error, the model is bias-limited and needs better features or capacity.',
    },
    related: ['trees-ensembles', 'loss-regularization', 'cross-validation'],
    labRef: {
      href: '/concepts/bias-variance',
      label: 'Bias–variance explorer',
      note: 'Slide model degree from underfit to overfit and inspect both error curves.',
    },
    widget: 'bias-variance',
  },
  {
    id: 'metrics-thresholds',
    title: 'Metrics, Thresholds & ROC/PR',
    chapter: 'classical',
    difficulty: 'Intermediate',
    minutes: 9,
    tags: ['metrics', 'roc', 'precision-recall'],
    summary:
      'Select evaluation metrics and operating thresholds that match costs, class balance, and decision capacity.',
    mentalModel:
      'A classifier outputs scores; a threshold turns scores into decisions. ROC curves show trade-offs across all thresholds and are insensitive to base rate; precision–recall curves focus on the positive class. Choose the metric from the decision, and report a confusion matrix at the deployed threshold.',
    whyItMatters:
      'AUC can look strong while the actual alert queue is unusable. Metric choices determine which model wins, which errors are made, and how the system is monitored in production.',
    mechanism: [
      {
        title: 'Start from the cost matrix',
        detail:
          'Write the cost of false positives, false negatives, and review capacity; this defines the objective and the threshold.',
      },
      {
        title: 'Pick discrimination and operating metrics',
        detail:
          'Use ROC AUC or PR AUC for ranking quality, then precision, recall, F1, or lift at the chosen operating point.',
      },
      {
        title: 'Tune the threshold on validation',
        detail:
          'Sweep thresholds, pick the one meeting the cost or capacity constraint, and keep it versioned with the model.',
      },
      {
        title: 'Report slices and calibration',
        detail:
          'Break metrics down by important segments, inspect confidence intervals, and check probability calibration.',
      },
    ],
    code: {
      label: 'Choose the threshold from a precision floor',
      language: 'python',
      code: `import numpy as np
from sklearn.metrics import precision_recall_curve

precision, recall, thresholds = precision_recall_curve(y_val, scores)
ok = np.where(precision[:-1] >= 0.90)[0]
best = ok[np.argmax(recall[ok])]
threshold = thresholds[best]
print(f"threshold={threshold:.3f} recall={recall[best]:.3f} precision={precision[best]:.3f}")`,
    },
    pitfalls: [
      'Reporting a single accuracy number on an imbalanced dataset.',
      'Tuning the threshold on the test set or failing to update it when the base rate changes.',
    ],
    failureModes: [
      {
        symptom: 'The model ranks well but the alert queue is mostly false positives',
        cause: 'The deployed threshold was left at 0.5 and precision at that operating point is low.',
        fix: 'Tune the threshold to the review capacity/precision target and recheck expected volume at current traffic.',
      },
      {
        symptom: 'A recalibrated model changes alert volume massively with similar AUC',
        cause: 'AUC is rank-based; thresholded decisions depend on probability calibration.',
        fix: 'Monitor score distributions and calibration after retraining; recalibrate before moving the threshold.',
      },
    ],
    keyTerms: [
      { term: 'ROC AUC', definition: 'Probability a random positive outranks a random negative, across all thresholds.' },
      { term: 'PR AUC', definition: 'Area under precision–recall curve; emphasizes positive-class performance.' },
      { term: 'Operating threshold', definition: 'The score cutoff converted into a positive decision.' },
    ],
    quiz: {
      question: 'Why is ROC AUC misleading when positives are extremely rare and false positives are costly?',
      options: [
        'It requires labels for every row',
        'A large true-negative pool keeps the false-positive rate tiny, hiding a poor precision in the positive predictions',
        'It only works for regression',
        'It cannot be computed from probabilities',
      ],
      answer: 1,
      explanation:
        'FPR divides false positives by all negatives. With millions of negatives, thousands of false positives still look like a tiny FPR while precision in the alert queue collapses. Use PR metrics and inspect the confusion matrix at your threshold.',
    },
    interview: {
      question: 'How do you choose between ROC AUC and PR AUC?',
      answer:
        'Use PR AUC when positives are rare or when the positive class/precision of alerts is the decision focus. Use ROC AUC for balanced problems or when you care about ranking across both classes and threshold will be tuned later. Always also report the operating point.',
    },
    related: ['class-imbalance', 'ml-problem-framing', 'online-evaluation'],
    labRef: {
      href: '/labs/evaluation',
      label: 'Evaluation lab',
      note: 'Drag the threshold, watch ROC/PR curves and confusion matrix update.',
    },
    widget: 'thresholds',
  },
  {
    id: 'cross-validation',
    title: 'Cross-Validation & Model Selection',
    chapter: 'classical',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['cross-validation', 'nested-cv', 'selection'],
    summary:
      'Estimate generalization reliably and tune hyperparameters without leaking selection bias.',
    mentalModel:
      'A single split has variance. K-fold cross-validation averages across folds for a steadier estimate, but every time you choose a model using the same validation scheme, you bias it. Nested CV separates hyperparameter selection inside folds from the outer performance estimate.',
    whyItMatters:
      'Teams that compare dozens of models on one holdout overfit the holdout. Correct cross-validation keeps model selection honest, especially with small or grouped data.',
    mechanism: [
      {
        title: 'Choose folds that respect data structure',
        detail:
          'Use stratified k-fold for imbalance, group folds for repeated entities, and forward-chaining time splits for temporal data.',
      },
      {
        title: 'Put preprocessing inside each fold',
        detail:
          'Wrap scalers, encoders, samplers, and feature selection in a pipeline so each fold fits only on its training portion.',
      },
      {
        title: 'Use nested CV for tuning and reporting',
        detail:
          'Inner folds select hyperparameters; outer folds estimate performance of the selection procedure.',
      },
      {
        title: 'Compare uncertainty, not just means',
        detail:
          'Report standard deviation across folds and prefer simpler models when differences are within noise.',
      },
    ],
    code: {
      label: 'Stratified nested CV with scikit-learn',
      language: 'python',
      code: `from sklearn.model_selection import StratifiedKFold, GridSearchCV, cross_val_score
from sklearn.ensemble import RandomForestClassifier

inner = StratifiedKFold(n_splits=3, shuffle=True, random_state=42)
outer = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

search = GridSearchCV(
    RandomForestClassifier(random_state=42),
    {"max_depth": [4, 8, None], "min_samples_leaf": [1, 5, 20]},
    cv=inner, scoring="roc_auc", n_jobs=-1,
)
scores = cross_val_score(search, X, y, cv=outer, scoring="roc_auc")
print(f"nested CV AUC = {scores.mean():.3f} ± {scores.std():.3f}")`,
    },
    pitfalls: [
      'Using KFold on time series or grouped data, causing leakage across folds.',
      'Reporting the best hyperparameter score from the same folds used to pick it.',
    ],
    failureModes: [
      {
        symptom: 'CV score is 0.95 but the final test score is 0.78',
        cause: 'Repeated model selection on the same folds overfit the validation estimate.',
        fix: 'Hold out an untouched final test set and use nested CV for tuning and model selection.',
      },
      {
        symptom: 'Fold scores swing wildly across folds',
        cause: 'Small dataset, leakage across grouped rows, or unstable model.',
        fix: 'Use grouped/stratified folds, increase repeats, inspect per-fold distributions, and prefer simpler models if variance remains high.',
      },
    ],
    keyTerms: [
      { term: 'K-fold CV', definition: 'Training k times, each time holding out a different fold for validation.' },
      { term: 'Nested CV', definition: 'An inner CV loop for tuning inside an outer loop that estimates generalization.' },
      { term: 'GroupKFold', definition: 'Cross-validation that keeps all rows of an entity in the same fold.' },
    ],
    quiz: {
      question: 'You have 500 repeated measurements from 50 users. Which cross-validation scheme is safest?',
      options: [
        'Standard KFold on all 500 rows',
        'GroupKFold grouped by user so each user appears in only one fold at a time',
        'TimeSeriesSplit regardless of timestamp',
        'Random 10-fold with shuffling',
      ],
      answer: 1,
      explanation:
        'Repeated rows from the same user are correlated. GroupKFold prevents the same user\'s data appearing in both training and validation, avoiding optimistic bias.',
    },
    interview: {
      question: 'When is a single holdout set acceptable instead of cross-validation?',
      answer:
        'When the dataset is large enough that holdout variance is small, especially with a time-based deployment split, and when you are not repeatedly tuning on it. Even then, keep a final untouched test set for the last evaluation.',
    },
    related: ['data-splits-leakage', 'bias-variance', 'experiment-tracking-repro'],
    labRef: {
      href: '/concepts/bias-variance',
      label: 'Validation explorer',
      note: 'Toggle CV on and off to see how a single split misleads.',
    },
    widget: 'cross-val',
  },

  // -------------------------------------------------------------------------
  // Chapter 3 — Deep Learning & Representation
  // -------------------------------------------------------------------------
  {
    id: 'neural-networks',
    title: 'Neural Networks & Backpropagation',
    chapter: 'deep',
    difficulty: 'Intermediate',
    minutes: 9,
    tags: ['neural-networks', 'backprop', 'pytorch'],
    summary:
      'Understand stacked linear layers with non-linear activations and the chain rule that trains them.',
    mentalModel:
      'Each layer computes an affine transform followed by a non-linearity. The network is a composable function whose parameters are adjusted by backpropagation: compute the loss, propagate gradients backward via the chain rule, and step opposite the gradient.',
    whyItMatters:
      'Deep learning is the substrate for modern vision, speech, and language models. Understanding forward/backward mechanics lets you debug vanishing gradients, bad losses, and shape bugs instead of guessing.',
    mechanism: [
      {
        title: 'Forward pass computes activations',
        detail:
          'Each layer multiplies inputs by weights, adds bias, and applies a non-linearity such as ReLU or GELU.',
      },
      {
        title: 'Loss measures the prediction gap',
        detail:
          'Cross-entropy, MSE, or contrastive objectives produce a scalar whose gradient signals how to change outputs.',
      },
      {
        title: 'Backprop applies the chain rule',
        detail:
          'Starting from the loss, gradients flow backward through each layer, reusing saved intermediate activations.',
      },
      {
        title: 'Optimizer updates parameters',
        detail:
          'The optimizer applies gradients to weights, typically with momentum or adaptive scaling, in mini-batches.',
      },
    ],
    code: {
      label: 'A complete training step in PyTorch',
      language: 'python',
      code: `import torch
import torch.nn as nn

model = nn.Sequential(
    nn.Linear(20, 64), nn.ReLU(),
    nn.Linear(64, 32), nn.ReLU(),
    nn.Linear(32, 1),
)
loss_fn = nn.BCEWithLogitsLoss()
opt = torch.optim.Adam(model.parameters(), lr=1e-3)

for xb, yb in loader:
    logits = model(xb).squeeze(-1)
    loss = loss_fn(logits, yb.float())
    opt.zero_grad()
    loss.backward()
    opt.step()`,
    },
    pitfalls: [
      'Leaving out the non-linearity — multiple linear layers collapse into one linear map.',
      'Forgetting to zero gradients between steps, accumulating stale gradients silently.',
    ],
    failureModes: [
      {
        symptom: 'Loss stays flat from the first step',
        cause: 'Learning rate is wildly off, inputs are unnormalized, or a non-linearity is missing.',
        fix: 'Check data scaling, print gradient norms per layer, and run a tiny overfit test on 32 examples.',
      },
      {
        symptom: 'Loss is NaN after a few steps',
        cause: 'Exploding gradients or log(0) in a custom loss.',
        fix: 'Add gradient clipping, use numerically stable losses (BCEWithLogits), and lower the learning rate.',
      },
    ],
    keyTerms: [
      { term: 'Backpropagation', definition: 'Reverse-mode automatic differentiation of the loss with respect to parameters.' },
      { term: 'Gradient clipping', definition: 'Scaling gradients so their norm stays below a threshold.' },
      { term: 'Mini-batch', definition: 'A small subset of training examples processed per optimizer step.' },
    ],
    quiz: {
      question: 'Why must every hidden layer include a non-linear activation?',
      options: [
        'To make training slower',
        'Without it, stacked linear layers collapse into a single linear transformation',
        'To increase parameter count',
        'To prevent overfitting automatically',
      ],
      answer: 1,
      explanation:
        'The composition of linear functions is linear. Non-linear activations between layers are what allow a network to approximate complex non-linear functions.',
    },
    interview: {
      question: 'How would you debug a neural network whose loss is not decreasing?',
      answer:
        'Verify labels and input scaling, try to overfit a small batch to prove the model can learn, inspect gradient norms, check the loss/activation pairing (sigmoid+BCE or logits), and tune the learning rate. A tiny overfit test isolates optimization bugs from data bugs.',
    },
    related: ['optimizers-schedules', 'initialization-normalization', 'sequence-attention'],
    labRef: {
      href: '/labs/training',
      label: 'Training lab',
      note: 'Train a real two-layer network on 2D datasets and watch the decision boundary move.',
    },
    widget: 'neural-forward',
  },
  {
    id: 'optimizers-schedules',
    title: 'Optimizers, LR Schedules & Clipping',
    chapter: 'deep',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['optimizer', 'adam', 'learning-rate'],
    summary:
      'Choose optimizers, learning-rate schedules, and gradient clipping that make deep training converge stably.',
    mentalModel:
      'SGD steps along the raw gradient; momentum accumulates velocity to cross valleys; Adam adapts per-parameter step sizes from gradient moments. A learning-rate schedule warms up and then decays so large early steps do not destroy pretrained weights and late small steps settle into a minimum.',
    whyItMatters:
      'The same architecture can fail or reach strong accuracy depending on optimizer and schedule. Learning-rate selection is the single highest-leverage training hyperparameter.',
    mechanism: [
      {
        title: 'Start with AdamW for transformers, SGD for vision',
        detail:
          'AdamW is robust for sparse/LLM gradients; SGD with momentum often generalizes slightly better for CNNs when tuned.',
      },
      {
        title: 'Warm up then decay',
        detail:
          'Linear warmup stabilizes early training; cosine or inverse-sqrt decay reduces noise as you approach convergence.',
      },
      {
        title: 'Clip gradient norms',
        detail:
          'Clip global norm to 1.0 (typical for LLMs) to prevent occasional explosion from bad batches.',
      },
      {
        title: 'Tune LR with a range test or short sweeps',
        detail:
          'Find the largest stable LR before divergence, then combine with weight decay and validation early stopping.',
      },
    ],
    code: {
      label: 'AdamW with cosine schedule and warmup in PyTorch',
      language: 'python',
      code: `import torch
from torch.optim.lr_scheduler import LambdaLR

opt = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=0.01)

def lr_lambda(step: int) -> float:
    warmup, total = 500, 20_000
    if step < warmup:
        return step / warmup
    progress = (step - warmup) / max(1, total - warmup)
    return 0.5 * (1 + __import__("math").cos(__import__("math").pi * progress))

sched = LambdaLR(opt, lr_lambda)
torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)`,
    },
    pitfalls: [
      'Using Adam with heavy L2 in the loss instead of AdamW decoupled weight decay.',
      'Changing warmup or LR without logging step-level loss and gradient norms.',
    ],
    failureModes: [
      {
        symptom: 'Training diverges right after warmup or during fine-tuning',
        cause: 'Peak learning rate is too high for the model/batch size.',
        fix: 'Lower peak LR, extend warmup, add gradient clipping, and verify loss scale for mixed precision.',
      },
      {
        symptom: 'Validation loss oscillates and never settles',
        cause: 'Constant high LR or no decay in the final phase.',
        fix: 'Add cosine decay to a small fraction of peak LR and select the best validation checkpoint.',
      },
    ],
    keyTerms: [
      { term: 'AdamW', definition: 'Adam with decoupled weight decay, widely used for transformer training.' },
      { term: 'Warmup', definition: 'Gradually increasing the learning rate from near zero at training start.' },
      { term: 'Cosine decay', definition: 'A smooth schedule that lowers learning rate following a cosine curve.' },
    ],
    quiz: {
      question: 'Why is warmup especially important when fine-tuning a pretrained transformer?',
      options: [
        'It increases parameter count',
        'Early large adaptive steps can destabilize or overwrite pretrained weights before gradients settle',
        'It removes the need for validation data',
        'It replaces weight decay',
      ],
      answer: 1,
      explanation:
        'Adam stores zero moments initially; early updates can be large and noisy. Warmup lets moment estimates stabilize and protects pretrained representations from sudden damage.',
    },
    interview: {
      question: 'You double the global batch size during LLM pretraining. What happens to the learning rate, and why?',
      answer:
        'Typically you scale the learning rate up (roughly linearly or by square root depending on regime) because larger batches average gradients and reduce noise, allowing larger steps. Warmup also often needs revisiting.',
    },
    related: ['neural-networks', 'initialization-normalization', 'model-serving-inference'],
    labRef: {
      href: '/labs/training',
      label: 'Training lab',
      note: 'Try a too-high learning rate and watch the loss explode versus converge.',
    },
    widget: 'optimizer',
  },
  {
    id: 'initialization-normalization',
    title: 'Initialization, Normalization & Residuals',
    chapter: 'deep',
    difficulty: 'Advanced',
    minutes: 8,
    tags: ['initialization', 'layernorm', 'residuals'],
    summary:
      'Keep signal and gradient variance stable across deep networks with proper init, normalization, and residual paths.',
    mentalModel:
      'In a deep chain of layers, variance compounds multiplicatively. Initialization sets weights so activations start near unit variance; normalization re-centers and rescales inside the network; residual connections add an identity path so gradients and signals flow around deep stacks.',
    whyItMatters:
      'Without variance control, deep networks vanish or explode before learning. These techniques are why 100-layer models train at all.',
    mechanism: [
      {
        title: 'Initialize for fan-in and activation',
        detail:
          'He init for ReLU-like activations, Xavier/Glorot for tanh, and small scaled normal init for transformer projections.',
      },
      {
        title: 'Normalize activations or gradients',
        detail:
          'BatchNorm stabilizes CNNs; LayerNorm/RMSNorm normalizes per example and works for sequences and transformers.',
      },
      {
        title: 'Add residual connections',
        detail:
          'x + F(x) gives gradients an identity highway and lets layers learn refinements rather than full transforms.',
      },
      {
        title: 'Place normalization consistently',
        detail:
          'Pre-norm transformers are easier to train deep; post-norm needs careful warmup. Keep train and eval behavior aligned for BatchNorm.',
      },
    ],
    code: {
      label: 'Residual block with pre-normalization',
      language: 'python',
      code: `import torch.nn as nn

class Block(nn.Module):
    def __init__(self, d: int):
        super().__init__()
        self.norm = nn.LayerNorm(d)
        self.ff = nn.Sequential(
            nn.Linear(d, 4 * d), nn.GELU(), nn.Linear(4 * d, d)
        )

    def forward(self, x):
        return x + self.ff(self.norm(x))  # pre-norm residual`,
    },
    pitfalls: [
      'Copying initialization or normalization from one architecture to another without checking activation functions.',
      'Forgetting model.eval() before inference, leaving dropout and BatchNorm in training mode.',
    ],
    failureModes: [
      {
        symptom: 'Deep network gradients shrink to near zero in early layers',
        cause: 'Poor initialization or vanishing gradients through saturating activations.',
        fix: 'Use He/Xavier init, swap to ReLU/GELU residuals, add normalization, and inspect per-layer gradient norms.',
      },
      {
        symptom: 'Model performs well in training but badly in evaluation with BatchNorm',
        cause: 'Batch statistics at eval differ from mini-batch stats, or eval mode was not set.',
        fix: 'Call model.eval(), verify running statistics were updated, and consider GroupNorm or LayerNorm for small batches.',
      },
    ],
    keyTerms: [
      { term: 'He initialization', definition: 'Variance-scaled init for ReLU networks keeping activation variance stable.' },
      { term: 'LayerNorm', definition: 'Normalizing features per example across a layer\'s activations.' },
      { term: 'Residual connection', definition: 'Adding a block\'s input to its output so gradients bypass layers.' },
    ],
    quiz: {
      question: 'What problem do residual connections primarily solve in very deep networks?',
      options: [
        'They reduce the number of parameters',
        'They give gradients and activations an identity path, making optimization of deep stacks easier',
        'They eliminate the need for normalization',
        'They convert regression into classification',
      ],
      answer: 1,
      explanation:
        'Residual paths let information and gradients flow directly through the network, alleviating vanishing gradients and making deep models trainable.',
    },
    interview: {
      question: 'Why do transformers typically use LayerNorm instead of BatchNorm?',
      answer:
        'Sequence batches have variable lengths and padding, so batch statistics are noisy and leak across examples. LayerNorm computes statistics per token/example, behaves identically at train and inference, and fits parallel sequence processing.',
    },
    related: ['neural-networks', 'optimizers-schedules', 'sequence-attention'],
    labRef: {
      href: '/labs/training',
      label: 'Training lab',
      note: 'Watch activation stability and loss convergence by adjusting hidden width and learning rate.',
    },
    widget: 'init-norm',
  },
  {
    id: 'cnns-vision',
    title: 'CNNs & Vision Encoders',
    chapter: 'deep',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['cnn', 'vision', 'convolution'],
    summary:
      'Use local receptive fields, weight sharing, and hierarchical pooling to process images efficiently.',
    mentalModel:
      'A convolution slides a small learned filter over the input, sharing weights at every position. Stacking convolutions grows the receptive field from edges to textures to objects. Pooling or striding reduces spatial resolution while increasing channel capacity.',
    whyItMatters:
      'Convolutional inductive bias — locality and translation equivariance — makes vision models data-efficient. Even modern vision transformers often use convolutional stems or patch convolutions.',
    mechanism: [
      {
        title: 'Slide learned kernels over the input',
        detail:
          'Each filter produces a feature map; padding preserves spatial size and stride controls downsampling.',
      },
      {
        title: 'Stack blocks to grow receptive field',
        detail:
          'Conv → norm → activation → residual blocks extract increasingly abstract features.',
      },
      {
        title: 'Downsample and expand channels',
        detail:
          'Pooling or strided convolutions reduce width/height while channels encode richer semantics.',
      },
      {
        title: 'Aggregate for prediction or transfer',
        detail:
          'Global average pooling feeds a classifier head, or the backbone provides frozen features for fine-tuning.',
      },
    ],
    code: {
      label: 'A convolutional block in PyTorch',
      language: 'python',
      code: `import torch.nn as nn

block = nn.Sequential(
    nn.Conv2d(3, 32, kernel_size=3, padding=1),
    nn.BatchNorm2d(32),
    nn.ReLU(inplace=True),
    nn.MaxPool2d(2),  # 224 -> 112
    nn.Conv2d(32, 64, kernel_size=3, padding=1),
)
# output shape for 224x224 input: [B, 64, 112, 112]`,
    },
    pitfalls: [
      'Flattening large feature maps into a huge dense layer, exploding parameter count.',
      'Using data augmentation that changes labels (for example arbitrary crops on centered digits).',
    ],
    failureModes: [
      {
        symptom: 'Validation accuracy jumps around wildly with BatchNorm and small batches',
        cause: 'Batch statistics are noisy with batch size 2–8 in late layers.',
        fix: 'Use GroupNorm/LayerNorm, freeze BatchNorm in fine-tuning, or increase effective batch size with gradient accumulation.',
      },
      {
        symptom: 'Model works on centered objects but fails on off-center photos',
        cause: 'Training data lacked translation/crop augmentation and the head over-relied on position.',
        fix: 'Add random resized crops, flips, and translation augmentation, and test on shifted validation sets.',
      },
    ],
    keyTerms: [
      { term: 'Receptive field', definition: 'The region of the input that influences a given output unit.' },
      { term: 'Weight sharing', definition: 'Using the same filter parameters across all spatial positions.' },
      { term: 'Feature map', definition: 'The spatial activation output produced by one convolutional filter.' },
    ],
    quiz: {
      question: 'What is the main inductive bias a convolution adds compared to a fully connected layer on pixels?',
      options: [
        'It ignores spatial structure',
        'It assumes local patterns matter and should be detected consistently across positions via shared weights',
        'It removes the need for activation functions',
        'It only works on text',
      ],
      answer: 1,
      explanation:
        'Convolutions share weights across positions and connect locally, encoding translation equivariance and reducing parameters dramatically.',
    },
    interview: {
      question: 'How do you compute the output size of a convolution layer?',
      answer:
        'Output = floor((input + 2*padding - kernel_size) / stride) + 1. For kernel 3, padding 1, stride 1 the spatial size is preserved; stride 2 roughly halves it.',
    },
    related: ['neural-networks', 'transfer-finetuning', 'initialization-normalization'],
    labRef: {
      href: '/labs/training',
      label: 'Training lab',
      note: 'See how learned boundaries separate non-linear 2D classes.',
    },
    widget: 'conv',
  },
  {
    id: 'sequence-attention',
    title: 'Sequence Models & Attention',
    chapter: 'deep',
    difficulty: 'Advanced',
    minutes: 9,
    tags: ['attention', 'transformer', 'sequences'],
    summary:
      'Replace recurrent bottlenecks with scaled dot-product attention and parallel transformer blocks.',
    mentalModel:
      'Attention lets every token query all other tokens and weighted-sum their values. Query–key similarity decides where to look; values carry content. Multi-head attention runs several subspaces in parallel, and stacking blocks with residuals, LayerNorm, and an MLP builds a transformer.',
    whyItMatters:
      'Attention is the core operation behind modern LLMs, vision transformers, and speech models. Understanding shapes and scaling demystifies the architecture.',
    mechanism: [
      {
        title: 'Project tokens into Q, K, V',
        detail:
          'Each token embedding is linearly projected to queries, keys, and values of size d_k.',
      },
      {
        title: 'Compute scaled dot-product scores',
        detail:
          'Multiply Q by Kᵀ, divide by sqrt(d_k) to keep softmax stable, mask future tokens when needed, and apply softmax.',
      },
      {
        title: 'Weighted sum of values and multi-head mixing',
        detail:
          'Attention weights combine V; concatenated heads are projected back to the model width.',
      },
      {
        title: 'Stack blocks with position and MLP',
        detail:
          'Positional encoding injects order; each block applies attention, LayerNorm/residual, and a feed-forward MLP.',
      },
    ],
    code: {
      label: 'Scaled dot-product attention in PyTorch',
      language: 'python',
      code: `import math, torch
import torch.nn.functional as F

def attention(q, k, v, mask=None):
    scores = torch.matmul(q, k.transpose(-2, -1)) / math.sqrt(q.size(-1))
    if mask is not None:
        scores = scores.masked_fill(mask == 0, float("-inf"))
    weights = F.softmax(scores, dim=-1)
    return torch.matmul(weights, v), weights

# q,k,v shapes: [batch, heads, seq, d_head]`,
    },
    pitfalls: [
      'Forgetting the 1/sqrt(d_k) scale, which saturates softmax and kills gradients.',
      'Leaking future tokens in causal language modeling by omitting the causal mask.',
    ],
    failureModes: [
      {
        symptom: 'Loss goes NaN or attention weights become one-hot and gradients vanish',
        cause: 'Scores are too large before softmax (missing scaling, bad init, or mixed precision overflow).',
        fix: 'Scale by sqrt(d_k), use stable softmax, check logits in fp32, and verify masks use -inf before softmax.',
      },
      {
        symptom: 'Model generates future tokens during training and loss collapses',
        cause: 'Causal mask is missing or wrong shape/broadcast.',
        fix: 'Apply an upper-triangular causal mask to scores and add a unit test that position i never attends to j > i.',
      },
    ],
    keyTerms: [
      { term: 'Query, Key, Value', definition: 'Learned projections where queries match keys and mix values.' },
      { term: 'Causal mask', definition: 'A mask preventing positions from attending to future tokens.' },
      { term: 'Multi-head attention', definition: 'Parallel attention heads capturing different representation subspaces.' },
    ],
    quiz: {
      question: 'Why divide attention scores by sqrt(d_k) before softmax?',
      options: [
        'To make the model smaller',
        'Dot products grow with dimension; scaling keeps softmax in a responsive range and stabilizes gradients',
        'To remove positional information',
        'To enforce causality',
      ],
      answer: 1,
      explanation:
        'The variance of a dot product of d_k roughly unit-variance vectors scales with d_k. Without scaling, large scores saturate softmax and produce tiny gradients.',
    },
    interview: {
      question: 'What is the computational cost of self-attention with sequence length n, and how do efficient variants address it?',
      answer:
        'Standard attention is O(n² d) for the score matrix and memory. Efficient variants use sparsity/local windows, linear attention approximations, low-rank projections, or IO-aware kernels like FlashAttention that reduce memory traffic while keeping exact attention.',
    },
    related: ['neural-networks', 'tokenization-embeddings', 'initialization-normalization'],
    labRef: {
      href: '/labs/training',
      label: 'Training lab',
      note: 'Experiment with width and learning rate to see optimization dynamics.',
    },
    widget: 'attention',
  },
  {
    id: 'transfer-finetuning',
    title: 'Transfer Learning & Fine-Tuning',
    chapter: 'deep',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['transfer', 'fine-tuning', 'freezing'],
    summary:
      'Reuse pretrained representations and adapt them with linear probes, partial unfreezing, or full fine-tuning.',
    mentalModel:
      'Pretrained models encode general features learned from massive data. With a small target dataset, freeze the backbone and train a head (linear probe). With more data, unfreeze some layers with a small learning rate. Full fine-tuning risks catastrophic forgetting and overfitting if data is small.',
    whyItMatters:
      'Most real-world teams do not pretrain from scratch. Choosing how much to fine-tune controls data requirements, compute cost, and catastrophic forgetting.',
    mechanism: [
      {
        title: 'Match the target domain to pretraining',
        detail:
          'Natural images transfer well from ImageNet; medical scans and code may need more adaptation.',
      },
      {
        title: 'Start with a frozen linear probe',
        detail:
          'Freeze the backbone, cache embeddings, and train a logistic regression head to measure representation quality cheaply.',
      },
      {
        title: 'Unfreeze progressively with discriminative LRs',
        detail:
          'Use lower learning rates for early layers and higher for the head; add warmup and early stopping.',
      },
      {
        title: 'Prevent forgetting and overfitting',
        detail:
          'Use augmentation, weight decay, mixup, few-epoch training, or parameter-efficient adapters like LoRA.',
      },
    ],
    code: {
      label: 'Two-stage transfer: freeze then unfreeze',
      language: 'python',
      code: `# Stage 1: linear probe on cached features
for p in backbone.parameters():
    p.requires_grad = False
head = torch.nn.Linear(backbone_dim, num_classes)
# train head only for a few epochs

# Stage 2: unfreeze top block with smaller LR
for p in backbone.parameters():
    p.requires_grad = True
opt = torch.optim.AdamW([
    {"params": backbone.parameters(), "lr": 1e-5},
    {"params": head.parameters(), "lr": 1e-3},
], weight_decay=0.01)`,
    },
    pitfalls: [
      'Fine-tuning all layers on a tiny dataset with a large learning rate.',
      'Forgetting to switch BatchNorm layers to eval mode and use small LR when unfreezing CNNs.',
    ],
    failureModes: [
      {
        symptom: 'Fine-tuned model is worse than a linear probe',
        cause: 'Learning rate too high or too many epochs caused catastrophic forgetting.',
        fix: 'Lower backbone LR by 10–100×, train fewer epochs with early stopping, and mix in some pretraining-style regularization.',
      },
      {
        symptom: 'Model overfits to background shortcuts in the new dataset',
        cause: 'Small target set and insufficient augmentation/regularization.',
        fix: 'Add targeted augmentations, evaluate on slice/background-shifted holdouts, or collect more diverse examples.',
      },
    ],
    keyTerms: [
      { term: 'Linear probe', definition: 'Training only a new classification head on frozen backbone features.' },
      { term: 'Catastrophic forgetting', definition: 'Losing general pretrained capability after aggressive fine-tuning.' },
      { term: 'Discriminative learning rates', definition: 'Using smaller LRs for earlier layers and larger LRs for later layers.' },
    ],
    quiz: {
      question: 'You have only 300 labeled images for a 10-class task. What is the best first experiment?',
      options: [
        'Train a CNN from scratch with 100 epochs',
        'Extract frozen features from a pretrained backbone and train a regularized linear head',
        'Fine-tune all layers with a high learning rate',
        'Use random weights and a deeper MLP',
      ],
      answer: 1,
      explanation:
        'With very little labeled data, frozen pretrained features plus a simple regularized head avoid overfitting and establish a strong cheap baseline before trying deeper fine-tuning.',
    },
    interview: {
      question: 'How do you decide between a linear probe, LoRA, and full fine-tuning?',
      answer:
        'Start with a linear probe to test representation fit. If domain gap is moderate and data limited or serving must stay cheap, use parameter-efficient methods like LoRA. Use full fine-tuning when the domain shifts substantially, you have enough data/compute, and evaluation justifies the cost.',
    },
    related: ['cnns-vision', 'lora-peft', 'bias-variance'],
    labRef: {
      href: '/concepts/lora-peft',
      label: 'PEFT budget explorer',
      note: 'Compare parameter budgets across frozen, LoRA, and full fine-tuning.',
    },
    widget: 'finetune',
  },

  // -------------------------------------------------------------------------
  // Chapter 4 — LLM & Generative AI Engineering
  // -------------------------------------------------------------------------
  {
    id: 'tokenization-embeddings',
    title: 'Tokenization & Embeddings',
    chapter: 'llm',
    difficulty: 'Beginner',
    minutes: 8,
    tags: ['tokenizer', 'bpe', 'embeddings'],
    summary:
      'Understand how text becomes subword tokens and dense vectors, and why token budgets drive LLM cost and limits.',
    mentalModel:
      'Tokenizers split text into subword units using learned merge rules (BPE, SentencePiece). Each token maps to an integer ID and then to an embedding vector. The model sees tokens, not characters or words — which affects context limits, pricing, multilingual quality, and weird failure modes.',
    whyItMatters:
      'Token counts determine cost, latency, context fit, and truncation bugs. Token boundaries also explain why models miscount letters or mishandle rare languages and code.',
    mechanism: [
      {
        title: 'Normalize and pre-tokenize text',
        detail:
          'Unicode normalization and whitespace handling reduce inconsistent splits before subword merging.',
      },
      {
        title: 'Learn or apply subword merges',
        detail:
          'BPE greedily merges frequent byte/character pairs; SentencePiece operates directly on raw text and handles languages without spaces.',
      },
      {
        title: 'Convert tokens to embeddings',
        detail:
          'A lookup table maps each token ID to a dense vector that contextual layers refine using surrounding tokens.',
      },
      {
        title: 'Budget context and cost',
        detail:
          'Prompt, retrieved context, conversation history, and output share the context window; count tokens before sending requests.',
      },
    ],
    code: {
      label: 'Count tokens and budget a prompt with tiktoken',
      language: 'python',
      code: `import tiktoken

enc = tiktoken.encoding_for_model("gpt-4o-mini")
system = enc.encode("You are a careful support assistant.")
docs = enc.encode(retrieved_context)
user = enc.encode(question)
reserved_output = 512

total = len(system) + len(docs) + len(user) + reserved_output
print(f"input={len(system)+len(docs)+len(user)} tokens, reserved={reserved_output}, total={total}")
if total > 8192:
    docs = docs[: 8192 - (
        len(system) + len(user) + reserved_output
    )]`,
    },
    pitfalls: [
      'Estimating tokens as words × 1.3 for code, JSON, or non-English text and underestimating cost.',
      'Truncating text from the end when the critical instruction is in the system prompt or tail.',
    ],
    failureModes: [
      {
        symptom: 'API returns context-length exceeded errors only for some users',
        cause: 'Long documents plus chat history plus output reservation exceed the model window.',
        fix: 'Count tokens per request, reserve output budget, summarize or retrieve smaller chunks, and enforce hard limits before calling the API.',
      },
      {
        symptom: 'Embeddings cluster unrelated languages together or recall is poor',
        cause: 'Using a tokenizer/embedding model not aligned with the domain or language.',
        fix: 'Choose a multilingual or domain-specific embedding model and evaluate retrieval separately on real queries.',
      },
    ],
    keyTerms: [
      { term: 'BPE', definition: 'Byte-pair encoding that learns frequent subword merges from a corpus.' },
      { term: 'Token ID', definition: 'The integer index of a token in the model vocabulary.' },
      { term: 'Context window', definition: 'Maximum number of tokens a model can attend to in one call.' },
    ],
    quiz: {
      question: 'Why can the same sentence cost different amounts across models?',
      options: [
        'Because of network latency',
        'Different tokenizers create different token counts, and pricing/latency scale with tokens',
        'Because model temperature changes token count',
        'Because embeddings are counted instead',
      ],
      answer: 1,
      explanation:
        'Each model uses its own vocabulary and merge rules, so identical text splits into different token counts, changing cost and context usage.',
    },
    interview: {
      question: 'How would you estimate and control cost for a RAG assistant serving 20k requests a day?',
      answer:
        'Measure average input tokens (system + retrieved chunks + history) and output tokens per request with the actual tokenizer, multiply by traffic and per-token pricing, then cap retrieved chunk counts, summarize history, cache frequent queries, and route simple requests to smaller models.',
    },
    related: ['features-embeddings', 'prompt-context-engineering', 'rag-retrieval'],
    labRef: {
      href: '/labs/rag',
      label: 'RAG lab',
      note: 'Watch chunking change token counts and retrieval quality.',
    },
    widget: 'tokenizer',
  },
  {
    id: 'prompt-context-engineering',
    title: 'Prompt & Context Engineering',
    chapter: 'llm',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['prompting', 'context', 'structured-output'],
    summary:
      'Design system instructions, context assembly, examples, and output schemas for reliable LLM behavior.',
    mentalModel:
      'A prompt is a program written in natural language plus context data. The model has no memory and no hidden policy unless you provide it: role, task, constraints, relevant context, examples, and output schema. Context engineering decides what enters the window and in what order.',
    whyItMatters:
      'Prompt quality sets the reliability ceiling of LLM applications. Structured prompts with explicit context and schemas are testable; vague prompts are not.',
    mechanism: [
      {
        title: 'Separate instructions, context, and input',
        detail:
          'Use clear delimiters and roles: stable system rules, retrieved context with source ids, then the user request.',
      },
      {
        title: 'Give constraints and an output schema',
        detail:
          'Require JSON matching a schema, specify refusal behavior when evidence is missing, and cap response length.',
      },
      {
        title: 'Curate context instead of stuffing',
        detail:
          'Include only relevant chunks and recent turns; truncate or summarize old history with explicit rules.',
      },
      {
        title: 'Version and evaluate prompts',
        detail:
          'Store prompts in version control, test changes on golden sets, and log prompt version with outputs.',
      },
    ],
    code: {
      label: 'Structured prompt with delimited context and schema',
      language: 'python',
      code: `PROMPT = """You answer questions about internal policy using ONLY the context.
If the context does not contain the answer, reply with {"answer": null, "reason": "insufficient_context"}.
Return JSON: {"answer": string, "citations": [string], "confidence": "low"|"medium"|"high"}.

<context>
{context_with_source_ids}
</context>

Question: {question}
JSON:"""

messages = [
    {"role": "system", "content": "You are a precise policy assistant."},
    {"role": "user", "content": PROMPT.format(
        context_with_source_ids=context_block, question=question)},
]`,
    },
    pitfalls: [
      'Putting user input before system rules so the model treats injected text as instructions.',
      'Asking for JSON in prose without validating it against a schema or repairing invalid outputs.',
    ],
    failureModes: [
      {
        symptom: 'Model answers fluently from parametric memory even when context lacks evidence',
        cause: 'Instruction does not require abstention or citation; prompt says "answer" without grounding rule.',
        fix: 'Require claims to cite source ids and return null/insufficient_context when unsupported; evaluate faithfulness separately.',
      },
      {
        symptom: 'A prompt works for top users but breaks for long conversations',
        cause: 'History grows without a token budget or summarization policy.',
        fix: 'Reserve token budgets per section, summarize old turns, and maintain durable facts in a structured state.',
      },
    ],
    keyTerms: [
      { term: 'Context window budget', definition: 'The token allocation across system, history, retrieval, input, and output.' },
      { term: 'Grounding', definition: 'Constraining generation to provided sources and citing them.' },
      { term: 'Structured output', definition: 'Constrained generation that matches a machine-validated schema.' },
    ],
    quiz: {
      question: 'Which prompt pattern best reduces hallucinated policy answers?',
      options: [
        'Ask the model to be creative and confident',
        'Provide delimited evidence with source IDs and require null/abstain when evidence is missing',
        'Remove the system prompt to save tokens',
        'Increase temperature',
      ],
      answer: 1,
      explanation:
        'Explicit evidence boundaries plus an abstention rule and source citations make unsupported claims detectable and give the model a safe path when context is insufficient.',
    },
    interview: {
      question: 'How do you version and evaluate prompt changes?',
      answer:
        'Keep prompts as code with IDs, run every change against a golden evaluation set covering normal, edge, and adversarial inputs, compare pass rate and token cost, and roll out via a canary with logging so regressions can be traced and reverted.',
    },
    related: ['rag-retrieval', 'llm-evaluation-guardrails', 'tokenization-embeddings'],
    labRef: {
      href: '/labs/rag',
      label: 'RAG lab',
      note: 'Test how changing context and chunks changes grounded answers.',
    },
    widget: 'context-budget',
  },
  {
    id: 'rag-retrieval',
    title: 'RAG & Retrieval Engineering',
    chapter: 'llm',
    difficulty: 'Intermediate',
    minutes: 9,
    tags: ['rag', 'retrieval', 'vector-search'],
    summary:
      'Ground LLM answers in external knowledge with ingestion, chunking, hybrid retrieval, reranking, and citations.',
    mentalModel:
      'RAG is a search problem wearing a generation coat. If the right evidence is not retrieved, no prompt can save the answer. Build the pipeline as two separable systems — retrieval and grounded generation — and evaluate each independently.',
    whyItMatters:
      'RAG keeps knowledge fresh without retraining, reduces hallucinations, and provides citations. Most enterprise AI assistants are fundamentally RAG systems.',
    mechanism: [
      {
        title: 'Ingest and chunk documents with structure',
        detail:
          'Preserve headings and tables, attach metadata (source, date, permissions), and split into overlapping semantic chunks.',
      },
      {
        title: 'Index with hybrid retrieval',
        detail:
          'Combine dense vector search with BM25 keyword search so exact ids and semantic paraphrases both surface.',
      },
      {
        title: 'Rerank and fit a context budget',
        detail:
          'A cross-encoder reranks top candidates; select chunks by relevance and diversity within the token budget.',
      },
      {
        title: 'Generate with citations and evaluate separately',
        detail:
          'Require source ids per claim; measure retrieval recall and generation faithfulness on golden question sets.',
      },
    ],
    code: {
      label: 'A minimal retrieval-plus-grounded-answer flow',
      language: 'python',
      code: `def answer(question: str) -> dict:
    candidates = vector_index.search(embed(question), k=12)
    keyword_hits = bm25.search(question, k=12)
    merged = dedupe_by_chunk_id(candidates + keyword_hits)
    ranked = reranker.rerank(question, merged)[:5]

    context = "\\n\\n".join(
        f"[{c.id}] ({c.source}) {c.text}" for c in ranked
    )
    raw = llm.complete(build_prompt(question, context))
    result = parse_and_validate(raw)  # schema + citations required
    return result`,
    },
    pitfalls: [
      'Using a fixed chunk size that splits tables or code blocks in half.',
      'Evaluating only the final answer text without checking whether retrieval found the right evidence.',
    ],
    failureModes: [
      {
        symptom: 'Answers are confident but wrong for policy numbers',
        cause: 'Retrieval missed the authoritative chunk, or generation ignored the context.',
        fix: 'Inspect retrieval recall@k, add metadata filters (version/date), add a reranker, and enforce citation grounding.',
      },
      {
        symptom: 'Retrieval works in demos but leaks documents across tenants',
        cause: 'Vector index search is not filtered by tenant/permission metadata.',
        fix: 'Apply permission filters at query time inside the vector store and test cross-tenant queries as security tests.',
      },
    ],
    keyTerms: [
      { term: 'Chunking', definition: 'Splitting sources into retrievable passages while preserving structure and metadata.' },
      { term: 'Hybrid search', definition: 'Combining dense vector retrieval with lexical/keyword retrieval.' },
      { term: 'Faithfulness', definition: 'The degree to which generated claims are supported by retrieved context.' },
    ],
    quiz: {
      question: 'A RAG system answers most questions well but fails on invoice IDs. Which retrieval improvement helps most?',
      options: [
        'Lower the embedding dimension',
        'Add keyword/BM25 search and metadata filters alongside dense retrieval',
        'Increase the LLM temperature',
        'Remove chunk metadata',
      ],
      answer: 1,
      explanation:
        'Exact identifiers are poorly captured by dense embeddings. Hybrid sparse keyword retrieval (BM25) and metadata filters excel at exact ids and structured filters.',
    },
    interview: {
      question: 'How do you evaluate a RAG pipeline end to end?',
      answer:
        'Separate metrics: retrieval recall@k and MRR against labeled gold chunks; reranker NDCG; generation faithfulness (are claims supported by cited chunks), answer relevance, citation correctness, abstention on unanswerable questions, plus latency and cost. Track each stage so you know where to fix failures.',
    },
    related: ['features-embeddings', 'prompt-context-engineering', 'llm-evaluation-guardrails'],
    labRef: {
      href: '/labs/rag',
      label: 'RAG workbench',
      note: 'Query a local corpus, tune chunking and top-k, and inspect citations.',
    },
    widget: 'rag',
  },
  {
    id: 'lora-peft',
    title: 'LoRA & Parameter-Efficient Fine-Tuning',
    chapter: 'llm',
    difficulty: 'Advanced',
    minutes: 8,
    tags: ['lora', 'peft', 'fine-tuning'],
    summary:
      'Adapt large models with small trainable low-rank adapters instead of updating every weight.',
    mentalModel:
      'LoRA freezes the pretrained weight W and learns a low-rank update ΔW = B·A, where A and B are much smaller matrices. Only those adapters train, cutting memory and storage dramatically. At inference you can merge B·A back into W or keep adapters swappable per task.',
    whyItMatters:
      'LoRA makes domain adaptation feasible on a single GPU, enables many task adapters sharing one base model, and reduces catastrophic forgetting compared to full fine-tuning.',
    mechanism: [
      {
        title: 'Freeze the base model',
        detail:
          'Keep original weights fixed and attach trainable low-rank matrices to chosen projection layers.',
      },
      {
        title: 'Choose rank and target modules',
        detail:
          'Rank r (4–64) controls capacity; q_proj, k_proj, v_proj, o_proj and MLP projections are common targets.',
      },
      {
        title: 'Scale updates and train adapters',
        detail:
          'Scale ΔW by alpha/r; use a small learning rate and enough examples covering the target behavior.',
      },
      {
        title: 'Evaluate, merge, or serve adapters',
        detail:
          'Compare against prompt-only and full fine-tune baselines; merge for single-task serving or load adapters dynamically for multi-tenant use.',
      },
    ],
    code: {
      label: 'Attach LoRA adapters with PEFT',
      language: 'python',
      code: `from peft import LoraConfig, get_peft_model
from transformers import AutoModelForCausalLM

base = AutoModelForCausalLM.from_pretrained("model-id")
lora = LoraConfig(
    r=16,
    lora_alpha=32,
    lora_dropout=0.05,
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
    task_type="CAUSAL_LM",
)
model = get_peft_model(base, lora)
model.print_trainable_parameters()  # typically < 1% of base weights`,
    },
    pitfalls: [
      'Training LoRA without enough data to justify it when prompt/RAG would solve the task.',
      'Ignoring tokenizer/template changes — mismatched chat templates wreck fine-tuned outputs.',
    ],
    failureModes: [
      {
        symptom: 'Adapter memorizes training answers but fails on rephrased questions',
        cause: 'Dataset too small or answers memorized verbatim; rank/epochs too high.',
        fix: 'Add paraphrases and holdout templates, reduce epochs/rank, mix in general instruction data, and evaluate on unseen phrasings.',
      },
      {
        symptom: 'Fine-tuned model outputs broken chat formatting or EOS issues',
        cause: 'Training examples were not formatted with the model\'s chat template.',
        fix: 'Use the tokenizer apply_chat_template for every sample and verify decoding with the exact serving prompt format.',
      },
    ],
    keyTerms: [
      { term: 'Low-rank adapter', definition: 'Trainable matrices A and B whose product approximates a weight update.' },
      { term: 'Rank r', definition: 'The inner dimension of the LoRA update controlling capacity and parameter count.' },
      { term: 'QLoRA', definition: 'LoRA fine-tuning on a quantized base model to reduce GPU memory.' },
    ],
    quiz: {
      question: 'What does LoRA freeze during fine-tuning?',
      options: [
        'Only the tokenizer',
        'The original pretrained weights, while low-rank adapter matrices are trained',
        'The embedding layer only',
        'The attention layers only',
      ],
      answer: 1,
      explanation:
        'LoRA keeps base weights fixed and trains small low-rank matrices added to selected layers, drastically reducing trainable parameters and optimizer memory.',
    },
    interview: {
      question: 'When would you choose RAG over fine-tuning, or both together?',
      answer:
        'Use RAG for dynamic, citable factual knowledge that changes often. Use fine-tuning/LoRA for stable behavior — format, tone, task reasoning, domain vocabulary — that is hard to specify in prompts. Combine them when the model needs both fresh knowledge and specialized output behavior.',
    },
    related: ['transfer-finetuning', 'llm-evaluation-guardrails', 'tokenization-embeddings'],
    labRef: {
      href: '/concepts/transfer-finetuning',
      label: 'Fine-tune strategy explorer',
      note: 'Compare trainable parameter budget and memory across frozen, LoRA, and full tuning.',
    },
    widget: 'lora',
  },
  {
    id: 'agents-tools',
    title: 'Tool Use & Agent Loops',
    chapter: 'llm',
    difficulty: 'Advanced',
    minutes: 9,
    tags: ['agents', 'tools', 'function-calling'],
    summary:
      'Give LLMs bounded tools, state, and observation loops so they can act reliably in software systems.',
    mentalModel:
      'An agent is a loop: inspect goal and state → choose a tool call or final answer → execute tool → observe result → update state. The model reasons over text, while your runtime owns permissions, timeouts, retries, and state. The loop must be bounded and observable.',
    whyItMatters:
      'Tool-using agents automate multi-step work across APIs and data, but unbounded loops and weak tool design cause runaway costs and unsafe actions. Engineering discipline lives in the runtime around the LLM.',
    mechanism: [
      {
        title: 'Design small typed tools',
        detail:
          'Give each tool a clear name, docstring, JSON schema, and validated inputs/outputs; avoid giant Swiss-army tools.',
      },
      {
        title: 'Run a bounded planning loop',
        detail:
          'Model emits tool call or final answer; runtime validates schema, executes with timeout, and appends observations.',
      },
      {
        title: 'Manage state and context',
        detail:
          'Keep durable structured state, summarize old steps, and avoid dumping entire observations into context forever.',
      },
      {
        title: 'Guard and observe actions',
        detail:
          'Require confirmation for irreversible actions, log traces, evaluate task success, and cap steps/tokens/cost.',
      },
    ],
    code: {
      label: 'A minimal bounded tool loop with a step budget',
      language: 'python',
      code: `MAX_STEPS = 8
history = [{"role": "system", "content": SYSTEM_PROMPT}]

for step in range(MAX_STEPS):
    msg = llm.chat(history, tools=TOOL_SCHEMAS, tool_choice="auto")
    history.append(msg)
    if not msg.tool_calls:
        return msg.content  # final answer
    for call in msg.tool_calls:
        args = validate_schema(call.name, call.arguments)
        result = run_tool(call.name, args, timeout_s=10)
        history.append({
            "role": "tool",
            "tool_call_id": call.id,
            "content": truncate(str(result), 2000),
        })
raise RuntimeError("step budget exhausted")`,
    },
    pitfalls: [
      'Letting the model inject arbitrary SQL or HTTP requests without parameter validation.',
      'Hiding tool failures as vague strings so the model retries the same broken call forever.',
    ],
    failureModes: [
      {
        symptom: 'Agent loops forever retrying the same tool',
        cause: 'Tool returns a non-actionable error and no retry/step budget exists.',
        fix: 'Return structured error codes with guidance, cap retries per tool, and stop with a fallback or handoff.',
      },
      {
        symptom: 'Agent takes an irreversible action by mistake',
        cause: 'Write/delete/send tools are exposed without confirmation or scoped permissions.',
        fix: 'Separate read from write tools, require human confirmation for high-impact actions, and enforce least-privilege credentials server-side.',
      },
    ],
    keyTerms: [
      { term: 'Tool schema', definition: 'Machine-readable name, description, and JSON schema for a callable function.' },
      { term: 'ReAct loop', definition: 'Interleaving model reasoning, action/tool calls, and observations.' },
      { term: 'Step budget', definition: 'A hard cap on agent iterations to bound cost and runaway behavior.' },
    ],
    quiz: {
      question: 'What should own permissions and validation for an agent tool call?',
      options: [
        'The model prompt alone',
        'The application runtime validating arguments and enforcing scoped credentials',
        'The end user typing JSON',
        'The logging service',
      ],
      answer: 1,
      explanation:
        'LLMs can produce invalid or adversarial arguments. The runtime must validate schemas, enforce authorization, and apply timeouts regardless of what the model requests.',
    },
    interview: {
      question: 'How do you make an agent safe and reliable enough for production?',
      answer:
        'Use a bounded loop with step/token/time budgets, typed tools validated server-side, least-privilege credentials, confirmations for irreversible actions, structured error handling, idempotent writes, tracing, and evaluation on realistic tasks including failure and injection cases.',
    },
    related: ['prompt-context-engineering', 'llm-evaluation-guardrails', 'ml-system-design'],
    labRef: {
      href: '/concepts/llm-evaluation-guardrails',
      label: 'Guardrail probe',
      note: 'See how runtime validation and filters contain unsafe model actions.',
    },
    widget: 'agent',
  },
  {
    id: 'llm-evaluation-guardrails',
    title: 'LLM Evals, Guardrails & Safety',
    chapter: 'llm',
    difficulty: 'Advanced',
    minutes: 9,
    tags: ['evals', 'guardrails', 'safety'],
    summary:
      'Measure non-deterministic LLM behavior with golden sets and layered guardrails that block unsafe or ungrounded output.',
    mentalModel:
      'LLM outputs are distributions, not single deterministic rows. Evaluation needs task-specific rubrics, golden datasets, and automated checks for format, retrieval grounding, answer relevance, and safety. Guardrails are cheap runtime filters around the model, not replacements for evaluation.',
    whyItMatters:
      'Without evals, prompt changes are guesswork and regressions ship silently. Guardrails limit the blast radius of prompt injection, PII leakage, and unsafe tool use.',
    mechanism: [
      {
        title: 'Define rubrics and golden sets',
        detail:
          'Cover common, edge, and adversarial inputs; label expected answers, citations, or must-have properties.',
      },
      {
        title: 'Layer deterministic and model-based checks',
        detail:
          'Validate JSON schemas, regex/PII filters, citation existence, and allowed tools first; use calibrated LLM judges for semantic quality.',
      },
      {
        title: 'Calibrate judges against humans',
        detail:
          'Measure agreement between LLM-as-judge and human labels, test position/verbosity bias, and pin judge model version.',
      },
      {
        title: 'Run guardrails and red-team suites',
        detail:
          'Test prompt injection, jailbreaks, data exfiltration, and refusal behavior; track false positive rate as well as catch rate.',
      },
    ],
    code: {
      label: 'A layered output validation pipeline',
      language: 'python',
      code: `def validate_answer(raw: str, allowed_sources: set[str]) -> dict:
    data = json.loads(raw)  # 1. schema parse
    assert set(data) >= {"answer", "citations"}
    assert data["citations"], "missing citations"
    unknown = set(data["citations"]) - allowed_sources
    if unknown:
        raise ValueError(f"unknown citations: {unknown}")  # 2. grounding
    if contains_pii(data["answer"]):
        raise ValueError("pii detected")  # 3. safety filter
    return data

# Run golden eval set in CI; fail the build on regression beyond threshold`,
    },
    pitfalls: [
      'Using a single LLM judge score as the only quality metric without human calibration.',
      'Testing only normal requests and ignoring prompt injection or unanswerable questions.',
    ],
    failureModes: [
      {
        symptom: 'Prompt change looks better in demos but increases bad answers',
        cause: 'No golden evaluation set; improvements judged from cherry-picked examples.',
        fix: 'Create a versioned golden set with pass/fail rubrics, run it on every prompt/model change, and block regressions in CI.',
      },
      {
        symptom: 'User prompt overrides system instructions and calls a destructive tool',
        cause: 'Untrusted text is treated as instructions and tools lack runtime confirmation.',
        fix: 'Separate instructions from data, validate tool calls server-side, require confirmation for risky actions, and add injection tests to the eval suite.',
      },
    ],
    keyTerms: [
      { term: 'Golden set', definition: 'A versioned collection of inputs with expected behavior used for regression testing.' },
      { term: 'LLM-as-judge', definition: 'Using a model to score outputs against a rubric, ideally calibrated to humans.' },
      { term: 'Prompt injection', definition: 'Untrusted content in the context attempting to override system instructions.' },
    ],
    quiz: {
      question: 'Why is deterministic schema validation still necessary even when using structured outputs?',
      options: [
        'It replaces the LLM',
        'It catches invalid, missing, or disallowed fields and grounds citations before any downstream action',
        'It makes the model faster',
        'It eliminates the need for evaluations',
      ],
      answer: 1,
      explanation:
        'Structured outputs reduce but do not eliminate errors. Application-side schema, citation, and policy validation prevents malformed or ungrounded outputs from causing downstream failures.',
    },
    interview: {
      question: 'How would you build an eval suite for a customer-support LLM assistant?',
      answer:
        'Build a golden set from real tickets across categories and edge cases with labeled ideal answers and required citations. Combine deterministic checks (schema, citations, policy terms, PII), retrieval metrics, calibrated LLM-judge scores for helpfulness/faithfulness, and adversarial tests for injection. Run on every change, track regressions, and sample human review.',
    },
    related: ['rag-retrieval', 'agents-tools', 'online-evaluation'],
    labRef: {
      href: '/labs/rag',
      label: 'RAG lab',
      note: 'Check retrieval and grounding behavior with real local queries.',
    },
    widget: 'guardrails',
  },

  // -------------------------------------------------------------------------
  // Chapter 5 — Production ML & MLOps
  // -------------------------------------------------------------------------
  {
    id: 'experiment-tracking-repro',
    title: 'Experiment Tracking & Reproducibility',
    chapter: 'production',
    difficulty: 'Intermediate',
    minutes: 7,
    tags: ['mlflow', 'reproducibility', 'tracking'],
    summary:
      'Record configurations, datasets, metrics, and artifacts so every model result can be compared and regenerated.',
    mentalModel:
      'A model result is a tuple: data snapshot + code commit + config + environment + random seed → metrics + artifact. Experiment tracking logs each piece automatically so comparisons are fair and audits are possible.',
    whyItMatters:
      'Without tracking, teams re-run old experiments, compare numbers from different data versions, and cannot explain why the production model changed. Reproducibility is the foundation of reliable ML delivery.',
    mechanism: [
      {
        title: 'Log config and environment with every run',
        detail:
          'Record hyperparameters, git SHA, dependency lock, hardware, and dataset snapshot id automatically.',
      },
      {
        title: 'Log metrics, curves, and artifacts',
        detail:
          'Save validation metrics, learning curves, confusion matrices, and model artifacts under a run id.',
      },
      {
        title: 'Pin seeds and deterministic settings',
        detail:
          'Seed Python, NumPy, and framework RNGs; enable deterministic kernels where practical and log any nondeterminism.',
      },
      {
        title: 'Promote models through a registry',
        detail:
          'Promote a tested artifact with its lineage to staging/production and keep the evaluation report attached.',
      },
    ],
    code: {
      label: 'Track a training run with MLflow',
      language: 'python',
      code: `import mlflow

mlflow.set_experiment("churn-baseline")
with mlflow.start_run(run_name="lgbm-v3") as run:
    mlflow.log_params({"lr": 0.03, "num_leaves": 31, "seed": 42})
    mlflow.log_param("dataset_snapshot", "churn-2026-10-01")
    mlflow.log_param("git_sha", "a1b2c3d")
    model.fit(X_train, y_train)
    mlflow.log_metrics({"val_auc": 0.842, "val_logloss": 0.291})
    mlflow.sklearn.log_model(model, "model")`,
    },
    pitfalls: [
      'Logging metrics manually in spreadsheets without linking them to data or config.',
      'Comparing runs whose validation splits changed between experiments.',
    ],
    failureModes: [
      {
        symptom: 'Best experiment cannot be reproduced next week',
        cause: 'No dataset version, seed, or dependency lock was recorded.',
        fix: 'Automate run logging with snapshot ids, git SHA, and a container/environment lock.',
      },
      {
        symptom: 'Two runs have the same name but different numbers',
        cause: 'A shared mutable dataset or random seed changed underneath.',
        fix: 'Use immutable snapshots and explicit seeds, and include them in the run identity.',
      },
    ],
    keyTerms: [
      { term: 'Run', definition: 'One training/evaluation execution with its parameters, metrics, and artifacts.' },
      { term: 'Model registry', definition: 'A versioned catalog of promoted model artifacts and metadata.' },
      { term: 'Deterministic seed', definition: 'A fixed random seed controlling stochastic training operations.' },
    ],
    quiz: {
      question: 'Which set of fields makes an experiment run reproducible?',
      options: [
        'Only final accuracy',
        'Dataset snapshot, code commit, config/hyperparameters, environment lock, and seed',
        'The notebook filename',
        'GPU temperature',
      ],
      answer: 1,
      explanation:
        'Reproduction requires the full recipe: exact data, code, config, dependencies, and random seeds. Metrics alone cannot rebuild an experiment.',
    },
    interview: {
      question: 'How would you compare two models fairly in an experiment tracker?',
      answer:
        'Ensure identical data snapshot and split, same evaluation code and metric definitions, log uncertainty across folds/seeds, compare cost/latency too, and promote based on pre-registered criteria rather than cherry-picking a single number.',
    },
    related: ['data-versioning', 'online-evaluation', 'ml-system-design'],
    labRef: {
      href: '/labs/training',
      label: 'Training lab',
      note: 'Every run logs losses and hyperparameters in-session for comparison.',
    },
    widget: 'tracking',
  },
  {
    id: 'model-serving-inference',
    title: 'Model Serving & Inference Optimization',
    chapter: 'production',
    difficulty: 'Advanced',
    minutes: 9,
    tags: ['serving', 'latency', 'batching', 'inference'],
    summary:
      'Serve models within latency, throughput, and cost budgets using batching, caching, quantization, and careful rollout.',
    mentalModel:
      'Serving is queueing theory plus systems. Requests arrive, wait for batching or GPU scheduling, run compute, and return. Latency is queue time + compute time; throughput is compute capacity divided by work per request. Optimize the bottleneck instead of guessing.',
    whyItMatters:
      'A great model that costs $2 per request or returns in 8 seconds is not a product. Inference engineering decides whether an ML system is viable at scale.',
    mechanism: [
      {
        title: 'Separate online and batch paths',
        detail:
          'Batch predictions run offline for cheap throughput; real-time paths need low tail latency and fast feature lookup.',
      },
      {
        title: 'Batch, cache, and reuse',
        detail:
          'Dynamic batching improves GPU utilization; KV/prompt caching and embedding caches avoid repeated compute.',
      },
      {
        title: 'Shrink and accelerate the model',
        detail:
          'Quantization, distillation, pruning, and faster kernels trade small quality changes for large speed/memory gains.',
      },
      {
        title: 'Deploy safely with canaries and rollback',
        detail:
          'Route a small traffic slice to the new model, monitor error/latency/business metrics, and auto-rollback on regression.',
      },
    ],
    code: {
      label: 'Serve an LLM with a production inference server',
      language: 'bash',
      code: `vllm serve meta-llama/Llama-3.1-8B-Instruct \\
  --dtype auto \\
  --max-model-len 8192 \\
  --gpu-memory-utilization 0.90 \\
  --enable-prefix-caching \\
  --port 8000

# measure p50/p95 and tokens/sec under representative concurrency`,
    },
    pitfalls: [
      'Optimizing average latency while ignoring p95/p99 tail latency.',
      'Using a GPU inference server with tiny batches and wondering why cost per request is high.',
    ],
    failureModes: [
      {
        symptom: 'p95 latency spikes under moderate load while GPU utilization sits at 20%',
        cause: 'Requests wait in a queue due to low concurrency/batching or a slow tokenizer/preprocessing step.',
        fix: 'Enable continuous/dynamic batching, increase concurrency, profile preprocessing, and cache repeated prompts.',
      },
      {
        symptom: 'New quantized model is faster but error rate jumps on edge cases',
        cause: 'Quantization degraded accuracy on sensitive slices not represented in evaluation.',
        fix: 'Run slice-level eval and canary with business guardrails; choose a less aggressive quantization or recalibrate.',
      },
    ],
    keyTerms: [
      { term: 'p95 latency', definition: 'The latency below which 95% of requests complete.' },
      { term: 'Dynamic batching', definition: 'Grouping incoming requests briefly to improve accelerator utilization.' },
      { term: 'Quantization', definition: 'Representing weights/activations in lower precision to reduce memory and compute.' },
    ],
    quiz: {
      question: 'Why report p95 or p99 latency instead of only average latency?',
      options: [
        'Averages are impossible to compute',
        'Tail latency captures the slow requests users actually notice and reveals queueing problems',
        'p95 is always lower',
        'It replaces throughput measurement',
      ],
      answer: 1,
      explanation:
        'Averages hide slow tails. If 5% of requests take several seconds, a large share of users are affected even when the mean is fine. Percentiles measure that experience.',
    },
    interview: {
      question: 'How do you reduce LLM inference cost by 5x while keeping quality?',
      answer:
        'Measure token mix and bottleneck first. Then combine a smaller/distilled or quantized model where eval allows, route easy requests to cheaper models, use caching and prompt compression, batch requests, and cut retrieval/context tokens. Validate each lever against quality and task-level guardrails.',
    },
    related: ['gpu-cost-performance', 'monitoring-drift', 'ml-system-design'],
    labRef: {
      href: '/labs/serving',
      label: 'Serving & GPU cost lab',
      note: 'Tune batch size, quantization, and caching to hit latency and cost SLOs.',
    },
    widget: 'serving',
  },
  {
    id: 'monitoring-drift',
    title: 'Monitoring, Drift & Retraining',
    chapter: 'production',
    difficulty: 'Intermediate',
    minutes: 8,
    tags: ['drift', 'monitoring', 'retraining'],
    summary:
      'Detect data and concept drift, separate it from noise, and trigger reliable retraining or recalibration.',
    mentalModel:
      'Model quality degrades when the world changes. Covariate shift changes input distribution; label shift changes class prevalence; concept drift changes the input–outcome relationship. Monitor input distributions, prediction distributions, and delayed ground truth on separate dashboards.',
    whyItMatters:
      'Models silently decay after deployment. Monitoring catches regressions before business metrics break and tells you whether to retrain, recalibrate, or fix a data pipeline.',
    mechanism: [
      {
        title: 'Log features, predictions, and context',
        detail:
          'Capture model version, feature vector summary, score, and decision id for every request, with privacy controls.',
      },
      {
        title: 'Monitor inputs and outputs statistically',
        detail:
          'Track PSI/KS drift on key features and score distributions against a rolling reference window.',
      },
      {
        title: 'Join delayed labels and compute outcomes',
        detail:
          'When ground truth arrives, compute precision/recall, calibration, and slice performance by segment.',
      },
      {
        title: 'Trigger retraining deliberately',
        detail:
          'Combine drift alerts with label performance and business KPIs; retrain in shadow, validate, then canary.',
      },
    ],
    code: {
      label: 'Population Stability Index for a feature distribution',
      language: 'python',
      code: `import numpy as np

def psi(expected, actual, bins=10):
    breaks = np.quantile(expected, np.linspace(0, 1, bins + 1))
    exp_counts = np.histogram(expected, bins=breaks)[0] / len(expected)
    act_counts = np.histogram(actual, bins=breaks)[0] / len(actual)
    exp_counts = np.clip(exp_counts, 1e-4, None)
    act_counts = np.clip(act_counts, 1e-4, None)
    return float(np.sum((act_counts - exp_counts) * np.log(act_counts / exp_counts)))

# Common heuristic: PSI < 0.1 stable, 0.1-0.25 investigate, > 0.25 shift
print("PSI:", round(psi(ref_feature, live_feature), 3))`,
    },
    pitfalls: [
      'Alerting on every statistical fluctuation instead of sustained or business-relevant shifts.',
      'Monitoring only server uptime and request latency, not input/prediction/outcome distributions.',
    ],
    failureModes: [
      {
        symptom: 'Model accuracy silently drops for a key segment after a holiday promotion',
        cause: 'No label monitoring or segment dashboards; drift alarms only looked at global features.',
        fix: 'Add delayed-label performance by segment, monitor prediction volume by score band, and review alert thresholds with owners.',
      },
      {
        symptom: 'A pipeline bug sends all null features and model still returns confident scores',
        cause: 'No input validation or range checks before inference.',
        fix: 'Add schema validation, null-rate and range alarms at ingestion, and a health check that blocks obviously malformed feature vectors.',
      },
    ],
    keyTerms: [
      { term: 'Covariate shift', definition: 'The input feature distribution changes while the mapping to labels stays similar.' },
      { term: 'Concept drift', definition: 'The relationship between inputs and target changes over time.' },
      { term: 'PSI', definition: 'Population Stability Index — a symmetric divergence measure between distributions.' },
    ],
    quiz: {
      question: 'Input feature drift is detected, but the model still performs well in shadow evaluation. What is the best action?',
      options: [
        'Immediately replace the model and delete logs',
        'Investigate the drift source, keep monitoring outcomes, and retrain only if performance or thresholds degrade',
        'Ignore drift forever',
        'Turn off logging',
      ],
      answer: 1,
      explanation:
        'Drift is a risk signal, not proof of harm. Correlate it with delayed labels and business metrics; retrain or recalibrate when performance actually drops or the shift is a known sustained change.',
    },
    interview: {
      question: 'How would you design monitoring for a credit-risk model?',
      answer:
        'Log inputs and scores with model version, monitor schema/null/range validation, feature PSI and score distribution drift, delayed default labels by cohort, approval-rate and calibration by segment, fairness slices, latency/error rates, and alerts tied to retraining and rollback runbooks.',
    },
    related: ['data-versioning', 'online-evaluation', 'model-serving-inference'],
    labRef: {
      href: '/concepts/data-versioning',
      label: 'Data versioning explorer',
      note: 'See how upstream data changes trace to model behavior.',
    },
    widget: 'drift',
  },
  {
    id: 'online-evaluation',
    title: 'Online Evaluation, A/B Tests & Rollout',
    chapter: 'production',
    difficulty: 'Advanced',
    minutes: 8,
    tags: ['ab-testing', 'experiments', 'rollout'],
    summary:
      'Validate real-world impact with powered experiments, guardrail metrics, and staged rollouts instead of offline proxies alone.',
    mentalModel:
      'Offline metrics correlate imperfectly with business outcomes. An online experiment randomly splits traffic so differences in outcomes can be attributed to the model. Power analysis tells you how long to run; guardrails protect user trust; staged rollout limits blast radius.',
    whyItMatters:
      'Many offline wins do not move business metrics and can hurt users through feedback loops. Online testing is the final arbiter before full deployment.',
    mechanism: [
      {
        title: 'Choose a primary metric and guardrails',
        detail:
          'Define one business metric to move, plus guardrails like latency, error rate, complaints, or revenue.',
      },
      {
        title: 'Power the test before launching',
        detail:
          'Estimate baseline rate, minimum detectable effect, variance, and traffic to determine sample size and duration.',
      },
      {
        title: 'Randomize cleanly and monitor validity',
        detail:
          'Use consistent user/unit assignment, check sample ratio mismatch, and avoid peeking that inflates false positives.',
      },
      {
        title: 'Stage the rollout and watch feedback loops',
        detail:
          'Canary 1–5% traffic, compare guardrails, then expand; watch for exploration/exploitation feedback effects in recommendations.',
      },
    ],
    code: {
      label: 'Compute required sample size per arm for a conversion test',
      language: 'python',
      code: `from statsmodels.stats.power import NormalIndPower
from statsmodels.stats.proportion import proportion_effectsize

baseline = 0.12
lift = 0.015           # absolute lift target
alpha, power = 0.05, 0.80
effect = proportion_effectsize(baseline + lift, baseline)

n_per_arm = NormalIndPower().solve_power(
    effect_size=effect, alpha=alpha, power=power, ratio=1
)
print(f"need ≈ {int(n_per_arm):,} users per arm")`,
    },
    pitfalls: [
      'Stopping an A/B test early because the result looks significant at day two — peeking inflates false positives.',
      'Running an experiment without guardrails and discovering latency or complaints rose after rollout.',
    ],
    failureModes: [
      {
        symptom: 'Experiment shows no significant lift despite a strong offline AUC gain',
        cause: 'Offline metric did not reflect the business metric, or the effect is below minimum detectable effect.',
        fix: 'Reconcile offline and online objectives, check segment effects, verify power/sample size, and avoid over-interpreting noisy null results.',
      },
      {
        symptom: 'Experiment traffic split is 55/45 and results look odd',
        cause: 'Sample ratio mismatch from assignment/logging bugs or bot traffic.',
        fix: 'Check SRM with a chi-square test, fix assignment/logging, and exclude bot or internal traffic before interpreting results.',
      },
    ],
    keyTerms: [
      { term: 'MDE', definition: 'Minimum Detectable Effect — the smallest lift an experiment is powered to detect.' },
      { term: 'Guardrail metric', definition: 'A metric that must not degrade while optimizing the primary metric.' },
      { term: 'Sample ratio mismatch', definition: 'Observed traffic split deviates from the planned allocation, signaling a bug.' },
    ],
    quiz: {
      question: 'Why should you compute sample size before starting an A/B test?',
      options: [
        'To make dashboards look better',
        'Without enough samples the test cannot reliably detect the target effect and is likely to be inconclusive',
        'Because A/B tests require no statistics',
        'To avoid guardrails',
      ],
      answer: 1,
      explanation:
        'Underpowered tests produce noisy, inconclusive results and inflate false negatives/positives if stopped opportunistically. Power calculation sets duration and traffic needed.',
    },
    interview: {
      question: 'How do you evaluate a new recommendation model online?',
      answer:
        'Run a user-randomized A/B test with a primary metric (e.g., CTR or retention), guardrails (latency, diversity, complaints, revenue), sufficient power, pre-registered primary metric, and validity checks (SRM, novelty effects). Use longer-run holdouts to detect feedback-loop and exploration effects.',
    },
    related: ['metrics-thresholds', 'monitoring-drift', 'experiment-tracking-repro'],
    labRef: {
      href: '/labs/evaluation',
      label: 'Evaluation lab',
      note: 'Explore threshold and metric trade-offs that feed online experiment design.',
    },
    widget: 'ab-test',
  },
  {
    id: 'gpu-cost-performance',
    title: 'GPU Economics & Performance',
    chapter: 'production',
    difficulty: 'Advanced',
    minutes: 8,
    tags: ['gpu', 'cost', 'roofline', 'throughput'],
    summary:
      'Balance GPU memory, compute utilization, latency, and spend with the right sizing, batching, and pricing strategy.',
    mentalModel:
      'GPU performance is bounded by compute (FLOPs) or memory bandwidth, and cost is GPU-hours times price. Utilization depends on batch size, sequence length, precision, and how well kernels use the hardware. Optimize cost per useful outcome, not raw FLOPs.',
    whyItMatters:
      'GPU capacity is expensive and scarce. Teams that understand utilization, quantization, and workload shape can serve the same product at a fraction of the cost or serve far more users on the same hardware.',
    mechanism: [
      {
        title: 'Profile utilization and memory first',
        detail:
          'Measure GPU utilization, memory-bandwidth use, tokens/sec, and batch size before choosing optimizations.',
      },
      {
        title: 'Increase effective batch size',
        detail:
          'Larger batches improve utilization until memory limits or latency budgets bind; gradient accumulation helps training.',
      },
      {
        title: 'Match precision and model size to quality',
        detail:
          'FP16/BF16, INT8/INT4 quantization, distillation, and smaller task-specific models cut cost per request.',
      },
      {
        title: 'Price and schedule fleets economically',
        detail:
          'Use reserved/committed capacity for baselines, spot for fault-tolerant training, and autoscaling for variable inference.',
      },
    ],
    code: {
      label: 'Estimate serving cost per million tokens',
      language: 'python',
      code: `gpu_hourly = 2.20          # $/GPU-hour
tokens_per_second = 1800   # measured sustained output
utilization = 0.70

effective_tps = tokens_per_second * utilization
cost_per_1m = (gpu_hourly / (effective_tps * 3600)) * 1_000_000
print(f"effective {effective_tps:,.0f} tok/s -> \${cost_per_1m:.2f} per 1M tokens")
# compare against an API price and latency SLO before deciding`,
    },
    pitfalls: [
      'Renting a large GPU but running tiny batches and low utilization.',
      'Comparing model quality without controlling inference cost and latency.',
    ],
    failureModes: [
      {
        symptom: 'GPU bill triples after traffic doubles',
        cause: 'Serving stack scales GPU replicas linearly without batching, caching, or request routing.',
        fix: 'Increase utilization with dynamic batching and caching, route simple requests to smaller models, and autoscale on queue depth.',
      },
      {
        symptom: 'Training jobs fail with out-of-memory despite fitting on a larger GPU',
        cause: 'Activation memory scales with batch size and sequence length; model weights are only part of the budget.',
        fix: 'Use mixed precision, gradient checkpointing, gradient accumulation, or sequence packing; measure memory per component.',
      },
    ],
    keyTerms: [
      { term: 'Utilization', definition: 'The share of a GPU\'s compute or memory bandwidth productively used.' },
      { term: 'Roofline model', definition: 'A performance model showing whether a kernel is compute- or bandwidth-bound.' },
      { term: 'Cost per 1M tokens', definition: 'Normalized inference cost making model and hardware comparisons possible.' },
    ],
    quiz: {
      question: 'A GPU is at 30% utilization while p95 latency is fine. Which change most likely improves cost efficiency?',
      options: [
        'Reduce batch size further',
        'Increase effective batch/concurrency to raise utilization within the latency budget',
        'Buy a larger GPU without batching',
        'Disable caching',
      ],
      answer: 1,
      explanation:
        'Low utilization with latency headroom means the GPU is underfilled. Larger batches or more concurrent requests amortize overhead and improve throughput per dollar until latency limits.',
    },
    interview: {
      question: 'How would you cut training costs for a fine-tuning workload?',
      answer:
        'Use parameter-efficient fine-tuning (LoRA/QLoRA), mixed precision, small well-curated datasets, efficient attention/checkpointing, spot instances with checkpoint resume, and early stopping. Track cost per successful experiment, not just GPU hours.',
    },
    related: ['model-serving-inference', 'experiment-tracking-repro', 'ml-system-design'],
    labRef: {
      href: '/labs/serving',
      label: 'Serving & GPU cost lab',
      note: 'Adjust batch size, quantization, and caching and watch $/1M tokens and p95 latency.',
    },
    widget: 'gpu-cost',
  },
  {
    id: 'ml-system-design',
    title: 'ML System Design & Capstone',
    chapter: 'production',
    difficulty: 'Advanced',
    minutes: 10,
    tags: ['system-design', 'capstone', 'architecture'],
    summary:
      'Assemble data, training, serving, evaluation, monitoring, and feedback loops into one production ML system.',
    mentalModel:
      'An ML system is a loop, not a model file: product requirements → data collection → labeling → feature pipelines → training → offline eval → serving → online eval → monitoring → retraining. Design each boundary for correctness, latency, cost, and failure isolation.',
    whyItMatters:
      'Most ML failures happen between components — train/serve skew, stale features, missing fallback, or unmonitored drift. End-to-end design is the capstone skill for ML/AI engineers.',
    mechanism: [
      {
        title: 'Write requirements and constraints first',
        detail:
          'Specify users, decision, latency budget, baseline, data availability, scale, and fallback when the model is unavailable.',
      },
      {
        title: 'Design data and feature pipelines',
        detail:
          'Choose streaming vs batch, define feature freshness, share offline/online transforms, and enforce contracts.',
      },
      {
        title: 'Separate training from serving with shared contracts',
        detail:
          'Version data and artifacts, evaluate offline on golden slices, and deploy via registry with canary and rollback.',
      },
      {
        title: 'Close the feedback loop safely',
        detail:
          'Monitor inputs, outputs, and delayed labels; log feedback without leakage; retrain on a cadence with shadow validation.',
      },
    ],
    code: {
      label: 'A minimal ML system contract checklist in YAML',
      language: 'yaml',
      code: `system: support-routing
decision: route ticket to billing queue within 5s
baseline: keyword-rule-v1 (macro_f1=0.61)
data:
  source: ticket_events_v2
  snapshot: weekly, immutable
  label_delay: 24h
serving:
  p95_latency_ms: 150
  fallback: keyword-rule-v1
model:
  primary_metric: recall_at_precision_0.90
  guardrail: p50_latency_ms < 60
monitoring:
  drift: feature_psi, score_psi
  outcome: daily_rollup, segment_auc
  retrain_trigger: macro_f1 < 0.75 for 3 days`,
    },
    pitfalls: [
      'Designing training but leaving serving fallback, versioning, and monitoring for later.',
      'Assuming the model cannot make things worse — feedback loops and automation bias can degrade outcomes.',
    ],
    failureModes: [
      {
        symptom: 'System works in staging but fails at launch when a feature service is slow',
        cause: 'No latency budget breakdown or fallback path when feature lookup times out.',
        fix: 'Set per-stage latency budgets, cache hot features, and return a baseline score when ML dependencies fail.',
      },
      {
        symptom: 'Retrained model drifts into worse behavior over months',
        cause: 'Training on biased logged decisions from the previous model without exploration or feedback correction.',
        fix: 'Maintain exploration traffic, log propensities, validate retrains in shadow and online A/B, and watch outcome metrics.',
      },
    ],
    keyTerms: [
      { term: 'Train–serve skew', definition: 'Differences between feature computation in training and online serving.' },
      { term: 'Fallback path', definition: 'A safe baseline or static behavior used when the ML component fails.' },
      { term: 'Feedback loop', definition: 'Model outputs influence future training data and user behavior.' },
    ],
    quiz: {
      question: 'Which element most distinguishes an ML system design from a standalone model design?',
      options: [
        'Using a larger neural network',
        'End-to-end data, serving, monitoring, fallback, and feedback loops with explicit contracts and latency/cost budgets',
        'Choosing a newer optimizer',
        'Training for more epochs',
      ],
      answer: 1,
      explanation:
        'Production ML is a sociotechnical loop. Data contracts, serving paths, fallback, monitoring, and retraining behavior determine whether the model creates sustained value.',
    },
    interview: {
      question: 'Design an ML system for detecting fraudulent transactions in real time.',
      answer:
        'Cover requirements (latency <100ms, chargeback cost, review capacity), streaming features with point-in-time joins, class imbalance and cost-sensitive threshold, offline time-split validation with PR metrics, low-latency serving with model fallback, shadow/canary rollout, monitoring of feature/score drift and delayed chargeback labels, and a retraining loop with human review feedback. Include rules fallback and audit logs.',
    },
    related: ['model-serving-inference', 'monitoring-drift', 'online-evaluation'],
    labRef: {
      href: '/labs/serving',
      label: 'Serving architecture lab',
      note: 'Balance latency, throughput, cost, and reliability levers in one model.',
    },
    widget: 'system-design',
  },
];

export const CONCEPTS: MlConcept[] = BASE_CONCEPTS.map((concept) => {
  const depth = MLAI_DEPTH[concept.id];

  if (!depth) {
    throw new Error(`Missing technical depth for ML/AI dossier: ${concept.id}`);
  }

  return {
    ...concept,
    minutes: concept.minutes + 14,
    pitfalls: [...concept.pitfalls, ...depth.extraPitfalls],
    failureModes: [...concept.failureModes, ...depth.extraFailureModes],
    keyTerms: [...concept.keyTerms, ...depth.extraTerms],
    technical: depth.technical,
    workedExample: depth.workedExample,
    extraCode: depth.extraCode,
  };
});

export const CONCEPT_IDS = new Set(CONCEPTS.map((concept) => concept.id));
export const CONCEPT_COUNT = CONCEPTS.length;

export function getConcept(id: string): MlConcept | undefined {
  return CONCEPTS.find((concept) => concept.id === id);
}

export function getChapter(id: MlChapterId): MlChapter {
  return MLAI_CHAPTERS.find((chapter) => chapter.id === id) ?? MLAI_CHAPTERS[0];
}

export function conceptsByChapter(chapterId: MlChapterId): MlConcept[] {
  return CONCEPTS.filter((concept) => concept.chapter === chapterId);
}

export function getConceptNeighbors(id: string): {
  prev: MlConcept | null;
  next: MlConcept | null;
} {
  const index = CONCEPTS.findIndex((concept) => concept.id === id);
  if (index < 0) return { prev: null, next: null };
  return {
    prev: index > 0 ? CONCEPTS[index - 1] : null,
    next: index < CONCEPTS.length - 1 ? CONCEPTS[index + 1] : null,
  };
}
