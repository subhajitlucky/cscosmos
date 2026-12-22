'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DATASET_LABELS,
  decisionGrid,
  initTinyNet,
  makeDataset,
  netAccuracy,
  netLoss,
  splitDataset,
  trainNetEpoch,
  type Activation,
  type DatasetKind,
  type DatasetPoint,
  type TinyNet,
} from '../lib/mlMath';

interface RunState {
  kind: DatasetKind;
  hidden: number;
  activation: Activation;
  net: TinyNet;
  train: DatasetPoint[];
  val: DatasetPoint[];
  epoch: number;
  trainLoss: number;
  valLoss: number;
  trainAcc: number;
  valAcc: number;
  history: Array<{ train: number; val: number }>;
  diverged: boolean;
}

const LEARNING_RATES = [0.03, 0.3, 8] as const;
const L2_VALUES = [0, 0.001, 0.01] as const;

function buildRun(
  kind: DatasetKind,
  hidden: number,
  activation: Activation,
  lr = 0.2,
  l2 = 0,
): RunState {
  const data = makeDataset(kind, 42);
  const { train, val } = splitDataset(data);
  const net = initTinyNet(hidden, activation, 42);
  const trainLoss = netLoss(net, train, l2);
  const valLoss = netLoss(net, val, l2);
  return {
    kind,
    hidden,
    activation,
    net,
    train,
    val,
    epoch: 0,
    trainLoss,
    valLoss,
    trainAcc: netAccuracy(net, train),
    valAcc: netAccuracy(net, val),
    history: [{ train: trainLoss, val: valLoss }],
    diverged: false,
  };
}

function advance(run: RunState, lr: number, l2: number, steps: number): RunState {
  if (run.diverged || run.epoch >= 300) return run;
  let net = run.net;
  let diverged = false;
  let taken = 0;
  for (let i = 0; i < steps; i += 1) {
    if (run.epoch + taken >= 300) break;
    const result = trainNetEpoch(net, run.train, lr, l2);
    net = result.net;
    taken += 1;
    if (result.diverged) {
      diverged = true;
      break;
    }
  }
  const trainLoss = netLoss(net, run.train, l2);
  const valLoss = netLoss(net, run.val, l2);
  const history = [
    ...run.history.slice(-119),
    { train: trainLoss, val: valLoss },
  ];
  return {
    ...run,
    net,
    epoch: run.epoch + taken,
    trainLoss,
    valLoss,
    trainAcc: netAccuracy(net, run.train),
    valAcc: netAccuracy(net, run.val),
    history,
    diverged,
  };
}

function drawPlot(
  canvas: HTMLCanvasElement,
  net: TinyNet,
  train: DatasetPoint[],
  val: DatasetPoint[],
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#0f0a19';
  ctx.fillRect(0, 0, width, height);

  const extent = 1.35;
  const grid = decisionGrid(net, 30, extent);
  const cell = width / grid.length;
  for (let row = 0; row < grid.length; row += 1) {
    for (let col = 0; col < grid[row].length; col += 1) {
      const prob = grid[row][col];
      const confidence = Math.abs(prob - 0.5) * 2;
      ctx.fillStyle =
        prob >= 0.5
          ? `rgba(255, 143, 90, ${0.12 + confidence * 0.5})`
          : `rgba(58, 198, 209, ${0.1 + confidence * 0.45})`;
      ctx.fillRect(col * cell, row * cell, cell + 0.5, cell + 0.5);
    }
  }

  // grid lines
  ctx.strokeStyle = 'rgba(219, 203, 240, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo((i / 4) * width, 0);
    ctx.lineTo((i / 4) * width, height);
    ctx.moveTo(0, (i / 4) * height);
    ctx.lineTo(width, (i / 4) * height);
    ctx.stroke();
  }

  const mapX = (x: number) => ((x + extent) / (extent * 2)) * width;
  const mapY = (y: number) => height - ((y + extent) / (extent * 2)) * height;

  const drawPoint = (point: DatasetPoint, isVal: boolean) => {
    const px = mapX(point.x);
    const py = mapY(point.y);
    const color = point.label === 1 ? '#ff8f5a' : '#3ac6d1';
    if (isVal) {
      ctx.fillStyle = '#0f0a19';
      ctx.fillRect(px - 4, py - 4, 8, 8);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(px - 4, py - 4, 8, 8);
    } else {
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#0f0a19';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  };
  train.forEach((point) => drawPoint(point, false));
  val.forEach((point) => drawPoint(point, true));
}

function LossCurve({ history }: { history: RunState['history'] }) {
  const width = 320;
  const height = 88;
  const points = history.length < 2 ? [history[0], history[0]] : history;
  const maxLoss = Math.max(
    0.6,
    ...points.map((point) => Math.max(point.train, point.val)),
  );
  const toPath = (key: 'train' | 'val') =>
    points
      .map((point, index) => {
        const x = 8 + (index / Math.max(1, points.length - 1)) * (width - 16);
        const y = height - 10 - (point[key] / maxLoss) * (height - 22);
        return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="ml-plot" aria-hidden="true">
      <line x1="8" y1={height - 10} x2={width - 8} y2={height - 10} stroke="var(--ml-line-strong)" />
      <path d={toPath('train')} fill="none" stroke="#ff8f5a" strokeWidth="1.8" />
      <path d={toPath('val')} fill="none" stroke="#3ac6d1" strokeWidth="1.8" />
    </svg>
  );
}

export function TrainingLab() {
  const [run, setRun] = useState<RunState>(() => buildRun('xor', 6, 'tanh'));
  const [lrIndex, setLrIndex] = useState(1);
  const [l2Index, setL2Index] = useState(0);
  const [playing, setPlaying] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lr = LEARNING_RATES[lrIndex];
  const l2 = L2_VALUES[l2Index];

  useEffect(() => {
    if (canvasRef.current) {
      drawPlot(canvasRef.current, run.net, run.train, run.val);
    }
  }, [run.net, run.train, run.val]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setRun((prev) => advance(prev, lr, l2, 2));
    }, 55);
    return () => window.clearInterval(id);
  }, [playing, lr, l2]);

  useEffect(() => {
    if (run.diverged || run.epoch >= 300) setPlaying(false);
  }, [run.diverged, run.epoch]);

  const resetWith = (
    next: Partial<Pick<RunState, 'kind' | 'hidden' | 'activation'>>,
  ) => {
    setPlaying(false);
    setRun(
      buildRun(
        next.kind ?? run.kind,
        next.hidden ?? run.hidden,
        next.activation ?? run.activation,
        lr,
        l2,
      ),
    );
  };

  const xOr = useMemo(() => DATASET_LABELS, []);
  const gap = run.valLoss - run.trainLoss;
  const status = run.diverged
    ? 'Diverged — lower the learning rate'
    : run.trainLoss > 1
      ? 'Unstable — lower the learning rate'
      : run.epoch >= 300
        ? 'Stopped at 300 epochs'
        : gap > 0.25
          ? 'Overfitting gap detected'
          : run.valAcc >= 0.9
            ? 'Separated'
            : 'Learning';

  return (
    <div className="ml-lab-shell">
      <div className="ml-lab-head">
        <div>
          <div className="ml-kicker">Lab 01 · Neural network training</div>
          <h2 className="ml-h3" style={{ marginTop: '0.25rem' }}>
            Training Run
          </h2>
        </div>
        <span className={cn('ml-chip', run.diverged || run.trainLoss > 1 ? 'ml-chip-danger' : gap > 0.25 ? 'ml-chip-warn' : 'ml-chip-ok')}>
          {status}
        </span>
      </div>

      <div className="ml-lab-body">
        <div className="ml-lab-controls">
          <div className="ml-control-group">
            <div className="ml-control-head">
              <span>Dataset</span>
              <strong>2D classification</strong>
            </div>
            <div className="ml-grid-2 ml-gap-xs" role="group" aria-label="Dataset">
              {(Object.keys(xOr) as DatasetKind[]).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className={cn('ml-tab', run.kind === kind && 'is-active')}
                  aria-pressed={run.kind === kind}
                  onClick={() => resetWith({ kind })}
                >
                  {xOr[kind]}
                </button>
              ))}
            </div>
          </div>

          <div className="ml-control-group">
            <div className="ml-control-head">
              <span>Hidden units</span>
              <strong>{run.hidden}</strong>
            </div>
            <input
              type="range"
              min={2}
              max={8}
              step={1}
              value={run.hidden}
              aria-label="Hidden units"
              onChange={(event) =>
                resetWith({ hidden: Number(event.target.value) })
              }
              className="ml-range"
            />
            <div className="ml-row ml-gap-xs" style={{ marginTop: '0.5rem' }} role="group" aria-label="Activation">
              {(['tanh', 'relu'] as const).map((activation) => (
                <button
                  key={activation}
                  type="button"
                  className={cn('ml-tab', run.activation === activation && 'is-active')}
                  aria-pressed={run.activation === activation}
                  onClick={() => resetWith({ activation })}
                >
                  {activation}
                </button>
              ))}
            </div>
          </div>

          <div className="ml-control-group">
            <div className="ml-control-head">
              <span>Learning rate</span>
              <strong>{lr}</strong>
            </div>
            <div className="ml-tab-row" role="group" aria-label="Learning rate">
              {LEARNING_RATES.map((value, index) => (
                <button
                  key={value}
                  type="button"
                  className={cn('ml-tab', lrIndex === index && 'is-active')}
                  aria-pressed={lrIndex === index}
                  onClick={() => {
                    setLrIndex(index);
                    setRun((prev) => ({ ...prev, diverged: false }));
                  }}
                >
                  {value}
                </button>
              ))}
            </div>
            <div className="ml-control-head" style={{ marginTop: '0.65rem' }}>
              <span>L2 weight decay</span>
              <strong>{l2}</strong>
            </div>
            <div className="ml-tab-row" role="group" aria-label="L2 regularization">
              {L2_VALUES.map((value, index) => (
                <button
                  key={value}
                  type="button"
                  className={cn('ml-tab', l2Index === index && 'is-active')}
                  aria-pressed={l2Index === index}
                  onClick={() => setL2Index(index)}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>

          <div className="ml-row ml-wrap ml-gap-xs">
            <button
              type="button"
              className="ml-btn ml-btn-primary"
              onClick={() => {
                if (run.diverged || run.epoch >= 300) {
                  setRun(buildRun(run.kind, run.hidden, run.activation, lr, l2));
                  setPlaying(true);
                } else {
                  setPlaying((value) => !value);
                }
              }}
            >
              {playing ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
              {playing ? 'Pause' : run.diverged ? 'Reset & play' : 'Train'}
            </button>
            <button
              type="button"
              className="ml-btn ml-btn-outline"
              onClick={() => {
                setPlaying(false);
                setRun((prev) => advance(prev, lr, l2, 10));
              }}
            >
              <StepForward className="h-4 w-4" aria-hidden="true" /> +10 epochs
            </button>
            <button
              type="button"
              className="ml-btn ml-btn-outline"
              onClick={() => resetWith({})}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset
            </button>
          </div>

          <p className="ml-body" style={{ fontSize: '0.76rem' }}>
            A real 2-layer network (2 → {run.hidden} → 1) trained in your browser with
            full-batch backpropagation and gradient descent. No ML library — every weight
            update runs locally.
          </p>
        </div>

        <div className="ml-lab-stage ml-stack ml-gap-md">
          <div className="ml-lab-canvas-wrap">
            <canvas
              ref={canvasRef}
              width={440}
              height={440}
              className="ml-lab-canvas"
              role="img"
              aria-label={`Decision surface after ${run.epoch} epochs on ${DATASET_LABELS[run.kind]}: train loss ${run.trainLoss.toFixed(3)}, validation loss ${run.valLoss.toFixed(3)}, validation accuracy ${(run.valAcc * 100).toFixed(0)} percent.`}
            />
            <div className="ml-canvas-legend">
              <span>
                <span className="ml-legend-dot" style={{ background: '#ff8f5a' }} aria-hidden="true" />
                class 1 · circle train / square val
              </span>
              <span>
                <span className="ml-legend-dot" style={{ background: '#3ac6d1' }} aria-hidden="true" />
                class 0 · shaded = model confidence
              </span>
            </div>
          </div>

          <div className="ml-lab-telemetry">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(105px, 1fr))',
                gap: '0.55rem',
              }}
            >
              <div className="ml-metric">
                <span>Epoch</span>
                <strong data-testid="training-epoch">{run.epoch}</strong>
              </div>
              <div className="ml-metric">
                <span>Train loss</span>
                <strong data-testid="training-train-loss">{run.trainLoss.toFixed(3)}</strong>
              </div>
              <div className="ml-metric">
                <span>Val loss</span>
                <strong data-testid="training-val-loss" className={gap > 0.25 ? 'ml-warn' : ''}>
                  {run.valLoss.toFixed(3)}
                </strong>
              </div>
              <div className="ml-metric">
                <span>Train acc</span>
                <strong>{(run.trainAcc * 100).toFixed(0)}%</strong>
              </div>
              <div className="ml-metric">
                <span>Val acc</span>
                <strong data-testid="training-val-acc">{(run.valAcc * 100).toFixed(0)}%</strong>
              </div>
            </div>

            <div className="ml-card-flat" style={{ padding: '0.65rem' }}>
              <div className="ml-row ml-between" style={{ marginBottom: '0.35rem' }}>
                <span className="ml-mono-label">Loss curve · orange train / teal val</span>
                <span className="ml-mono-label">{run.history.length} pts</span>
              </div>
              <LossCurve history={run.history} />
            </div>

            <p className={cn('ml-feedback', run.diverged || run.trainLoss > 1 ? 'is-bad' : '')}>
              {run.diverged
                ? 'Loss exploded — the step size is too large for this loss surface. Lower the learning rate and reset.'
                : run.trainLoss > 1
                  ? 'Training loss is rising — the step size is too large. Lower the learning rate and reset.'
                  : gap > 0.25
                    ? 'Training loss is much lower than validation loss: the network is memorizing training points. Add L2 weight decay or reduce hidden units.'
                    : run.valAcc >= 0.9
                      ? 'The decision surface captures the class structure. Try the spiral or reduce hidden units to see overfitting return.'
                      : 'Press Train and watch the decision surface bend as gradients update weights and biases.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
