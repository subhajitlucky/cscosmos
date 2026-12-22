export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number): number {
  const u = Math.max(rand(), 1e-9);
  const v = Math.max(rand(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/* -------------------------------------------------------------------------- */
/* Linear descent (hero visualization)                                        */
/* -------------------------------------------------------------------------- */

export interface ScatterPoint {
  x: number;
  y: number;
}

export function makeLinearRegressionData(
  seed = 7,
  count = 18,
): ScatterPoint[] {
  const rand = mulberry32(seed);
  const points: ScatterPoint[] = [];
  for (let i = 0; i < count; i += 1) {
    const x = (rand() * 2 - 1) * 1.8;
    const y = 0.9 * x + 0.2 + gaussian(rand) * 0.32;
    points.push({ x, y });
  }
  return points;
}

export function linearLoss(
  data: readonly ScatterPoint[],
  w: number,
  b: number,
): number {
  if (data.length === 0) return 0;
  let sum = 0;
  for (const point of data) {
    const err = w * point.x + b - point.y;
    sum += err * err;
  }
  return sum / data.length;
}

export function linearGradientStep(
  data: readonly ScatterPoint[],
  w: number,
  b: number,
  lr: number,
): { w: number; b: number; loss: number; diverged: boolean } {
  const n = data.length || 1;
  let dw = 0;
  let db = 0;
  for (const point of data) {
    const err = w * point.x + b - point.y;
    dw += (2 * err * point.x) / n;
    db += (2 * err) / n;
  }
  const nextW = w - lr * dw;
  const nextB = b - lr * db;
  const loss = linearLoss(data, nextW, nextB);
  const diverged =
    !Number.isFinite(nextW) ||
    !Number.isFinite(nextB) ||
    !Number.isFinite(loss) ||
    Math.abs(nextW) > 500 ||
    loss > 500;
  if (diverged) {
    return { w, b, loss: Number.isFinite(loss) ? loss : 999, diverged: true };
  }
  return { w: nextW, b: nextB, loss, diverged: false };
}

/* -------------------------------------------------------------------------- */
/* 2D toy datasets for the training lab                                       */
/* -------------------------------------------------------------------------- */

export type DatasetKind = 'gaussian' | 'circles' | 'xor' | 'spiral';

export interface DatasetPoint {
  x: number;
  y: number;
  label: 0 | 1;
}

export const DATASET_LABELS: Record<DatasetKind, string> = {
  gaussian: 'Two clusters',
  circles: 'Concentric rings',
  xor: 'XOR quadrants',
  spiral: 'Two spirals',
};

export function makeDataset(
  kind: DatasetKind,
  seed = 42,
): DatasetPoint[] {
  const rand = mulberry32(seed);

  if (kind === 'gaussian') {
    const points: DatasetPoint[] = [];
    for (let i = 0; i < 120; i += 1) {
      const label: 0 | 1 = i % 2 === 0 ? 0 : 1;
      const cx = label === 0 ? -0.55 : 0.55;
      const cy = label === 0 ? -0.45 : 0.45;
      points.push({
        x: clamp(cx + gaussian(rand) * 0.42, -1.35, 1.35),
        y: clamp(cy + gaussian(rand) * 0.42, -1.35, 1.35),
        label,
      });
    }
    return points;
  }

  if (kind === 'circles') {
    const points: DatasetPoint[] = [];
    for (let i = 0; i < 160; i += 1) {
      const label: 0 | 1 = i % 2 === 0 ? 0 : 1;
      const angle = rand() * Math.PI * 2;
      const radius =
        label === 0
          ? 0.2 + rand() * 0.32
          : 0.82 + rand() * 0.34 + gaussian(rand) * 0.05;
      points.push({
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        label,
      });
    }
    return points;
  }

  if (kind === 'xor') {
    const points: DatasetPoint[] = [];
    for (let i = 0; i < 160; i += 1) {
      const x = (rand() * 2 - 1) * 1.2;
      const y = (rand() * 2 - 1) * 1.2;
      const base = x * y > 0 ? 1 : 0;
      const flipped = rand() < 0.04 ? 1 - base : base;
      points.push({ x, y, label: flipped as 0 | 1 });
    }
    return points;
  }

  const points: DatasetPoint[] = [];
  for (let i = 0; i < 160; i += 1) {
    const label: 0 | 1 = i % 2 === 0 ? 0 : 1;
    const t = ((i / 2) % 80) / 80;
    const radius = 0.12 + t * 1.08 + gaussian(rand) * 0.035;
    const angle =
      t * 3.6 * Math.PI + label * Math.PI + gaussian(rand) * 0.12;
    points.push({
      x: clamp(Math.cos(angle) * radius, -1.35, 1.35),
      y: clamp(Math.sin(angle) * radius, -1.35, 1.35),
      label,
    });
  }
  return points;
}

export function splitDataset(data: readonly DatasetPoint[]): {
  train: DatasetPoint[];
  val: DatasetPoint[];
} {
  const train: DatasetPoint[] = [];
  const val: DatasetPoint[] = [];
  data.forEach((point, index) => {
    if (index % 5 === 4) val.push(point);
    else train.push(point);
  });
  return { train, val };
}

/* -------------------------------------------------------------------------- */
/* Tiny 2-layer neural network (real forward/backward, full-batch GD)         */
/* -------------------------------------------------------------------------- */

export type Activation = 'tanh' | 'relu';

export interface TinyNet {
  hidden: number;
  activation: Activation;
  w1: number[][];
  b1: number[];
  w2: number[];
  b2: number;
}

function sigmoid(z: number): number {
  if (z >= 0) return 1 / (1 + Math.exp(-z));
  const ez = Math.exp(z);
  return ez / (1 + ez);
}

export function initTinyNet(
  hidden = 6,
  activation: Activation = 'tanh',
  seed = 42,
): TinyNet {
  const rand = mulberry32(seed);
  const scale1 = activation === 'relu' ? Math.sqrt(2 / 2) : 0.9;
  const scale2 = Math.sqrt(2 / hidden);
  const w1 = Array.from({ length: hidden }, () => [
    gaussian(rand) * scale1,
    gaussian(rand) * scale1,
  ]);
  const b1 = Array.from({ length: hidden }, () => 0.05 * gaussian(rand));
  const w2 = Array.from({ length: hidden }, () => gaussian(rand) * scale2);
  return { hidden, activation, w1, b1, w2, b2: 0 };
}

export function forwardNet(
  net: TinyNet,
  x: number,
  y: number,
): { z1: number[]; a1: number[]; prob: number } {
  const z1: number[] = [];
  const a1: number[] = [];
  for (let j = 0; j < net.hidden; j += 1) {
    const z = net.w1[j][0] * x + net.w1[j][1] * y + net.b1[j];
    z1.push(z);
    a1.push(
      net.activation === 'tanh' ? Math.tanh(z) : Math.max(0, z),
    );
  }
  let logit = net.b2;
  for (let j = 0; j < net.hidden; j += 1) logit += net.w2[j] * a1[j];
  return { z1, a1, prob: sigmoid(logit) };
}

export function predictNet(net: TinyNet, x: number, y: number): number {
  return forwardNet(net, x, y).prob;
}

export function netLoss(
  net: TinyNet,
  data: readonly DatasetPoint[],
  l2 = 0,
): number {
  if (data.length === 0) return 0;
  let loss = 0;
  for (const point of data) {
    const p = clamp(predictNet(net, point.x, point.y), 1e-7, 1 - 1e-7);
    loss += -(point.label * Math.log(p) + (1 - point.label) * Math.log(1 - p));
  }
  let penalty = 0;
  if (l2 > 0) {
    for (let j = 0; j < net.hidden; j += 1) {
      penalty +=
        net.w1[j][0] * net.w1[j][0] + net.w1[j][1] * net.w1[j][1];
      penalty += net.w2[j] * net.w2[j];
    }
  }
  return loss / data.length + 0.5 * l2 * penalty;
}

export function netAccuracy(
  net: TinyNet,
  data: readonly DatasetPoint[],
): number {
  if (data.length === 0) return 0;
  let correct = 0;
  for (const point of data) {
    const pred = predictNet(net, point.x, point.y) >= 0.5 ? 1 : 0;
    if (pred === point.label) correct += 1;
  }
  return correct / data.length;
}

export function trainNetEpoch(
  net: TinyNet,
  data: readonly DatasetPoint[],
  lr: number,
  l2 = 0,
): { net: TinyNet; loss: number; diverged: boolean } {
  const hidden = net.hidden;
  const gw1 = Array.from({ length: hidden }, () => [0, 0]);
  const gb1 = Array.from({ length: hidden }, () => 0);
  const gw2 = Array.from({ length: hidden }, () => 0);
  let gb2 = 0;
  const n = data.length || 1;

  for (const point of data) {
    const { z1, a1, prob } = forwardNet(net, point.x, point.y);
    const dLogit = (prob - point.label) / n;
    for (let j = 0; j < hidden; j += 1) {
      gw2[j] += dLogit * a1[j];
      const da = dLogit * net.w2[j];
      const dz =
        net.activation === 'tanh'
          ? da * (1 - a1[j] * a1[j])
          : z1[j] > 0
            ? da
            : 0;
      gw1[j][0] += dz * point.x;
      gw1[j][1] += dz * point.y;
      gb1[j] += dz;
    }
    gb2 += dLogit;
  }

  const nextW1 = net.w1.map((row, j) => [
    row[0] - lr * (gw1[j][0] + l2 * row[0]),
    row[1] - lr * (gw1[j][1] + l2 * row[1]),
  ]);
  const nextB1 = net.b1.map((bias, j) => bias - lr * gb1[j]);
  const nextW2 = net.w2.map(
    (weight, j) => weight - lr * (gw2[j] + l2 * weight),
  );
  const nextB2 = net.b2 - lr * gb2;
  const nextNet: TinyNet = {
    ...net,
    w1: nextW1,
    b1: nextB1,
    w2: nextW2,
    b2: nextB2,
  };
  const loss = netLoss(nextNet, data, l2);
  const diverged =
    !Number.isFinite(loss) ||
    nextW1.some((row) => row.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e4));
  return {
    net: diverged ? net : nextNet,
    loss: Number.isFinite(loss) ? loss : 999,
    diverged,
  };
}

export function decisionGrid(
  net: TinyNet,
  resolution = 26,
  extent = 1.35,
): number[][] {
  const grid: number[][] = [];
  for (let row = 0; row < resolution; row += 1) {
    const y = extent - (row / (resolution - 1)) * extent * 2;
    const cells: number[] = [];
    for (let col = 0; col < resolution; col += 1) {
      const x = -extent + (col / (resolution - 1)) * extent * 2;
      cells.push(predictNet(net, x, y));
    }
    grid.push(cells);
  }
  return grid;
}

/* -------------------------------------------------------------------------- */
/* Binary evaluation metrics, ROC and PR curves                               */
/* -------------------------------------------------------------------------- */

export type EvalScenario = 'balanced' | 'rare' | 'noisy';

export interface EvalSample {
  id: number;
  score: number;
  label: 0 | 1;
}

export const EVAL_SCENARIOS: Array<{
  id: EvalScenario;
  name: string;
  description: string;
}> = [
  {
    id: 'balanced',
    name: 'Balanced risk',
    description: '30% positives with clearly separated risk scores.',
  },
  {
    id: 'rare',
    name: 'Rare fraud',
    description: '8% positives — accuracy hides failures.',
  },
  {
    id: 'noisy',
    name: 'Noisy boundary',
    description: 'Strong score overlap between classes.',
  },
];

export function makeEvalSamples(
  scenario: EvalScenario = 'balanced',
  seed = 11,
): EvalSample[] {
  const rand = mulberry32(seed);
  const sample: EvalSample[] = [];

  if (scenario === 'rare') {
    for (let i = 0; i < 300; i += 1) {
      const label: 0 | 1 = rand() < 0.08 ? 1 : 0;
      const score =
        label === 1
          ? 0.78 + gaussian(rand) * 0.14
          : 0.24 + gaussian(rand) * 0.16;
      sample.push({ id: i, label, score: clamp(score, 0.01, 0.99) });
    }
    return sample;
  }

  if (scenario === 'noisy') {
    for (let i = 0; i < 240; i += 1) {
      const label: 0 | 1 = rand() < 0.35 ? 1 : 0;
      const score =
        label === 1
          ? 0.58 + gaussian(rand) * 0.24
          : 0.47 + gaussian(rand) * 0.23;
      sample.push({ id: i, label, score: clamp(score, 0.01, 0.99) });
    }
    return sample;
  }

  for (let i = 0; i < 240; i += 1) {
    const label: 0 | 1 = rand() < 0.3 ? 1 : 0;
    const score =
      label === 1
        ? 0.66 + gaussian(rand) * 0.18
        : 0.33 + gaussian(rand) * 0.17;
    sample.push({ id: i, label, score: clamp(score, 0.01, 0.99) });
  }
  return sample;
}

export interface BinaryMetrics {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
  total: number;
  positives: number;
  negatives: number;
  precision: number;
  recall: number;
  specificity: number;
  f1: number;
  accuracy: number;
  alertRate: number;
}

export function computeBinaryMetrics(
  samples: readonly EvalSample[],
  threshold: number,
): BinaryMetrics {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  for (const sample of samples) {
    const positive = sample.score >= threshold;
    if (positive && sample.label === 1) tp += 1;
    else if (positive && sample.label === 0) fp += 1;
    else if (!positive && sample.label === 1) fn += 1;
    else tn += 1;
  }
  const total = samples.length;
  const positives = tp + fn;
  const negatives = tn + fp;
  const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
  const recall = positives === 0 ? 0 : tp / positives;
  const specificity = negatives === 0 ? 0 : tn / negatives;
  const f1 =
    precision + recall === 0
      ? 0
      : (2 * precision * recall) / (precision + recall);
  return {
    tp,
    fp,
    tn,
    fn,
    total,
    positives,
    negatives,
    precision,
    recall,
    specificity,
    f1,
    accuracy: total === 0 ? 0 : (tp + tn) / total,
    alertRate: total === 0 ? 0 : (tp + fp) / total,
  };
}

export interface CurvePoint {
  x: number;
  y: number;
}

export function rocCurve(samples: readonly EvalSample[]): CurvePoint[] {
  const sorted = [...samples].sort((a, b) => b.score - a.score);
  const positives = samples.filter((s) => s.label === 1).length || 1;
  const negatives = samples.length - positives || 1;
  let tp = 0;
  let fp = 0;
  const points: CurvePoint[] = [{ x: 0, y: 0 }];
  for (const sample of sorted) {
    if (sample.label === 1) tp += 1;
    else fp += 1;
    points.push({ x: fp / negatives, y: tp / positives });
  }
  return points;
}

export function prCurve(samples: readonly EvalSample[]): CurvePoint[] {
  const sorted = [...samples].sort((a, b) => b.score - a.score);
  const positives = samples.filter((s) => s.label === 1).length || 1;
  let tp = 0;
  let fp = 0;
  const points: CurvePoint[] = [{ x: 0, y: 1 }];
  for (const sample of sorted) {
    if (sample.label === 1) tp += 1;
    else fp += 1;
    points.push({
      x: tp / positives,
      y: tp + fp === 0 ? 0 : tp / (tp + fp),
    });
  }
  return points;
}

export function aucFromCurve(
  points: readonly CurvePoint[],
  mode: 'roc' | 'pr' = 'roc',
): number {
  if (points.length < 2) return 0;
  let area = 0;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    if (mode === 'roc') {
      area += ((curr.x - prev.x) * (curr.y + prev.y)) / 2;
    } else {
      area += (curr.x - prev.x) * curr.y;
    }
  }
  return Math.max(0, Math.min(1, area));
}
