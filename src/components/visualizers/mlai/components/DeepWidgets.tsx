'use client';

import { useMemo, useState } from 'react';
import { BrainCircuit, Grid3X3, Layers, Radar, Settings2, Waypoints } from 'lucide-react';
import { cn } from '@/lib/utils';
import { forwardNet, initTinyNet } from '../lib/mlMath';

/* -------------------------------------------------------------------------- */
/* NeuralForwardWidget                                                        */
/* -------------------------------------------------------------------------- */

const FORWARD_NET = initTinyNet(3, 'tanh', 7);

const FORWARD_NODES = {
  inputs: [
    { x: 38, y: 58 },
    { x: 38, y: 132 },
  ],
  hidden: [
    { x: 158, y: 36 },
    { x: 158, y: 95 },
    { x: 158, y: 154 },
  ],
  output: { x: 282, y: 95 },
};

export function NeuralForwardWidget() {
  const [x, setX] = useState(0.65);
  const [y, setY] = useState(-0.4);
  const [label, setLabel] = useState<0 | 1>(1);
  const result = forwardNet(FORWARD_NET, x, y);
  const loss = -(label * Math.log(Math.max(1e-7, result.prob)) + (1 - label) * Math.log(Math.max(1e-7, 1 - result.prob)));

  const edges: Array<{ x1: number; y1: number; x2: number; y2: number; weight: number }> = [];
  FORWARD_NODES.inputs.forEach((input, i) => {
    FORWARD_NODES.hidden.forEach((node, j) => {
      edges.push({
        x1: input.x,
        y1: input.y,
        x2: node.x,
        y2: node.y,
        weight: FORWARD_NET.w1[j][i],
      });
    });
  });
  FORWARD_NODES.hidden.forEach((node, j) => {
    edges.push({
      x1: node.x,
      y1: node.y,
      x2: FORWARD_NODES.output.x,
      y2: FORWARD_NODES.output.y,
      weight: FORWARD_NET.w2[j],
    });
  });

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Forward pass microscope</span>
        <BrainCircuit className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <svg viewBox="0 0 320 190" className="ml-plot" aria-hidden="true">
        {edges.map((edge, index) => (
          <line
            key={index}
            x1={edge.x1}
            y1={edge.y1}
            x2={edge.x2}
            y2={edge.y2}
            stroke={edge.weight >= 0 ? '#ff8f5a' : '#3ac6d1'}
            strokeWidth={Math.min(2.4, 0.4 + Math.abs(edge.weight) * 1.4)}
            opacity={Math.min(0.85, 0.2 + Math.abs(edge.weight) * 0.5)}
          />
        ))}
        {FORWARD_NODES.inputs.map((node, index) => (
          <g key={`in-${index}`}>
            <circle cx={node.x} cy={node.y} r="16" fill="var(--ml-surface)" stroke="#ff8f5a" strokeWidth="2" />
            <text x={node.x} y={node.y + 3} textAnchor="middle" fontSize="9" fill="var(--ml-ink)" fontFamily="monospace">
              {index === 0 ? x.toFixed(1) : y.toFixed(1)}
            </text>
          </g>
        ))}
        {FORWARD_NODES.hidden.map((node, index) => {
          const activation = result.a1[index];
          return (
            <g key={`hid-${index}`}>
              <circle
                cx={node.x}
                cy={node.y}
                r="14"
                fill={activation >= 0 ? 'rgba(255,143,90,0.22)' : 'rgba(58,198,209,0.2)'}
                stroke={activation >= 0 ? '#ff8f5a' : '#3ac6d1'}
                strokeWidth="1.8"
              />
              <text x={node.x} y={node.y + 3} textAnchor="middle" fontSize="8" fill="var(--ml-ink)" fontFamily="monospace">
                {activation.toFixed(2)}
              </text>
            </g>
          );
        })}
        <g>
          <circle cx={FORWARD_NODES.output.x} cy={FORWARD_NODES.output.y} r="20" fill="var(--ml-surface)" stroke="var(--ml-ink)" strokeWidth="2" />
          <text x={FORWARD_NODES.output.x} y={FORWARD_NODES.output.y + 3} textAnchor="middle" fontSize="9.5" fill="var(--ml-ink)" fontFamily="monospace">
            {result.prob.toFixed(2)}
          </text>
          <text x={FORWARD_NODES.output.x} y="140" textAnchor="middle" fontSize="7.5" fill="#8f7aa8" fontFamily="monospace">
            p(y=1)
          </text>
        </g>
        <text x="38" y="176" textAnchor="middle" fontSize="7.5" fill="#8f7aa8" fontFamily="monospace">
          inputs
        </text>
        <text x="158" y="186" textAnchor="middle" fontSize="7.5" fill="#8f7aa8" fontFamily="monospace">
          hidden · tanh
        </text>
      </svg>

      <div className="ml-grid-2 ml-gap-sm" style={{ marginTop: '0.65rem' }}>
        <div>
          <label htmlFor="ml-x-slider" className="ml-control-head">
            <span>x₁</span>
            <strong>{x.toFixed(2)}</strong>
          </label>
          <input
            id="ml-x-slider"
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={x}
            onChange={(event) => setX(Number(event.target.value))}
            className="ml-range"
          />
        </div>
        <div>
          <label htmlFor="ml-y-slider" className="ml-control-head">
            <span>x₂</span>
            <strong>{y.toFixed(2)}</strong>
          </label>
          <input
            id="ml-y-slider"
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={y}
            onChange={(event) => setY(Number(event.target.value))}
            className="ml-range"
          />
        </div>
      </div>

      <div className="ml-row ml-wrap ml-gap-xs" style={{ marginTop: '0.65rem' }} role="group" aria-label="Target label">
        {([0, 1] as const).map((value) => (
          <button
            key={value}
            type="button"
            className={cn('ml-tab', label === value && 'is-active')}
            aria-pressed={label === value}
            onClick={() => setLabel(value)}
          >
            target y = {value}
          </button>
        ))}
      </div>

      <div className="ml-readouts">
        <div className="ml-readout">
          <span>p(y=1)</span>
          <strong>{result.prob.toFixed(3)}</strong>
        </div>
        <div className="ml-readout">
          <span>BCE loss</span>
          <strong>{loss.toFixed(3)}</strong>
        </div>
        <div className="ml-readout">
          <span>logit error</span>
          <strong className={loss > 1 ? 'ml-warn' : 'ml-ok'}>
            {loss > 1 ? 'large' : 'small'}
          </strong>
        </div>
      </div>
      <p className="ml-body" style={{ marginTop: '0.55rem', fontSize: '0.75rem' }}>
        Backprop starts from dL/dlogit = p − y and applies the chain rule backward through
        each layer to update weights.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* OptimizerWidget                                                            */
/* -------------------------------------------------------------------------- */

type OptimizerId = 'sgd' | 'momentum' | 'adam';

function optimize(optimizer: OptimizerId, lr: number) {
  let w1 = 1.6;
  let w2 = 1.4;
  let v1 = 0;
  let v2 = 0;
  let m1 = 0;
  let m2 = 0;
  let s1 = 0;
  let s2 = 0;
  const path: Array<[number, number]> = [[w1, w2]];
  let diverged = false;
  for (let step = 1; step <= 28; step += 1) {
    const g1 = w1;
    const g2 = 8 * w2;
    if (optimizer === 'sgd') {
      w1 -= lr * g1;
      w2 -= lr * g2;
    } else if (optimizer === 'momentum') {
      v1 = 0.9 * v1 - lr * g1;
      v2 = 0.9 * v2 - lr * g2;
      w1 += v1;
      w2 += v2;
    } else {
      m1 = 0.9 * m1 + 0.1 * g1;
      m2 = 0.9 * m2 + 0.1 * g2;
      s1 = 0.999 * s1 + 0.001 * g1 * g1;
      s2 = 0.999 * s2 + 0.001 * g2 * g2;
      const mh1 = m1 / (1 - 0.9 ** step);
      const mh2 = m2 / (1 - 0.9 ** step);
      const sh1 = s1 / (1 - 0.999 ** step);
      const sh2 = s2 / (1 - 0.999 ** step);
      w1 -= lr * mh1 / (Math.sqrt(sh1) + 1e-8);
      w2 -= lr * mh2 / (Math.sqrt(sh2) + 1e-8);
    }
    if (!Number.isFinite(w1) || !Number.isFinite(w2) || Math.abs(w1) > 50 || Math.abs(w2) > 50) {
      diverged = true;
      break;
    }
    path.push([w1, w2]);
  }
  const loss = diverged ? 999 : 0.5 * (w1 * w1 + 8 * w2 * w2);
  return { path, loss, diverged };
}

export function OptimizerWidget() {
  const [optimizer, setOptimizer] = useState<OptimizerId>('sgd');
  const [lrPct, setLrPct] = useState(3); // lr = 0.01 * lrPct
  const lr = lrPct / 100;
  const runs = useMemo(
    () => ({
      sgd: optimize('sgd', lr),
      momentum: optimize('momentum', lr),
      adam: optimize('adam', lr),
    }),
    [lr],
  );
  const selected = runs[optimizer];
  const width = 250;
  const height = 220;
  const scale = 62;
  const mapPoint = ([w1, w2]: [number, number]) => ({
    x: width / 2 + w1 * scale,
    y: height / 2 - w2 * scale,
  });
  const pathString = selected.path
    .map((point, index) => {
      const p = mapPoint(point);
      return `${index === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Optimizer race on an ill-conditioned valley</span>
        <Waypoints className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div className="ml-row ml-wrap ml-gap-xs" role="group" aria-label="Optimizer">
        {(['sgd', 'momentum', 'adam'] as const).map((id) => (
          <button
            key={id}
            type="button"
            className={cn('ml-tab', optimizer === id && 'is-active')}
            aria-pressed={optimizer === id}
            onClick={() => setOptimizer(id)}
          >
            {id === 'sgd' ? 'SGD' : id === 'momentum' ? 'SGD + Momentum' : 'Adam'}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="ml-plot" style={{ marginTop: '0.7rem' }} aria-hidden="true">
        {[0.2, 0.8, 2, 4.5].map((level) => (
          <ellipse
            key={level}
            cx={width / 2}
            cy={height / 2}
            rx={Math.sqrt(2 * level) * scale}
            ry={Math.sqrt(level / 4) * scale}
            fill="none"
            stroke="var(--ml-line-strong)"
            strokeDasharray="3 4"
          />
        ))}
        {(['sgd', 'momentum', 'adam'] as const).map((id) => {
          if (id === optimizer) return null;
          const d = runs[id].path
            .map((point, index) => {
              const p = mapPoint(point);
              return `${index === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <path key={id} d={d} fill="none" stroke="var(--ml-line-strong)" strokeWidth="1.2" opacity="0.55" />
          );
        })}
        <path d={pathString} fill="none" stroke="#ff8f5a" strokeWidth="2.2" strokeLinejoin="round" />
        {selected.path.map((point, index) => {
          const p = mapPoint(point);
          return (
            <circle
              key={index}
              cx={p.x}
              cy={p.y}
              r={index === selected.path.length - 1 ? 4.5 : 2.2}
              fill={index === selected.path.length - 1 ? '#ff8f5a' : '#3ac6d1'}
            />
          );
        })}
      </svg>

      <div style={{ marginTop: '0.65rem' }}>
        <label htmlFor="ml-opt-lr" className="ml-control-head">
          <span>Learning rate</span>
          <strong>{lr.toFixed(2)}</strong>
        </label>
        <input
          id="ml-opt-lr"
          type="range"
          min={0.5}
          max={16}
          step={0.5}
          value={lrPct}
          onChange={(event) => setLrPct(Number(event.target.value))}
          className="ml-range"
        />
      </div>

      <div className="ml-metric-grid" style={{ marginTop: '0.65rem' }}>
        {(['sgd', 'momentum', 'adam'] as const).map((id) => (
          <div key={id} className="ml-metric">
            <span>{id === 'sgd' ? 'SGD' : id === 'momentum' ? 'Momentum' : 'Adam'}</span>
            <strong className={runs[id].diverged ? 'ml-danger' : optimizer === id ? 'ml-ok' : ''}>
              {runs[id].diverged ? 'diverged' : runs[id].loss.toExponential(1)}
            </strong>
          </div>
        ))}
        <div className="ml-metric">
          <span>Steps</span>
          <strong>28</strong>
        </div>
      </div>
      <p className="ml-feedback ml-margin-top">
        {selected.diverged
          ? `At lr=${lr.toFixed(2)}, ${optimizer} explodes off the valley. Lower the learning rate or add clipping/warmup.`
          : optimizer === 'sgd'
            ? 'SGD zigzags or crawls because the narrow axis has an 8× steeper gradient.'
            : optimizer === 'momentum'
              ? 'Momentum accumulates velocity along consistent directions, damping zigzags — but large LRs overshoot.'
              : 'Adam scales each coordinate by its gradient history, moving faster in flat directions while remaining stable.'}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* InitNormWidget                                                             */
/* -------------------------------------------------------------------------- */

export function InitNormWidget() {
  const [scale, setScale] = useState(1);
  const [normalized, setNormalized] = useState(false);
  const layers = 6;
  const variances: number[] = [];
  let variance = 1;
  for (let layer = 0; layer < layers; layer += 1) {
    variance = normalized ? 1 : Math.min(1e6, variance * scale * scale);
    variances.push(variance);
  }
  const finalVariance = variances[variances.length - 1];
  const status =
    finalVariance > 20
      ? 'exploding'
      : finalVariance < 0.02
        ? 'vanishing'
        : 'stable';
  const barHeight = (value: number) => {
    const exponent = Math.log10(Math.max(1e-6, value));
    return Math.max(4, Math.min(100, ((exponent + 5) / 10) * 100));
  };

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Signal variance through 6 layers</span>
        <Layers className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div className="ml-bars" aria-hidden="true">
        {variances.map((value, index) => (
          <div key={index} className="ml-bar-col">
            <div className="ml-bar-track">
              <div
                className={cn(
                  'ml-bar-fill',
                  status === 'vanishing' && 'is-teal',
                  status === 'exploding' && 'is-violet',
                )}
                style={{ height: `${barHeight(value)}%` }}
              />
            </div>
            <span className="ml-bar-label">L{index + 1}</span>
          </div>
        ))}
      </div>

      <div style={{ marginTop: '0.7rem' }}>
        <label htmlFor="ml-init-scale" className="ml-control-head">
          <span>Initialization scale</span>
          <strong>{scale.toFixed(2)}×</strong>
        </label>
        <input
          id="ml-init-scale"
          type="range"
          min={0.5}
          max={1.6}
          step={0.05}
          value={scale}
          onChange={(event) => setScale(Number(event.target.value))}
          className="ml-range"
        />
      </div>

      <div className="ml-row ml-wrap ml-gap-xs" style={{ marginTop: '0.55rem' }}>
        <button
          type="button"
          className={cn('ml-switch', normalized && 'is-on')}
          aria-pressed={normalized}
          onClick={() => setNormalized((value) => !value)}
        >
          {normalized ? 'LayerNorm / RMSNorm enabled' : 'No normalization'}
        </button>
      </div>

      <div className="ml-metric-grid" style={{ marginTop: '0.65rem' }}>
        <div className="ml-metric">
          <span>Final-layer variance</span>
          <strong className={status === 'stable' ? 'ml-ok' : 'ml-warn'}>
            {finalVariance < 0.01 || finalVariance > 1000
              ? finalVariance.toExponential(1)
              : finalVariance.toFixed(2)}
          </strong>
        </div>
        <div className="ml-metric">
          <span>Signal state</span>
          <strong className={status === 'stable' ? 'ml-ok' : 'ml-warn'}>{status}</strong>
        </div>
      </div>
      <p className="ml-feedback ml-margin-top">
        {normalized
          ? 'Normalization re-centers and rescales each layer, keeping activations near unit variance even if raw init scale is off.'
          : status === 'vanishing'
            ? 'Variance shrinks exponentially across layers — early-layer gradients will vanish. Use He/Xavier init or normalization.'
            : status === 'exploding'
              ? 'Variance compounds across layers, saturating activations and destabilizing gradients. Rescale init or normalize.'
              : 'Variance is stable across depth. Residual paths also give gradients a clean identity route.'}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ConvWidget                                                                 */
/* -------------------------------------------------------------------------- */

const CONV_INPUT = [
  [0, 0, 1, 1, 0, 0],
  [0, 0, 1, 1, 0, 0],
  [0, 0, 1, 1, 0, 0],
  [0, 0, 1, 1, 0, 0],
  [0, 0, 1, 1, 0, 0],
  [0, 0, 1, 1, 0, 0],
];

const KERNELS = [
  { id: 'vertical', label: 'Vertical edge', matrix: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]] },
  { id: 'horizontal', label: 'Horizontal edge', matrix: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]] },
  { id: 'blur', label: 'Blur', matrix: [[1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9]] },
  { id: 'sharpen', label: 'Sharpen', matrix: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]] },
] as const;

export function ConvWidget() {
  const [kernelId, setKernelId] = useState<(typeof KERNELS)[number]['id']>('vertical');
  const [stride, setStride] = useState<1 | 2>(1);
  const kernel = KERNELS.find((item) => item.id === kernelId) ?? KERNELS[0];
  const outputSize = Math.floor((6 - 3) / stride) + 1;

  const output = useMemo(() => {
    const rows: number[][] = [];
    for (let oy = 0; oy < outputSize; oy += 1) {
      const row: number[] = [];
      for (let ox = 0; ox < outputSize; ox += 1) {
        let sum = 0;
        for (let ky = 0; ky < 3; ky += 1) {
          for (let kx = 0; kx < 3; kx += 1) {
            sum += CONV_INPUT[oy * stride + ky][ox * stride + kx] * kernel.matrix[ky][kx];
          }
        }
        row.push(sum);
      }
      rows.push(row);
    }
    return rows;
  }, [kernel, outputSize, stride]);

  const maxAbs = Math.max(1e-6, ...output.flat().map((value) => Math.abs(value)));
  const cellColor = (value: number, max: number) => {
    const ratio = Math.min(1, Math.abs(value) / max);
    if (Math.abs(value) < 1e-6) return 'transparent';
    return value > 0
      ? `rgba(255, 143, 90, ${0.16 + ratio * 0.76})`
      : `rgba(58, 198, 209, ${0.16 + ratio * 0.76})`;
  };

  const gridStyle = (size: number) =>
    ({
      display: 'grid',
      gridTemplateColumns: `repeat(${size}, 1fr)`,
      gap: '3px',
    }) as const;

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>2D convolution microscope</span>
        <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div className="ml-row ml-wrap ml-gap-xs" role="group" aria-label="Kernel">
        {KERNELS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={cn('ml-tab', kernelId === item.id && 'is-active')}
            aria-pressed={kernelId === item.id}
            onClick={() => setKernelId(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="ml-row ml-gap-xs" style={{ marginTop: '0.5rem' }} role="group" aria-label="Stride">
        {([1, 2] as const).map((value) => (
          <button
            key={value}
            type="button"
            className={cn('ml-tab', stride === value && 'is-active')}
            aria-pressed={stride === value}
            onClick={() => setStride(value)}
          >
            stride {value}
          </button>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'auto auto auto',
          gap: '0.6rem',
          alignItems: 'start',
          marginTop: '0.75rem',
        }}
      >
        <div>
          <div className="ml-mono-label" style={{ marginBottom: '0.25rem' }}>
            input 6×6
          </div>
          <div style={gridStyle(6)} role="img" aria-label="6 by 6 input grid with a vertical bright stripe">
            {CONV_INPUT.flat().map((value, index) => (
              <span
                key={index}
                style={{
                  width: '16px',
                  height: '16px',
                  borderRadius: '3px',
                  border: '1px solid var(--ml-line)',
                  background: value ? 'rgba(255,143,90,0.65)' : 'transparent',
                }}
              />
            ))}
          </div>
        </div>
        <div>
          <div className="ml-mono-label" style={{ marginBottom: '0.25rem' }}>
            kernel 3×3
          </div>
          <div style={gridStyle(3)} role="img" aria-label={`3 by 3 ${kernel.label} kernel`}>
            {kernel.matrix.flat().map((value, index) => (
              <span
                key={index}
                className="ml-font-mono"
                style={{
                  width: '30px',
                  height: '22px',
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: '3px',
                  fontSize: '7.5px',
                  border: '1px solid var(--ml-line)',
                  background: cellColor(value, 1),
                  color: Math.abs(value) > 0.42 ? '#0b0713' : 'var(--ml-ink)',
                }}
              >
                {Number(value.toFixed(2))}
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="ml-mono-label" style={{ marginBottom: '0.25rem' }}>
            output {outputSize}×{outputSize}
          </div>
          <div
            style={gridStyle(outputSize)}
            role="img"
            aria-label={`${outputSize} by ${outputSize} feature map after convolution with the ${kernel.label} kernel`}
          >
            {output.flat().map((value, index) => (
              <span
                key={index}
                className="ml-font-mono"
                style={{
                  minWidth: '22px',
                  height: '22px',
                  padding: '0 2px',
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: '3px',
                  fontSize: '7px',
                  border: '1px solid var(--ml-line)',
                  background: cellColor(value, maxAbs),
                  color: Math.abs(value) / maxAbs > 0.42 ? '#0b0713' : 'var(--ml-ink)',
                }}
              >
                {Number(value.toFixed(1))}
              </span>
            ))}
          </div>
        </div>
      </div>

      <p className="ml-feedback ml-margin-top">
        Output size = ⌊(6 − 3) / {stride}⌋ + 1 = {outputSize}. Weights are shared across every
        window, so the same vertical-edge detector fires anywhere in the image.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* AttentionWidget                                                            */
/* -------------------------------------------------------------------------- */

const ATTENTION_TOKENS = [
  { token: 'the', vec: [0.1, 0.1, 0.1, 0.1] },
  { token: 'cat', vec: [1.0, 0.1, 0.8, 0.1] },
  { token: 'sat', vec: [0.5, 0.4, 0.9, 0.1] },
  { token: 'on', vec: [0.2, 0.5, 0.2, 0.1] },
  { token: 'mat', vec: [0.9, 0.1, 0.7, 0.2] },
];

export function AttentionWidget() {
  const [queryIndex, setQueryIndex] = useState(2);
  const [temperature, setTemperature] = useState(1);

  const weights = useMemo(() => {
    const q = ATTENTION_TOKENS[queryIndex].vec;
    const scores = ATTENTION_TOKENS.map((item) => {
      const dot = item.vec.reduce((sum, value, index) => sum + value * q[index], 0);
      return dot / Math.sqrt(4) / temperature;
    });
    const max = Math.max(...scores);
    const exps = scores.map((score) => Math.exp(score - max));
    const total = exps.reduce((sum, value) => sum + value, 0);
    return exps.map((value) => value / total);
  }, [queryIndex, temperature]);

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Scaled dot-product attention (toy vectors)</span>
        <Radar className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div className="ml-row ml-wrap ml-gap-xs">
        {ATTENTION_TOKENS.map((item, index) => (
          <button
            key={index}
            type="button"
            className={cn('ml-tab', queryIndex === index && 'is-active')}
            aria-pressed={queryIndex === index}
            onClick={() => setQueryIndex(index)}
          >
            query: {item.token}
          </button>
        ))}
      </div>

      <div className="ml-stack ml-gap-xs" style={{ marginTop: '0.75rem' }}>
        {ATTENTION_TOKENS.map((item, index) => (
          <div
            key={index}
            style={{
              display: 'grid',
              gridTemplateColumns: '44px minmax(0,1fr) 46px',
              gap: '0.5rem',
              alignItems: 'center',
            }}
          >
            <span className="ml-font-mono" style={{ fontSize: '0.72rem' }}>
              {item.token}
            </span>
            <div className="ml-meter" style={{ height: '10px' }} aria-hidden="true">
              <span
                style={{
                  width: `${Math.round(weights[index] * 100)}%`,
                  background: index === queryIndex ? 'var(--ml-teal-solid)' : 'var(--ml-accent-fill)',
                }}
              />
            </div>
            <span className="ml-font-mono" style={{ fontSize: '0.68rem', textAlign: 'right' }}>
              {(weights[index] * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>

      <div style={{ marginTop: '0.65rem' }}>
        <label htmlFor="ml-attn-temp" className="ml-control-head">
          <span>Softmax temperature</span>
          <strong>{temperature.toFixed(2)}</strong>
        </label>
        <input
          id="ml-attn-temp"
          type="range"
          min={0.3}
          max={2.5}
          step={0.1}
          value={temperature}
          onChange={(event) => setTemperature(Number(event.target.value))}
          className="ml-range"
        />
      </div>

      <p className="ml-feedback ml-margin-top">
        Scores are q·k / √d, then softmax turns them into weights that sum to 1. Lower
        temperature sharpens attention onto the highest-scoring token; higher temperature
        spreads it. Real models learn the Q/K projections from data.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* FinetuneWidget (transfer & LoRA modes)                                     */
/* -------------------------------------------------------------------------- */

export function FinetuneWidget({ mode = 'transfer' }: { mode?: 'transfer' | 'lora' }) {
  const [datasetSize, setDatasetSize] = useState(600);
  const [strategy, setStrategy] = useState<'probe' | 'top' | 'full'>('probe');
  const [rankIndex, setRankIndex] = useState(2);
  const ranks = [4, 8, 16, 32];
  const rank = ranks[rankIndex];

  if (mode === 'lora') {
    const baseParams = 7_000_000_000;
    const trainable = rank * 4096 * 2 * 4 * 32; // rank*(d_in+d_out)*4 projections*32 layers
    const pct = (trainable / baseParams) * 100;
    const adapterMb = (trainable * 2) / 1_000_000;
    return (
      <div className="ml-widget-frame">
        <div className="ml-widget-title">
          <span>LoRA adapter budget · 7B model</span>
          <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
        </div>
        <div className="ml-control-head">
          <span>LoRA rank r</span>
          <strong>{rank}</strong>
        </div>
        <input
          type="range"
          min={0}
          max={ranks.length - 1}
          step={1}
          value={rankIndex}
          aria-label="LoRA rank"
          onChange={(event) => setRankIndex(Number(event.target.value))}
          className="ml-range"
        />
        <div className="ml-metric-grid" style={{ marginTop: '0.7rem' }}>
          <div className="ml-metric">
            <span>Trainable params</span>
            <strong>{(trainable / 1_000_000).toFixed(1)}M</strong>
          </div>
          <div className="ml-metric">
            <span>% of base 7B</span>
            <strong>{pct.toFixed(2)}%</strong>
          </div>
          <div className="ml-metric">
            <span>Adapter size (FP16)</span>
            <strong>{adapterMb.toFixed(1)} MB</strong>
          </div>
          <div className="ml-metric">
            <span>Optimizer memory</span>
            <strong>tiny vs full</strong>
          </div>
        </div>
        <div className="ml-bars" style={{ marginTop: '0.7rem', minHeight: '40px' }} aria-hidden="true">
          <div className="ml-bar-col">
            <div className="ml-bar-track" style={{ height: '36px' }}>
              <div className="ml-bar-fill" style={{ height: `${Math.max(4, (rank / 32) * 100)}%` }} />
            </div>
            <span className="ml-bar-label">capacity</span>
          </div>
          <div className="ml-bar-col">
            <div className="ml-bar-track" style={{ height: '36px' }}>
              <div className="ml-bar-fill is-teal" style={{ height: `${Math.max(4, pct * 160)}%` }} />
            </div>
            <span className="ml-bar-label">param share</span>
          </div>
        </div>
        <p className="ml-feedback ml-margin-top">
          {rank <= 8
            ? 'Small rank (4–8) suits format, tone, or narrow style adaptation with minimal overfitting risk.'
            : rank >= 32
              ? 'Higher rank adds capacity for deeper domain adaptation, but needs more data and can overfit small datasets.'
              : 'Rank 16 is a common default for domain adaptation: a strong capacity-to-cost balance.'}
        </p>
      </div>
    );
  }

  const accuracyFor = (kind: typeof strategy, n: number) => {
    if (kind === 'probe') return 0.78 + 0.08 * (1 - Math.exp(-n / 1200));
    if (kind === 'top') return 0.76 + 0.14 * (1 - Math.exp(-n / 1500)) + (n < 400 ? -0.04 : 0);
    return 0.72 + 0.19 * (1 - Math.exp(-n / 2500)) + (n < 800 ? -0.07 : 0);
  };
  const current = accuracyFor(strategy, datasetSize);
  const best =
    datasetSize < 900 ? 'probe' : datasetSize < 2400 ? 'top' : 'full';

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Transfer strategy vs dataset size</span>
        <TrendingBars />
      </div>
      <div className="ml-tab-row" role="group" aria-label="Fine-tuning strategy">
        {(
          [
            ['probe', 'Linear probe · 0.1% params'],
            ['top', 'Top blocks · ~25% params'],
            ['full', 'Full fine-tune · 100%'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={cn('ml-tab', strategy === id && 'is-active')}
            aria-pressed={strategy === id}
            onClick={() => setStrategy(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div style={{ marginTop: '0.7rem' }}>
        <label htmlFor="ml-dataset-slider" className="ml-control-head">
          <span>Labeled target examples</span>
          <strong>{datasetSize.toLocaleString()}</strong>
        </label>
        <input
          id="ml-dataset-slider"
          type="range"
          min={100}
          max={5000}
          step={100}
          value={datasetSize}
          onChange={(event) => setDatasetSize(Number(event.target.value))}
          className="ml-range"
        />
      </div>
      <div className="ml-metric-grid" style={{ marginTop: '0.7rem' }}>
        <div className="ml-metric">
          <span>Estimated accuracy</span>
          <strong>{(current * 100).toFixed(1)}%</strong>
        </div>
        <div className="ml-metric">
          <span>Best fit at this size</span>
          <strong className="ml-ok">
            {best === 'probe' ? 'Linear probe' : best === 'top' ? 'Top blocks' : 'Full fine-tune'}
          </strong>
        </div>
      </div>
      <div className="ml-bars" style={{ marginTop: '0.65rem', minHeight: '50px' }} aria-hidden="true">
        {(
          [
            ['probe', 'probe'],
            ['top', 'top'],
            ['full', 'full'],
          ] as const
        ).map(([id, label]) => (
          <div key={id} className="ml-bar-col">
            <div className="ml-bar-track" style={{ height: '40px' }}>
              <div
                className={cn('ml-bar-fill', id === best && 'is-teal')}
                style={{ height: `${accuracyFor(id, datasetSize) * 100}%` }}
              />
            </div>
            <span className="ml-bar-label">{label}</span>
          </div>
        ))}
      </div>
      <p className="ml-feedback ml-margin-top">
        {best === 'probe'
          ? 'With limited labels, freezing the backbone plus a regularized head avoids overfitting and gives a strong baseline.'
          : best === 'top'
            ? 'Moderate data supports unfreezing the top blocks with a small backbone learning rate.'
            : 'Enough data and compute: full fine-tuning or LoRA can adapt deeper representations — validate on a stratified holdout.'}
      </p>
    </div>
  );
}

function TrendingBars() {
  return <Layers className="h-3.5 w-3.5" aria-hidden="true" />;
}
