'use client';

import { useMemo, useState } from 'react';
import { Activity, Crosshair, SlidersHorizontal, TreePine } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  EVAL_SCENARIOS,
  aucFromCurve,
  computeBinaryMetrics,
  makeEvalSamples,
  mulberry32,
  prCurve,
  rocCurve,
  type EvalScenario,
} from '../lib/mlMath';

/* -------------------------------------------------------------------------- */
/* Small ridge polynomial helpers for bias–variance / regularization / CV      */
/* -------------------------------------------------------------------------- */

interface CurvePointData {
  x: number;
  y: number;
}

function makeCurveData() {
  const rand = mulberry32(19);
  const train: CurvePointData[] = [];
  const val: CurvePointData[] = [];
  for (let i = 0; i < 40; i += 1) {
    const x = -1 + (2 * i) / 39;
    const y =
      Math.sin(1.75 * x) * 0.72 +
      Math.cos(2.6 * x) * 0.22 +
      (rand() * 2 - 1) * 0.2;
    if (i % 4 === 3) val.push({ x, y });
    else train.push({ x, y });
  }
  return { train, val, all: [...train, ...val] };
}

const CURVE_DATA = makeCurveData();
const DEGREES = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const LAMBDAS = [0, 0.001, 0.01, 0.1, 1, 10];

function solveLinearSystem(matrix: number[][], vector: number[]): number[] {
  const n = vector.length;
  const A = matrix.map((row) => [...row]);
  const b = [...vector];
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < n; row += 1) {
      if (Math.abs(A[row][col]) > Math.abs(A[pivot][col])) pivot = row;
    }
    if (pivot !== col) {
      [A[pivot], A[col]] = [A[col], A[pivot]];
      [b[pivot], b[col]] = [b[col], b[pivot]];
    }
    const divisor = A[col][col] || 1e-9;
    for (let row = col + 1; row < n; row += 1) {
      const factor = A[row][col] / divisor;
      if (factor === 0) continue;
      for (let k = col; k < n; k += 1) {
        A[row][k] -= factor * A[col][k];
      }
      b[row] -= factor * b[col];
    }
  }
  const solution = new Array<number>(n).fill(0);
  for (let row = n - 1; row >= 0; row -= 1) {
    let sum = b[row];
    for (let k = row + 1; k < n; k += 1) sum -= A[row][k] * solution[k];
    solution[row] = sum / (A[row][row] || 1e-9);
  }
  return solution;
}

function fitPolynomial(
  data: readonly CurvePointData[],
  degree: number,
  lambda: number,
): number[] {
  const size = degree + 1;
  const xtx = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  const xty = new Array<number>(size).fill(0);
  for (const point of data) {
    const features = Array.from({ length: size }, (_, power) => point.x ** power);
    for (let i = 0; i < size; i += 1) {
      xty[i] += features[i] * point.y;
      for (let j = 0; j < size; j += 1) {
        xtx[i][j] += features[i] * features[j];
      }
    }
  }
  const ridge = Math.max(lambda, 1e-7);
  for (let i = 1; i < size; i += 1) xtx[i][i] += ridge;
  xtx[0][0] += 1e-9;
  return solveLinearSystem(xtx, xty);
}

function predictPoly(coefficients: readonly number[], x: number): number {
  return coefficients.reduce((sum, coefficient, power) => sum + coefficient * x ** power, 0);
}

function polynomialMse(
  data: readonly CurvePointData[],
  coefficients: readonly number[],
): number {
  let sum = 0;
  for (const point of data) {
    const error = predictPoly(coefficients, point.x) - point.y;
    sum += error * error;
  }
  return sum / Math.max(1, data.length);
}

function crossValMse(degree: number, folds = 5): number {
  const data = CURVE_DATA.all;
  let total = 0;
  for (let fold = 0; fold < folds; fold += 1) {
    const train = data.filter((_, index) => index % folds !== fold);
    const val = data.filter((_, index) => index % folds === fold);
    const coef = fitPolynomial(train, degree, 0.01);
    total += polynomialMse(val, coef);
  }
  return total / folds;
}

function curvePath(coefficients: readonly number[], width: number, height: number): string {
  const points: string[] = [];
  for (let i = 0; i <= 64; i += 1) {
    const x = -1.08 + (2.16 * i) / 64;
    const y = predictPoly(coefficients, x);
    const sx = ((x + 1.1) / 2.2) * width;
    const sy = height - ((y + 1.4) / 2.8) * height;
    points.push(`${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${Math.max(-20, Math.min(height + 20, sy)).toFixed(1)}`);
  }
  return points.join(' ');
}

function ErrorPlot({
  mode,
  degree,
  lambdaIndex,
}: {
  mode: 'bias-variance' | 'regularization' | 'cross-val';
  degree: number;
  lambdaIndex: number;
}) {
  const width = 320;
  const height = 205;
  const coefficients = useMemo(() => {
    if (mode === 'regularization') {
      return fitPolynomial(CURVE_DATA.train, 9, LAMBDAS[lambdaIndex]);
    }
    return fitPolynomial(CURVE_DATA.train, degree, 0);
  }, [mode, degree, lambdaIndex]);

  const mapX = (x: number) => ((x + 1.1) / 2.2) * width;
  const mapY = (y: number) => height - ((y + 1.4) / 2.8) * height;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="ml-plot" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((row) => (
        <line
          key={row}
          x1="0"
          y1={(row / 4) * height}
          x2={width}
          y2={(row / 4) * height}
          stroke="var(--ml-line)"
        />
      ))}
      {[0, 1, 2, 3, 4].map((col) => (
        <line
          key={col}
          x1={(col / 4) * width}
          y1="0"
          x2={(col / 4) * width}
          y2={height}
          stroke="var(--ml-line)"
        />
      ))}
      {CURVE_DATA.train.map((point, index) => (
        <circle
          key={`tr-${index}`}
          cx={mapX(point.x)}
          cy={mapY(point.y)}
          r="3.1"
          fill="#ff8f5a"
          opacity="0.9"
        />
      ))}
      {CURVE_DATA.val.map((point, index) => (
        <circle
          key={`va-${index}`}
          cx={mapX(point.x)}
          cy={mapY(point.y)}
          r="3.1"
          fill="#3ac6d1"
          opacity="0.95"
        />
      ))}
      <path
        d={curvePath(coefficients, width, height)}
        fill="none"
        stroke="var(--ml-ink)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ErrorChart({
  trainErrors,
  valErrors,
  currentIndex,
  cvErrors,
}: {
  trainErrors: number[];
  valErrors: number[];
  currentIndex: number;
  cvErrors?: number[];
}) {
  const width = 160;
  const height = 92;
  const maxError = Math.max(0.5, ...trainErrors, ...valErrors, ...(cvErrors ?? []));
  const points = (values: number[]) =>
    values
      .map((value, index) => {
        const x = 6 + (index / Math.max(1, values.length - 1)) * (width - 12);
        const y = height - 8 - (value / maxError) * (height - 18);
        return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  const markerX = 6 + (currentIndex / Math.max(1, trainErrors.length - 1)) * (width - 12);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="ml-plot" aria-hidden="true">
      <line x1="6" y1={height - 8} x2={width - 6} y2={height - 8} stroke="var(--ml-line-strong)" />
      <path d={points(trainErrors)} fill="none" stroke="#ff8f5a" strokeWidth="1.6" />
      <path d={points(valErrors)} fill="none" stroke="#3ac6d1" strokeWidth="1.8" />
      {cvErrors && (
        <path
          d={points(cvErrors)}
          fill="none"
          stroke="#c8abff"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
      )}
      <line
        x1={markerX}
        y1="4"
        x2={markerX}
        y2={height - 8}
        stroke="var(--ml-ink)"
        strokeDasharray="2 3"
        opacity="0.6"
      />
    </svg>
  );
}

export function BiasVarianceWidget({
  mode = 'bias-variance',
}: {
  mode?: 'bias-variance' | 'regularization' | 'cross-val';
}) {
  const [degree, setDegree] = useState(3);
  const [lambdaIndex, setLambdaIndex] = useState(2);

  const curves = useMemo(() => {
    const trainErrors: number[] = [];
    const valErrors: number[] = [];
    const cvErrors: number[] = [];
    for (const d of DEGREES) {
      const coefficients = fitPolynomial(CURVE_DATA.train, d, 0);
      trainErrors.push(polynomialMse(CURVE_DATA.train, coefficients));
      valErrors.push(polynomialMse(CURVE_DATA.val, coefficients));
      cvErrors.push(crossValMse(d));
    }
    return { trainErrors, valErrors, cvErrors };
  }, []);

  const activeDegree = mode === 'regularization' ? 9 : degree;
  const activeLambda = mode === 'regularization' ? LAMBDAS[lambdaIndex] : 0;
  const coefficients = useMemo(
    () => fitPolynomial(CURVE_DATA.train, activeDegree, activeLambda),
    [activeDegree, activeLambda],
  );
  const trainMse = polynomialMse(CURVE_DATA.train, coefficients);
  const valMse = polynomialMse(CURVE_DATA.val, coefficients);
  const degreeIndex = DEGREES.indexOf(activeDegree);
  const cvMse = curves.cvErrors[degreeIndex] ?? 0;
  const weightNorm = coefficients.slice(1).reduce((sum, value) => sum + value * value, 0);

  const diagnosis =
    mode === 'cross-val'
      ? 'A single validation split is noisy. Averaging across folds changes the model ranking and gives a steadier estimate.'
      : mode === 'regularization'
        ? valMse > 0.7
          ? 'The fit is still too flexible or poorly regularized — validation error is high.'
          : lambdaIndex >= 4
            ? 'Strong L2 shrinks weights toward zero. If train error rises too, you are moving into underfitting.'
            : 'L2 shrinks high-degree weights, smoothing the curve and pulling validation error toward its minimum.'
        : degree <= 1
          ? 'High bias: a straight line cannot capture the wave. Both errors are high.'
          : degree >= 7
            ? 'High variance: the curve wiggles through training noise and validation error climbs.'
            : 'Near the sweet spot: training and validation errors are both low.';

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>
          {mode === 'regularization'
            ? 'L2 regularization trace'
            : mode === 'cross-val'
              ? 'Validation stability check'
              : 'Bias–variance curve fit'}
        </span>
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
      </div>

      <ErrorPlot mode={mode} degree={degree} lambdaIndex={lambdaIndex} />

      {mode === 'regularization' ? (
        <div style={{ marginTop: '0.75rem' }}>
          <label htmlFor="ml-lambda-slider" className="ml-control-head">
            <span>L2 penalty λ</span>
            <strong>{LAMBDAS[lambdaIndex]}</strong>
          </label>
          <input
            id="ml-lambda-slider"
            type="range"
            min={0}
            max={LAMBDAS.length - 1}
            step={1}
            value={lambdaIndex}
            onChange={(event) => setLambdaIndex(Number(event.target.value))}
            className="ml-range"
          />
        </div>
      ) : (
        <div style={{ marginTop: '0.75rem' }}>
          <label htmlFor="ml-degree-slider" className="ml-control-head">
            <span>Polynomial degree</span>
            <strong>{degree}</strong>
          </label>
          <input
            id="ml-degree-slider"
            type="range"
            min={1}
            max={9}
            step={1}
            value={degree}
            onChange={(event) => setDegree(Number(event.target.value))}
            className="ml-range"
          />
        </div>
      )}

      <div className="ml-grid-2 ml-gap-sm" style={{ marginTop: '0.7rem', alignItems: 'center' }}>
        <ErrorChart
          trainErrors={curves.trainErrors}
          valErrors={curves.valErrors}
          cvErrors={mode === 'cross-val' ? curves.cvErrors : undefined}
          currentIndex={degreeIndex}
        />
        <div className="ml-metric-grid">
          <div className="ml-metric">
            <span>Train MSE</span>
            <strong>{trainMse.toFixed(3)}</strong>
          </div>
          <div className="ml-metric">
            <span>{mode === 'cross-val' ? '5-fold CV MSE' : 'Validation MSE'}</span>
            <strong className={valMse > 0.65 ? 'ml-warn' : 'ml-ok'}>
              {(mode === 'cross-val' ? cvMse : valMse).toFixed(3)}
            </strong>
          </div>
        </div>
      </div>

      {mode === 'regularization' && (
        <div className="ml-row ml-between" style={{ marginTop: '0.55rem' }}>
          <span className="ml-mono-label">||w||² (excl. bias)</span>
          <strong className="ml-font-mono" style={{ fontSize: '0.78rem' }}>
            {weightNorm.toFixed(3)}
          </strong>
        </div>
      )}
      {mode === 'cross-val' && (
        <div className="ml-row ml-between" style={{ marginTop: '0.55rem' }}>
          <span className="ml-mono-label">Single-split validation</span>
          <strong className="ml-font-mono" style={{ fontSize: '0.78rem' }}>
            {valMse.toFixed(3)}
          </strong>
        </div>
      )}
      <p className="ml-feedback ml-margin-top" style={{ marginTop: '0.7rem' }}>
        {diagnosis}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* BoundaryWidget (linear / logistic)                                         */
/* -------------------------------------------------------------------------- */

function makeBoundaryData() {
  const rand = mulberry32(23);
  const points: Array<{ x: number; y: number; label: 0 | 1 }> = [];
  for (let i = 0; i < 34; i += 1) {
    const label: 0 | 1 = i % 2 === 0 ? 0 : 1;
    const cx = label === 1 ? 0.45 : -0.45;
    const cy = label === 1 ? 0.35 : -0.35;
    const gauss = () => {
      const u = Math.max(rand(), 1e-6);
      const v = Math.max(rand(), 1e-6);
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };
    points.push({
      x: Math.max(-1.4, Math.min(1.4, cx + gauss() * 0.58)),
      y: Math.max(-1.4, Math.min(1.4, cy + gauss() * 0.58)),
      label,
    });
  }
  return points;
}

const BOUNDARY_DATA = makeBoundaryData();

export function BoundaryWidget() {
  const [angle, setAngle] = useState(55);
  const [offset, setOffset] = useState(0);

  const theta = (angle * Math.PI) / 180;
  const nx = Math.cos(theta);
  const ny = Math.sin(theta);
  const errors = BOUNDARY_DATA.filter((point) => {
    const side = point.x * nx + point.y * ny - offset >= 0 ? 1 : 0;
    return side !== point.label;
  }).length;
  const accuracy = 1 - errors / BOUNDARY_DATA.length;

  const width = 320;
  const height = 230;
  const scale = 78;
  const mapX = (x: number) => width / 2 + x * scale;
  const mapY = (y: number) => height / 2 - y * scale;

  // Boundary line: nx*x + ny*y = offset
  const linePoint = (t: number) => {
    const px = nx * offset - ny * t;
    const py = ny * offset + nx * t;
    return { x: mapX(px), y: mapY(py) };
  };
  const p1 = linePoint(-3);
  const p2 = linePoint(3);

  const autoFit = () => {
    let best = { angle, offset, errors: Number.POSITIVE_INFINITY };
    for (let a = -180; a <= 180; a += 45) {
      for (let o = -1; o <= 1.001; o += 0.1) {
        const th = (a * Math.PI) / 180;
        const n1 = Math.cos(th);
        const n2 = Math.sin(th);
        let err = 0;
        for (const point of BOUNDARY_DATA) {
          const side = point.x * n1 + point.y * n2 - o >= 0 ? 1 : 0;
          if (side !== point.label) err += 1;
        }
        if (err < best.errors) best = { angle: a, offset: Math.round(o * 10) / 10, errors: err };
      }
    }
    setAngle(best.angle);
    setOffset(best.offset);
  };

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Linear decision boundary</span>
        <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="ml-plot" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((row) => (
          <line
            key={row}
            x1="0"
            y1={(row / 4) * height}
            x2={width}
            y2={(row / 4) * height}
            stroke="var(--ml-line)"
          />
        ))}
        {[0, 1, 2, 3, 4].map((col) => (
          <line
            key={col}
            x1={(col / 4) * width}
            y1="0"
            x2={(col / 4) * width}
            y2={height}
            stroke="var(--ml-line)"
          />
        ))}
        <line
          x1={p1.x}
          y1={p1.y}
          x2={p2.x}
          y2={p2.y}
          stroke="#f5eefc"
          strokeWidth="2"
          strokeDasharray="6 4"
        />
        {BOUNDARY_DATA.map((point, index) => {
          const side = point.x * nx + point.y * ny - offset >= 0 ? 1 : 0;
          const wrong = side !== point.label;
          return (
            <circle
              key={index}
              cx={mapX(point.x)}
              cy={mapY(point.y)}
              r={wrong ? 5.6 : 4.2}
              fill={point.label === 1 ? '#ff8f5a' : '#3ac6d1'}
              stroke={wrong ? '#ff958c' : '#0c0813'}
              strokeWidth={wrong ? 2 : 1}
            />
          );
        })}
      </svg>

      <div className="ml-grid-2 ml-gap-sm" style={{ marginTop: '0.7rem' }}>
        <div>
          <label htmlFor="ml-angle-slider" className="ml-control-head">
            <span>Boundary angle</span>
            <strong>{angle}°</strong>
          </label>
          <input
            id="ml-angle-slider"
            type="range"
            min={-180}
            max={180}
            step={5}
            value={angle}
            onChange={(event) => setAngle(Number(event.target.value))}
            className="ml-range"
          />
        </div>
        <div>
          <label htmlFor="ml-offset-slider" className="ml-control-head">
            <span>Offset</span>
            <strong>{offset.toFixed(1)}</strong>
          </label>
          <input
            id="ml-offset-slider"
            type="range"
            min={-1}
            max={1}
            step={0.1}
            value={offset}
            onChange={(event) => setOffset(Number(event.target.value))}
            className="ml-range"
          />
        </div>
      </div>

      <div className="ml-row ml-between" style={{ marginTop: '0.7rem' }}>
        <div className="ml-metric" style={{ flex: 1 }}>
          <span>Accuracy</span>
          <strong>{(accuracy * 100).toFixed(0)}%</strong>
        </div>
        <div className="ml-metric" style={{ flex: 1 }}>
          <span>Misclassified</span>
          <strong className={errors > 7 ? 'ml-warn' : 'ml-ok'}>{errors} / {BOUNDARY_DATA.length}</strong>
        </div>
      </div>
      <div className="ml-row ml-gap-xs" style={{ marginTop: '0.65rem' }}>
        <button type="button" className="ml-btn ml-btn-sm ml-btn-outline" onClick={autoFit}>
          Auto-fit best line
        </button>
        <span className="ml-body" style={{ fontSize: '0.74rem' }}>
          Linear models cap out where classes overlap.
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* TreeDepthWidget                                                            */
/* -------------------------------------------------------------------------- */

const TREE_TRAIN = [0.36, 0.24, 0.16, 0.1, 0.066, 0.046, 0.033, 0.024, 0.018, 0.014, 0.011, 0.009];
const TREE_VAL = [0.31, 0.27, 0.25, 0.265, 0.29, 0.32, 0.355, 0.395, 0.435, 0.48, 0.525, 0.57];

export function TreeDepthWidget() {
  const [depth, setDepth] = useState(4);
  const [ensemble, setEnsemble] = useState(false);
  const index = depth - 1;
  const trainError = TREE_TRAIN[index];
  const valSingle = TREE_VAL[index];
  const valEnsemble = 0.255 + (valSingle - 0.25) * 0.42 + index * 0.003;
  const valError = ensemble ? valEnsemble : valSingle;

  const width = 320;
  const height = 96;
  const pathFor = (values: number[]) =>
    values
      .map((value, i) => {
        const x = 8 + (i / (values.length - 1)) * (width - 16);
        const y = height - 10 - (value / 0.62) * (height - 22);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  const markerX = 8 + (index / (TREE_VAL.length - 1)) * (width - 16);

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Tree depth & variance</span>
        <TreePine className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="ml-plot" aria-hidden="true">
        <path d={pathFor(TREE_TRAIN)} fill="none" stroke="#ff8f5a" strokeWidth="1.8" />
        <path d={pathFor(TREE_VAL)} fill="none" stroke="#3ac6d1" strokeWidth="1.8" />
        <path
          d={pathFor(TREE_VAL.map((value, i) => 0.255 + (value - 0.25) * 0.42 + i * 0.003))}
          fill="none"
          stroke="#c8abff"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <line x1={markerX} y1="4" x2={markerX} y2={height - 10} stroke="var(--ml-ink)" strokeDasharray="2 3" />
      </svg>
      <div className="ml-control-head" style={{ marginTop: '0.65rem' }}>
        <span>Max tree depth</span>
        <strong>{depth}</strong>
      </div>
      <input
        type="range"
        min={1}
        max={12}
        step={1}
        value={depth}
        aria-label="Tree max depth"
        onChange={(event) => setDepth(Number(event.target.value))}
        className="ml-range"
      />
      <div className="ml-row ml-wrap ml-gap-xs" style={{ marginTop: '0.55rem' }}>
        <button
          type="button"
          className={cn('ml-switch', ensemble && 'is-on')}
          aria-pressed={ensemble}
          onClick={() => setEnsemble((value) => !value)}
        >
          {ensemble ? 'Bagged ensemble (variance reduced)' : 'Single tree'}
        </button>
      </div>
      <div className="ml-metric-grid" style={{ marginTop: '0.7rem' }}>
        <div className="ml-metric">
          <span>Train error</span>
          <strong>{trainError.toFixed(3)}</strong>
        </div>
        <div className="ml-metric">
          <span>Validation error</span>
          <strong className={valError > 0.32 ? 'ml-warn' : 'ml-ok'}>
            {valError.toFixed(3)}
          </strong>
        </div>
      </div>
      <p className="ml-feedback ml-margin-top" style={{ marginTop: '0.65rem' }}>
        {depth <= 2
          ? 'Shallow tree: underfitting. It misses interactions and has high bias.'
          : depth >= 9 && !ensemble
            ? 'Deep single tree memorizes training noise. Bagging averages many trees to cut variance.'
            : 'A moderate depth (or a bagged ensemble) balances bias and variance.'}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ThresholdWidget (metrics & imbalance)                                      */
/* -------------------------------------------------------------------------- */

function curvePoints(points: Array<{ x: number; y: number }>, width: number, height: number) {
  return points
    .map((point, index) => {
      const x = 4 + point.x * (width - 8);
      const y = height - 4 - point.y * (height - 8);
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

export function ThresholdWidget({ mode = 'metrics' }: { mode?: 'metrics' | 'imbalance' }) {
  const [scenario, setScenario] = useState<EvalScenario>(mode === 'imbalance' ? 'rare' : 'balanced');
  const [thresholdPct, setThresholdPct] = useState(50);
  const threshold = thresholdPct / 100;
  const samples = useMemo(() => makeEvalSamples(scenario), [scenario]);
  const metrics = useMemo(() => computeBinaryMetrics(samples, threshold), [samples, threshold]);
  const roc = useMemo(() => rocCurve(samples), [samples]);
  const pr = useMemo(() => prCurve(samples), [samples]);
  const rocAuc = useMemo(() => aucFromCurve(roc, 'roc'), [roc]);
  const prAuc = useMemo(() => aucFromCurve(pr, 'pr'), [pr]);

  const width = 142;
  const height = 104;
  const plotX = 4 + (1 - metrics.specificity) * (width - 8);
  const plotY = height - 4 - metrics.recall * (height - 8);
  const prX = 4 + metrics.recall * (width - 8);
  const prY = height - 4 - metrics.precision * (height - 8);

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>{mode === 'imbalance' ? 'Class imbalance & threshold' : 'Threshold & metric trade-off'}</span>
        <Activity className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div className="ml-tab-row" role="group" aria-label="Evaluation scenario">
        {EVAL_SCENARIOS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={cn('ml-tab', scenario === item.id && 'is-active')}
            aria-pressed={scenario === item.id}
            onClick={() => setScenario(item.id)}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div style={{ marginTop: '0.7rem' }}>
        <label htmlFor="ml-threshold-slider" className="ml-control-head">
          <span>Decision threshold</span>
          <strong>{threshold.toFixed(2)}</strong>
        </label>
        <input
          id="ml-threshold-slider"
          type="range"
          min={2}
          max={98}
          step={1}
          value={thresholdPct}
          onChange={(event) => setThresholdPct(Number(event.target.value))}
          className="ml-range"
        />
      </div>

      <div className="ml-metric-grid" style={{ marginTop: '0.7rem' }}>
        <div className="ml-metric">
          <span>Precision</span>
          <strong>{(metrics.precision * 100).toFixed(1)}%</strong>
        </div>
        <div className="ml-metric">
          <span>Recall</span>
          <strong>{(metrics.recall * 100).toFixed(1)}%</strong>
        </div>
        <div className="ml-metric">
          <span>F1</span>
          <strong>{metrics.f1.toFixed(3)}</strong>
        </div>
        <div className="ml-metric">
          <span>Accuracy</span>
          <strong className={metrics.accuracy > 0.9 && metrics.recall < 0.3 ? 'ml-warn' : ''}>
            {(metrics.accuracy * 100).toFixed(1)}%
          </strong>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.55rem',
          marginTop: '0.7rem',
        }}
      >
        <div className="ml-card-flat" style={{ padding: '0.45rem' }}>
          <div className="ml-mono-label" style={{ marginBottom: '0.25rem' }}>
            ROC · AUC {rocAuc.toFixed(2)}
          </div>
          <svg viewBox={`0 0 ${width} ${height}`} className="ml-plot" aria-hidden="true">
            <path d={curvePoints(roc, width, height)} fill="none" stroke="#3ac6d1" strokeWidth="1.7" />
            <circle cx={Math.max(4, plotX)} cy={plotY} r="3.6" fill="#ff8f5a" stroke="#0c0813" />
          </svg>
        </div>
        <div className="ml-card-flat" style={{ padding: '0.45rem' }}>
          <div className="ml-mono-label" style={{ marginBottom: '0.25rem' }}>
            PR · AUC {prAuc.toFixed(2)}
          </div>
          <svg viewBox={`0 0 ${width} ${height}`} className="ml-plot" aria-hidden="true">
            <path d={curvePoints(pr, width, height)} fill="none" stroke="#ff8f5a" strokeWidth="1.7" />
            <circle cx={Math.max(4, prX)} cy={prY} r="3.6" fill="#3ac6d1" stroke="#0c0813" />
          </svg>
        </div>
      </div>

      <div className="ml-confusion" style={{ marginTop: '0.7rem' }}>
        <div className="ml-confusion-cell is-tp">
          <span>True positive</span>
          <strong>{metrics.tp}</strong>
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

      <p className="ml-feedback ml-margin-top" style={{ marginTop: '0.65rem' }}>
        {metrics.accuracy > 0.9 && metrics.recall < 0.35
          ? `Accuracy ${(metrics.accuracy * 100).toFixed(1)}% hides that you catch only ${(metrics.recall * 100).toFixed(0)}% of positives. Lower the threshold or change the metric.`
          : mode === 'imbalance' && scenario === 'rare'
            ? 'With 8% positives, a model can look accurate while precision/recall stay poor. Move the threshold to match review capacity.'
            : `At threshold ${threshold.toFixed(2)}, ${metrics.tp + metrics.fp} of ${metrics.total} rows are flagged (${(metrics.alertRate * 100).toFixed(1)}% alert rate).`}
      </p>
    </div>
  );
}
