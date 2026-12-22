'use client';

import { useMemo, useState } from 'react';
import { Crosshair } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  EVAL_SCENARIOS,
  aucFromCurve,
  computeBinaryMetrics,
  makeEvalSamples,
  prCurve,
  rocCurve,
  type CurvePoint,
  type EvalSample,
  type EvalScenario,
} from '../lib/mlMath';

function curvePath(points: CurvePoint[], width: number, height: number): string {
  return points
    .map((point, index) => {
      const x = 10 + point.x * (width - 20);
      const y = height - 22 - point.y * (height - 34);
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

function MetricCurve({
  title,
  points,
  markerX,
  markerY,
  color,
}: {
  title: string;
  points: CurvePoint[];
  markerX: number;
  markerY: number;
  color: string;
}) {
  const width = 210;
  const height = 168;
  const mx = 10 + Math.min(1, Math.max(0, markerX)) * (width - 20);
  const my = height - 22 - Math.min(1, Math.max(0, markerY)) * (height - 34);
  return (
    <div className="ml-card-flat" style={{ padding: '0.65rem' }}>
      <div className="ml-mono-label" style={{ marginBottom: '0.3rem' }}>
        {title}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="ml-plot" aria-hidden="true">
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
          <g key={tick}>
            <line
              x1={10}
              y1={height - 22 - tick * (height - 34)}
              x2={width - 10}
              y2={height - 22 - tick * (height - 34)}
              stroke="var(--ml-line)"
            />
            <line
              x1={10 + tick * (width - 20)}
              y1={10}
              x2={10 + tick * (width - 20)}
              y2={height - 22}
              stroke="var(--ml-line)"
            />
          </g>
        ))}
        <path d={curvePath(points, width, height)} fill="none" stroke={color} strokeWidth="2.2" />
        <circle cx={mx} cy={my} r="5" fill="var(--ml-accent-fill)" stroke="#0f0a19" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

function applyPreset(
  samples: readonly EvalSample[],
  preset: 'f1' | 'precision' | 'capacity',
): number {
  let bestThreshold = 0.5;
  let bestScore = -Infinity;
  for (let step = 2; step <= 98; step += 1) {
    const threshold = step / 100;
    const metrics = computeBinaryMetrics(samples, threshold);
    let score = -Infinity;
    if (preset === 'f1') score = metrics.f1;
    if (preset === 'precision') {
      score = metrics.precision >= 0.9 ? metrics.recall : -metrics.precision;
    }
    if (preset === 'capacity') {
      score = metrics.alertRate <= 0.2 ? metrics.recall : -metrics.alertRate;
    }
    if (score > bestScore) {
      bestScore = score;
      bestThreshold = threshold;
    }
  }
  return Math.round(bestThreshold * 100);
}

export function EvaluationLab() {
  const [scenario, setScenario] = useState<EvalScenario>('balanced');
  const [thresholdPct, setThresholdPct] = useState(46);
  const samples = useMemo(() => makeEvalSamples(scenario), [scenario]);
  const threshold = thresholdPct / 100;
  const metrics = useMemo(() => computeBinaryMetrics(samples, threshold), [samples, threshold]);
  const roc = useMemo(() => rocCurve(samples), [samples]);
  const pr = useMemo(() => prCurve(samples), [samples]);
  const rocAuc = useMemo(() => aucFromCurve(roc, 'roc'), [roc]);
  const prAuc = useMemo(() => aucFromCurve(pr, 'pr'), [pr]);
  const scenarioMeta = EVAL_SCENARIOS.find((item) => item.id === scenario) ?? EVAL_SCENARIOS[0];

  const setPreset = (preset: 'f1' | 'precision' | 'capacity') => {
    setThresholdPct(applyPreset(samples, preset));
  };

  return (
    <div className="ml-lab-shell">
      <div className="ml-lab-head">
        <div>
          <div className="ml-kicker">Lab 02 · Classification metrics</div>
          <h2 className="ml-h3" style={{ marginTop: '0.25rem' }}>
            Evaluation &amp; Threshold Lab
          </h2>
        </div>
        <span className="ml-chip ml-chip-teal">
          {metrics.positives}/{metrics.total} positives · {(metrics.positives / metrics.total * 100).toFixed(1)}%
        </span>
      </div>

      <div className="ml-lab-body">
        <div className="ml-lab-controls">
          <div className="ml-control-group">
            <div className="ml-control-head">
              <span>Dataset scenario</span>
              <strong>{scenarioMeta.name}</strong>
            </div>
            <div className="ml-stack ml-gap-xs" role="group" aria-label="Dataset scenario">
              {EVAL_SCENARIOS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cn('ml-tab', scenario === item.id && 'is-active')}
                  style={{ textAlign: 'left' }}
                  aria-pressed={scenario === item.id}
                  onClick={() => setScenario(item.id)}
                >
                  {item.name}
                </button>
              ))}
            </div>
            <p className="ml-body" style={{ fontSize: '0.74rem', marginTop: '0.5rem' }}>
              {scenarioMeta.description}
            </p>
          </div>

          <div className="ml-control-group">
            <label htmlFor="eval-threshold" className="ml-control-head">
              <span>Decision threshold</span>
              <strong>{threshold.toFixed(2)}</strong>
            </label>
            <input
              id="eval-threshold"
              type="range"
              min={2}
              max={98}
              step={1}
              value={thresholdPct}
              onChange={(event) => setThresholdPct(Number(event.target.value))}
              className="ml-range"
            />
            <div className="ml-row ml-gap-xs" style={{ marginTop: '0.5rem' }}>
              <button
                type="button"
                className="ml-btn ml-btn-sm ml-btn-outline"
                onClick={() => setThresholdPct(50)}
              >
                Reset 0.50
              </button>
            </div>
          </div>

          <div className="ml-control-group">
            <div className="ml-control-head">
              <span>Business presets</span>
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <div className="ml-stack ml-gap-xs">
              <button
                type="button"
                className="ml-btn ml-btn-sm ml-btn-outline"
                onClick={() => setPreset('f1')}
              >
                Maximize F1
              </button>
              <button
                type="button"
                className="ml-btn ml-btn-sm ml-btn-outline"
                onClick={() => setPreset('precision')}
              >
                Precision ≥ 90% (max recall)
              </button>
              <button
                type="button"
                className="ml-btn ml-btn-sm ml-btn-outline"
                onClick={() => setPreset('capacity')}
              >
                Alert budget ≤ 20%
              </button>
            </div>
          </div>

          <p className="ml-feedback">
            ROC curves stay stable under imbalance; PR curves expose what happens to the
            positive class. Always report the confusion matrix at the deployed threshold.
          </p>
        </div>

        <div className="ml-lab-stage ml-stack ml-gap-md">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
              gap: '0.55rem',
            }}
          >
            <div className="ml-metric">
              <span>Precision</span>
              <strong data-testid="eval-precision">{(metrics.precision * 100).toFixed(1)}%</strong>
            </div>
            <div className="ml-metric">
              <span>Recall</span>
              <strong data-testid="eval-recall">{(metrics.recall * 100).toFixed(1)}%</strong>
            </div>
            <div className="ml-metric">
              <span>F1 score</span>
              <strong data-testid="eval-f1">{metrics.f1.toFixed(3)}</strong>
            </div>
            <div className="ml-metric">
              <span>Accuracy</span>
              <strong>{metrics.accuracy.toFixed(3)}</strong>
            </div>
            <div className="ml-metric">
              <span>Alert rate</span>
              <strong>{(metrics.alertRate * 100).toFixed(1)}%</strong>
            </div>
          </div>

          <div className="ml-grid-2 ml-gap-sm">
            <MetricCurve
              title={`ROC curve · AUC ${rocAuc.toFixed(3)}`}
              points={roc}
              markerX={1 - metrics.specificity}
              markerY={metrics.recall}
              color="#3ac6d1"
            />
            <MetricCurve
              title={`Precision–Recall curve · AUC ${prAuc.toFixed(3)}`}
              points={pr}
              markerX={metrics.recall}
              markerY={metrics.precision}
              color="#ff8f5a"
            />
          </div>

          <div className="ml-grid-2 ml-gap-sm" style={{ alignItems: 'start' }}>
            <div className="ml-confusion">
              <div className="ml-confusion-cell is-tp">
                <span>True positive</span>
                <strong data-testid="eval-tp">{metrics.tp}</strong>
              </div>
              <div className="ml-confusion-cell is-fp">
                <span>False positive</span>
                <strong>{metrics.fp}</strong>
              </div>
              <div className="ml-confusion-cell is-fn">
                <span>False negative</span>
                <strong>{metrics.fn}</strong>
              </div>
              <div className="ml-confusion-cell is-tn">
                <span>True negative</span>
                <strong>{metrics.tn}</strong>
              </div>
            </div>

            <div
              className={cn(
                'ml-feedback',
                metrics.accuracy > 0.9 && metrics.recall < 0.5 ? 'is-bad' : 'is-ok',
              )}
              aria-live="polite"
            >
              {metrics.accuracy > 0.92 && metrics.recall < 0.6
                ? `Accuracy is ${(metrics.accuracy * 100).toFixed(1)}% but you only catch ${(metrics.recall * 100).toFixed(0)}% of positives (${metrics.fn} missed). Move the threshold or change the objective.`
                : scenario === 'rare'
                  ? `With a ${(metrics.positives / metrics.total * 100).toFixed(0)}% base rate, ${metrics.fp} false positives still damage precision. Use the alert-budget preset.`
                  : `At threshold ${threshold.toFixed(2)}, you flag ${metrics.tp + metrics.fp} rows — ${metrics.tp} true positives and ${metrics.fp} false positives.`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
