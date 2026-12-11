// Two-bit saturating-counter branch predictor simulation.
// Each table entry cycles 0 (strong NT) → 1 (weak NT) → 2 (weak T) → 3 (strong T);
// prediction is "taken" iff counter ≥ 2. Hysteresis is the point: one contrary
// outcome flips the prediction state machine only by one step, not the prediction.

export interface BranchOutcome {
  id: string;
  taken: boolean;
}

export interface BranchStep {
  id: string;
  taken: boolean;
  predictedTaken: boolean;
  correct: boolean;
  index: number;
  counterBefore: number;
  counterAfter: number;
}

export interface BranchTraceResult {
  steps: BranchStep[];
  correct: number;
  total: number;
  accuracy: number;
  /** Accuracy of the naive always-taken static predictor on the same trace. */
  staticTakenAccuracy: number;
  finalCounters: number[];
}

function hashId(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = ((h << 5) + h + id.charCodeAt(i)) >>> 0;
  return h;
}

export function runBranchTrace(
  trace: BranchOutcome[],
  tableSize = 8,
): BranchTraceResult {
  const counters = new Array<number>(tableSize).fill(1); // weakly not-taken
  const steps: BranchStep[] = [];
  let correct = 0;
  let staticCorrect = 0;

  for (const outcome of trace) {
    const index = hashId(outcome.id) % tableSize;
    const before = counters[index];
    const predictedTaken = before >= 2;
    const ok = predictedTaken === outcome.taken;
    if (ok) correct += 1;
    if (outcome.taken) staticCorrect += 1; // always-taken predictor
    const after = outcome.taken ? Math.min(3, before + 1) : Math.max(0, before - 1);
    counters[index] = after;
    steps.push({
      id: outcome.id,
      taken: outcome.taken,
      predictedTaken,
      correct: ok,
      index,
      counterBefore: before,
      counterAfter: after,
    });
  }

  return {
    steps,
    correct,
    total: trace.length,
    accuracy: trace.length === 0 ? 0 : correct / trace.length,
    staticTakenAccuracy: trace.length === 0 ? 0 : staticCorrect / trace.length,
    finalCounters: counters,
  };
}

export const BRANCH_TRACES: Record<string, { label: string; note: string; outcomes: BranchOutcome[] }> = {
  loop: {
    label: 'Loop branch (backward, mostly taken)',
    note: 'A loop-closing branch taken 9 times, exiting once — the 2-bit predictor eats one mispredict at entry and one at exit, then locks on.',
    outcomes: Array.from({ length: 10 }, (_, i) => ({ id: 'loop', taken: i < 9 })),
  },
  alternating: {
    label: 'Alternating T/NT/T/NT',
    note: 'Pathological pattern for 2-bit counters at one site: prediction oscillates and misses ~every time. Real predictors add history (gshare) for this.',
    outcomes: Array.from({ length: 12 }, (_, i) => ({ id: 'alt', taken: i % 2 === 0 })),
  },
  nested: {
    label: 'Two branches, interleaved',
    note: 'Two sites (different table entries) traced together — each counter learns its own pattern independently.',
    outcomes: [
      { id: 'outer', taken: true },
      { id: 'inner', taken: true },
      { id: 'outer', taken: true },
      { id: 'inner', taken: false },
      { id: 'outer', taken: true },
      { id: 'inner', taken: true },
      { id: 'outer', taken: false },
      { id: 'inner', taken: true },
      { id: 'outer', taken: true },
      { id: 'inner', taken: true },
    ],
  },
};
