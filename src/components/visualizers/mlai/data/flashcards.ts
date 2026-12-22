export interface MlaiFlashcard {
  id: string;
  category: 'Data' | 'Evaluation' | 'Deep Learning' | 'LLM' | 'Production';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  conceptId: string;
  front: string;
  back: string;
}

export const MLAI_FLASHCARDS: MlaiFlashcard[] = [
  {
    id: 'fc-01',
    category: 'Data',
    difficulty: 'Beginner',
    conceptId: 'data-splits-leakage',
    front: 'What is target leakage?',
    back: 'A feature that contains information about the label that would not be available at prediction time — for example "retention offer accepted" when predicting churn. Offline scores look great, production collapses.',
  },
  {
    id: 'fc-02',
    category: 'Data',
    difficulty: 'Intermediate',
    conceptId: 'features-embeddings',
    front: 'Why must target encoding be computed out-of-fold or smoothed?',
    back: 'Because each row\'s encoded value otherwise uses its own label, leaking the outcome into the feature and causing overfitting. Use out-of-fold means with smoothing or a pipeline.',
  },
  {
    id: 'fc-03',
    category: 'Data',
    difficulty: 'Beginner',
    conceptId: 'class-imbalance',
    front: 'Why is accuracy misleading for rare-event classification?',
    back: 'The majority-class baseline can score very high accuracy while missing every positive. Use PR-aware metrics, recall at fixed precision/alert volume, and threshold tuning.',
  },
  {
    id: 'fc-04',
    category: 'Data',
    difficulty: 'Intermediate',
    conceptId: 'label-noise',
    front: 'How do you measure label quality cheaply?',
    back: 'Double-label a random sample and compute agreement (Cohen\'s kappa / Krippendorff\'s alpha); inspect disagreements and audit high-confidence model–label mismatches.',
  },
  {
    id: 'fc-05',
    category: 'Evaluation',
    difficulty: 'Intermediate',
    conceptId: 'metrics-thresholds',
    front: 'When is PR AUC more informative than ROC AUC?',
    back: 'When positives are rare or when precision/recall in the positive predictions drive the decision. ROC FPR is diluted by a huge negative pool while precision can still be poor.',
  },
  {
    id: 'fc-06',
    category: 'Evaluation',
    difficulty: 'Intermediate',
    conceptId: 'bias-variance',
    front: 'Train AUC 0.99, validation AUC 0.71. Bias or variance? What next?',
    back: 'Variance (overfitting). Simplify or regularize the model, gather more data/augmentation, and verify the split has no leakage before adding complexity.',
  },
  {
    id: 'fc-07',
    category: 'Evaluation',
    difficulty: 'Intermediate',
    conceptId: 'cross-validation',
    front: 'Why use GroupKFold for repeated measurements per user?',
    back: 'Rows from the same entity are correlated. Grouping keeps each user in one fold at a time, preventing the model from memorizing a user across train and validation.',
  },
  {
    id: 'fc-08',
    category: 'Evaluation',
    difficulty: 'Advanced',
    conceptId: 'online-evaluation',
    front: 'What is sample ratio mismatch (SRM) and why does it matter?',
    back: 'The observed A/B traffic split deviates significantly from the planned ratio, signaling an assignment, logging, or bot-filtering bug. Results are untrustworthy until the bug is fixed.',
  },
  {
    id: 'fc-09',
    category: 'Deep Learning',
    difficulty: 'Intermediate',
    conceptId: 'optimizers-schedules',
    front: 'Why does transformer fine-tuning use warmup?',
    back: 'Adam moments start at zero and early adaptive steps can be large/noisy. Warmup raises LR gradually so moments stabilize and pretrained weights are not destabilized.',
  },
  {
    id: 'fc-10',
    category: 'Deep Learning',
    difficulty: 'Advanced',
    conceptId: 'sequence-attention',
    front: 'Why scale attention scores by 1/sqrt(d_k)?',
    back: 'Dot-product variance grows with dimension; unscaled scores saturate softmax and shrink gradients. Scaling keeps attention in a responsive range.',
  },
  {
    id: 'fc-11',
    category: 'Deep Learning',
    difficulty: 'Intermediate',
    conceptId: 'cnns-vision',
    front: 'What inductive bias does a convolution add?',
    back: 'Local connectivity and shared weights across spatial positions (translation equivariance), drastically reducing parameters compared with dense layers on pixels.',
  },
  {
    id: 'fc-12',
    category: 'Deep Learning',
    difficulty: 'Intermediate',
    conceptId: 'transfer-finetuning',
    front: 'You have 200 labels and a pretrained backbone. What is the best first experiment?',
    back: 'Freeze the backbone and train a regularized linear probe on cached features. Only unfreeze deeper layers later with a tiny learning rate and augmentation.',
  },
  {
    id: 'fc-13',
    category: 'LLM',
    difficulty: 'Intermediate',
    conceptId: 'rag-retrieval',
    front: 'Why evaluate retrieval and generation separately in RAG?',
    back: 'If retrieval missed the evidence, generation cannot be faithful. Track recall@k/MRR for retrieval, citation correctness and faithfulness for generation, plus abstention on unanswerable questions.',
  },
  {
    id: 'fc-14',
    category: 'LLM',
    difficulty: 'Intermediate',
    conceptId: 'lora-peft',
    front: 'What does LoRA actually train?',
    back: 'It freezes pretrained weights and trains low-rank adapter matrices A and B whose product updates selected layers (e.g., attention projections), cutting trainable parameters and optimizer memory.',
  },
  {
    id: 'fc-15',
    category: 'LLM',
    difficulty: 'Advanced',
    conceptId: 'agents-tools',
    front: 'What must the runtime — not the prompt — enforce for an agent?',
    back: 'Step/cost budgets, tool schema validation, least-privilege credentials, timeouts/retries, confirmations for irreversible actions, logging, and safe fallbacks.',
  },
  {
    id: 'fc-16',
    category: 'Production',
    difficulty: 'Advanced',
    conceptId: 'model-serving-inference',
    front: 'p95 latency vs average latency — why report p95?',
    back: 'Averages hide slow tail requests that users notice. p95/p99 expose queueing, batching, and Tail bottlenecks and reflect the real user experience.',
  },
  {
    id: 'fc-17',
    category: 'Production',
    difficulty: 'Intermediate',
    conceptId: 'monitoring-drift',
    front: 'Name three distinct things to monitor for a deployed ML model.',
    back: 'Input feature drift (PSI/KS), prediction/score distribution, and delayed outcome labels/performance by segment — plus service health (latency, errors, fallback rate).',
  },
  {
    id: 'fc-18',
    category: 'Production',
    difficulty: 'Advanced',
    conceptId: 'ml-system-design',
    front: 'What is train–serve skew and how do you prevent it?',
    back: 'Different transformations between offline training and online serving produce different features. Prevent it by sharing transformation code/feature store definitions and logging served features for parity tests and retraining.',
  },
];

export const MLAI_FLASHCARD_CATEGORIES = [
  'All',
  'Data',
  'Evaluation',
  'Deep Learning',
  'LLM',
  'Production',
] as const;
