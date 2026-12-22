'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  linearGradientStep,
  linearLoss,
  makeLinearRegressionData,
} from '../lib/mlMath';

const DATA = makeLinearRegressionData(7, 18);
const LEARNING_RATES = [
  { value: 0.03, label: '0.03', hint: 'Slow & stable' },
  { value: 0.18, label: '0.18', hint: 'Fast & stable' },
  { value: 1.4, label: '1.4', hint: 'Too high · diverges' },
] as const;

const PLOT = {
  left: 44,
  right: 420,
  top: 20,
  bottom: 220,
  xMin: -2,
  xMax: 2,
  yMin: -1.8,
  yMax: 2.2,
} as const;

function mapX(x: number): number {
  return PLOT.left + ((x - PLOT.xMin) / (PLOT.xMax - PLOT.xMin)) * (PLOT.right - PLOT.left);
}

function mapY(y: number): number {
  return PLOT.bottom - ((y - PLOT.yMin) / (PLOT.yMax - PLOT.yMin)) * (PLOT.bottom - PLOT.top);
}

export function HeroDescent() {
  const [lr, setLr] = useState(0.18);
  const [w, setW] = useState(0);
  const [b, setB] = useState(0);
  const [epochs, setEpochs] = useState(0);
  const [loss, setLoss] = useState(() => linearLoss(DATA, 0, 0));
  const [history, setHistory] = useState<number[]>([]);
  const [diverged, setDiverged] = useState(false);
  const [playing, setPlaying] = useState(false);
  const startedRef = useRef(false);
  const autoTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    autoTimeoutRef.current = window.setTimeout(() => {
      autoTimeoutRef.current = null;
      setPlaying(true);
    }, 500);
    return () => {
      if (autoTimeoutRef.current !== null) {
        window.clearTimeout(autoTimeoutRef.current);
        autoTimeoutRef.current = null;
      }
    };
  }, []);

  const step = () => {
    if (diverged || epochs >= 80) return;
    const next = linearGradientStep(DATA, w, b, lr);
    if (next.diverged) {
      setDiverged(true);
      setPlaying(false);
      setW(next.w);
      setB(next.b);
      setLoss(next.loss);
      return;
    }
    setW(next.w);
    setB(next.b);
    setLoss(next.loss);
    setEpochs((value) => value + 1);
    setHistory((values) => [...values.slice(-47), next.loss]);
  };

  useEffect(() => {
    if (!playing || diverged) return;
    if (epochs >= 80) {
      setPlaying(false);
      return;
    }
    const interval = window.setInterval(step, 90);
    return () => window.clearInterval(interval);
  });

  const reset = (nextLr = lr) => {
    if (autoTimeoutRef.current !== null) {
      window.clearTimeout(autoTimeoutRef.current);
      autoTimeoutRef.current = null;
    }
    setLr(nextLr);
    setW(0);
    setB(0);
    setEpochs(0);
    setLoss(linearLoss(DATA, 0, 0));
    setHistory([]);
    setDiverged(false);
    setPlaying(false);
  };

  const lineEnds = useMemo(() => {
    const x1 = -2;
    const x2 = 2;
    return {
      x1: mapX(x1),
      y1: mapY(w * x1 + b),
      x2: mapX(x2),
      y2: mapY(w * x2 + b),
    };
  }, [w, b]);

  const lossPath = useMemo(() => {
    if (history.length < 2) return '';
    const maxLoss = Math.max(2, ...history);
    return history
      .map((value, index) => {
        const x = (index / Math.max(1, history.length - 1)) * 96 + 2;
        const y = 24 - Math.min(1, value / maxLoss) * 20;
        return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [history]);

  const converged = !diverged && !playing && (epochs >= 80 || loss < 0.05);

  const status = diverged
    ? 'Diverged — the learning rate is too high.'
    : converged
      ? 'Converged: the fitted line now sits close to the true relationship.'
      : playing
        ? 'Descending along the negative gradient.'
        : 'Press Train to run gradient descent.';

  const stateLabel = diverged
    ? 'Diverged'
    : converged
      ? 'Converged'
      : playing
        ? 'Training'
        : 'Ready';

  return (
    <div className="ml-instrument">
      <div className="ml-instrument-head">
        <div className="ml-instrument-title">
          <span className="ml-status-dot" aria-hidden="true" />
          <strong>Linear regression</strong>
          <span>MSE · full batch</span>
        </div>
        <span
          className={cn(
            'ml-instrument-state',
            diverged && 'is-bad',
            converged && 'is-ok',
          )}
        >
          {stateLabel}
        </span>
      </div>

      <div className="ml-instrument-body">
        <div className="ml-plot-frame">
          <svg
            className="ml-plot"
            viewBox="0 0 440 252"
            role="img"
            aria-label={`Linear regression gradient descent plot. Epoch ${epochs}, loss ${loss.toFixed(3)}, weights w=${w.toFixed(2)} b=${b.toFixed(2)}.`}
          >
            <defs>
              <clipPath id="ml-hero-plot-clip">
                <rect
                  x={PLOT.left}
                  y={PLOT.top}
                  width={PLOT.right - PLOT.left}
                  height={PLOT.bottom - PLOT.top}
                />
              </clipPath>
            </defs>

            <rect
              x={PLOT.left}
              y={PLOT.top}
              width={PLOT.right - PLOT.left}
              height={PLOT.bottom - PLOT.top}
              fill="var(--ml-plot-bg)"
            />

            <g className="ml-plot-grid">
              {[-2, -1, 0, 1, 2].map((value) => (
                <line
                  key={`v-${value}`}
                  x1={mapX(value)}
                  y1={PLOT.top}
                  x2={mapX(value)}
                  y2={PLOT.bottom}
                />
              ))}
              {[-1, 0, 1, 2].map((value) => (
                <line
                  key={`h-${value}`}
                  x1={PLOT.left}
                  y1={mapY(value)}
                  x2={PLOT.right}
                  y2={mapY(value)}
                />
              ))}
            </g>

            <g className="ml-plot-axis">
              <line x1={PLOT.left} y1={mapY(0)} x2={PLOT.right} y2={mapY(0)} />
              <line x1={mapX(0)} y1={PLOT.top} x2={mapX(0)} y2={PLOT.bottom} />
              <line x1={PLOT.left} y1={PLOT.top} x2={PLOT.left} y2={PLOT.bottom} />
              <line x1={PLOT.left} y1={PLOT.bottom} x2={PLOT.right} y2={PLOT.bottom} />
            </g>

            <g className="ml-plot-ticks">
              {[-2, -1, 0, 1, 2].map((value) => (
                <text key={`tx-${value}`} x={mapX(value)} y={PLOT.bottom + 16} textAnchor="middle">
                  {value}
                </text>
              ))}
              {[-1, 0, 1, 2].map((value) => (
                <text key={`ty-${value}`} x={PLOT.left - 10} y={mapY(value) + 3.2} textAnchor="end">
                  {value}
                </text>
              ))}
              <text x={PLOT.right} y={PLOT.bottom + 16} textAnchor="end">
                x
              </text>
            </g>

            <g className="ml-plot-legend">
              <line x1="56" y1="34" x2="78" y2="34" className="ml-plot-true" />
              <text x="84" y="37.5">true y = 0.9x + 0.2</text>
              <line x1="56" y1="49" x2="78" y2="49" className="ml-plot-fit" />
              <text x="84" y="52.5">fitted line</text>
            </g>

            <g clipPath="url(#ml-hero-plot-clip)">
              {/* true relationship */}
              <line
                x1={mapX(-2)}
                y1={mapY(0.9 * -2 + 0.2)}
                x2={mapX(2)}
                y2={mapY(0.9 * 2 + 0.2)}
                className="ml-plot-true"
              />

              {DATA.map((point, index) => {
                const fittedY = mapY(w * point.x + b);
                const pointY = mapY(point.y);
                return (
                  <line
                    key={`r-${index}`}
                    x1={mapX(point.x)}
                    y1={pointY}
                    x2={mapX(point.x)}
                    y2={fittedY}
                    className="ml-plot-residual"
                  />
                );
              })}

              {/* fitted line */}
              <line
                x1={lineEnds.x1}
                y1={lineEnds.y1}
                x2={lineEnds.x2}
                y2={lineEnds.y2}
                className="ml-plot-fit"
              />

              {DATA.map((point, index) => (
                <circle
                  key={`p-${index}`}
                  cx={mapX(point.x)}
                  cy={mapY(point.y)}
                  r="4.2"
                  className="ml-plot-point"
                />
              ))}
            </g>
          </svg>
        </div>

        <div className="ml-instrument-readouts">
          <div className="ml-readout">
            <span>Epoch</span>
            <strong>{String(epochs).padStart(2, '0')} / 80</strong>
          </div>
          <div className="ml-readout">
            <span>MSE loss</span>
            <strong>{diverged ? '∞' : loss.toFixed(3)}</strong>
          </div>
          <div className="ml-readout">
            <span>w · b</span>
            <strong>
              {w.toFixed(2)} · {b.toFixed(2)}
            </strong>
          </div>
          <div className="ml-readout ml-readout-trace">
            <span>Loss trace</span>
            <svg viewBox="0 0 100 28" aria-hidden="true">
              {lossPath ? (
                <path d={lossPath} className="ml-trace-line" />
              ) : (
                <line x1="2" y1="24" x2="98" y2="24" className="ml-trace-empty" />
              )}
            </svg>
          </div>
        </div>

        <p
          className={cn(
            'ml-instrument-status',
            diverged && 'is-bad',
            converged && 'is-ok',
          )}
          aria-live="polite"
        >
          {status}
        </p>
      </div>

      <div className="ml-instrument-foot">
        <div className="ml-lr-group" role="group" aria-label="Learning rate">
          <span className="ml-control-label">Learning rate</span>
          <div className="ml-segment">
            {LEARNING_RATES.map((option) => (
              <button
                key={option.value}
                type="button"
                className={cn('ml-segment-btn', lr === option.value && 'is-active')}
                onClick={() => reset(option.value)}
                aria-pressed={lr === option.value}
                title={option.hint}
              >
                lr {option.label}
              </button>
            ))}
          </div>
        </div>
        <div className="ml-instrument-actions">
          <button
            type="button"
            className="ml-btn ml-btn-sm ml-btn-primary"
            onClick={() => {
              if (autoTimeoutRef.current !== null) {
                window.clearTimeout(autoTimeoutRef.current);
                autoTimeoutRef.current = null;
              }
              if (diverged || epochs >= 80) reset();
              else setPlaying((value) => !value);
            }}
            aria-label={playing ? 'Pause training' : 'Train linear regression'}
          >
            {playing ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {playing ? 'Pause' : 'Train'}
          </button>
          <button
            type="button"
            className="ml-btn ml-btn-sm ml-btn-outline"
            onClick={() => {
              if (autoTimeoutRef.current !== null) {
                window.clearTimeout(autoTimeoutRef.current);
                autoTimeoutRef.current = null;
              }
              setPlaying(false);
              step();
            }}
            aria-label="Step one gradient descent update"
          >
            <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
            Step
          </button>
          <button
            type="button"
            className="ml-btn ml-btn-sm ml-btn-outline"
            onClick={() => reset()}
            aria-label="Reset training run"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
