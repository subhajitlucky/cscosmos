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

function mapX(x: number): number {
  return 180 + x * 84;
}

function mapY(y: number): number {
  return 122 - y * 48;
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
        const x = (index / Math.max(1, history.length - 1)) * 100;
        const y = 30 - Math.min(1, value / maxLoss) * 26;
        return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [history]);

  const status = diverged
    ? 'Diverged — the learning rate is too high.'
    : epochs >= 80 || loss < 0.2
      ? 'Converged: the fitted line now sits close to the true relationship.'
      : playing
        ? 'Descending along the negative gradient.'
        : 'Press Train to run gradient descent.';

  return (
    <div className="ml-instrument">
      <div className="ml-instrument-head">
        <span>
          <strong>run / linreg-gd</strong> · MSE · full batch
        </span>
        <span className="ml-chip ml-chip-accent">online · local</span>
      </div>

      <div className="ml-instrument-body">
        <svg
          className="ml-plot"
          viewBox="0 0 360 244"
          role="img"
          aria-label={`Linear regression gradient descent plot. Epoch ${epochs}, loss ${loss.toFixed(3)}, weights w=${w.toFixed(2)} b=${b.toFixed(2)}.`}
        >
          <g stroke="rgba(180, 160, 210, 0.16)" strokeWidth="1">
            {[0, 1, 2, 3, 4].map((row) => (
              <line key={`h-${row}`} x1="0" y1={26 + row * 48} x2="360" y2={26 + row * 48} />
            ))}
            {[0, 1, 2, 3, 4, 5].map((col) => (
              <line key={`v-${col}`} x1={26 + col * 62} y1="0" x2={26 + col * 62} y2="244" />
            ))}
          </g>

          <line
            x1="0"
            y1={mapY(0)}
            x2="360"
            y2={mapY(0)}
            stroke="rgba(206, 188, 232, 0.28)"
            strokeWidth="1"
          />
          <line
            x1={mapX(0)}
            y1="0"
            x2={mapX(0)}
            y2="244"
            stroke="rgba(206, 188, 232, 0.28)"
            strokeWidth="1"
          />

          {/* true relationship */}
          <line
            x1={mapX(-2)}
            y1={mapY(0.9 * -2 + 0.2)}
            x2={mapX(2)}
            y2={mapY(0.9 * 2 + 0.2)}
            stroke="rgba(134, 232, 239, 0.5)"
            strokeWidth="1.4"
            strokeDasharray="4 5"
          />

          {/* fitted line */}
          <line
            x1={lineEnds.x1}
            y1={lineEnds.y1}
            x2={lineEnds.x2}
            y2={lineEnds.y2}
            stroke="#ff8f5a"
            strokeWidth="2.6"
            strokeLinecap="round"
          />

          {DATA.map((point, index) => (
            <g key={index}>
              <line
                x1={mapX(point.x)}
                y1={mapY(point.y)}
                x2={mapX(point.x)}
                y2={mapY(w * point.x + b)}
                stroke="rgba(255, 143, 90, 0.28)"
                strokeWidth="1"
              />
              <circle
                cx={mapX(point.x)}
                cy={mapY(point.y)}
                r="4"
                fill="#86e8ef"
                stroke="#0c0813"
                strokeWidth="1.2"
              />
            </g>
          ))}

          {/* mini loss curve */}
          <g transform="translate(250 10)">
            <rect
              x="0"
              y="0"
              width="100"
              height="38"
              rx="5"
              fill="rgba(12, 8, 19, 0.72)"
              stroke="rgba(206, 188, 232, 0.22)"
            />
            <text x="6" y="11" fill="#cbb9e3" fontSize="6.5" fontFamily="monospace">
              LOSS TRACE
            </text>
            {lossPath ? (
              <path
                d={lossPath}
                transform="translate(0 4)"
                fill="none"
                stroke="#ff8f5a"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <line
                x1="6"
                y1="22"
                x2="94"
                y2="22"
                stroke="rgba(206, 188, 232, 0.3)"
                strokeDasharray="2 3"
              />
            )}
          </g>
        </svg>

        <div className="ml-readouts">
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
        </div>
        <p
          className={cn(
            'ml-feedback',
            diverged ? 'is-bad' : epochs >= 80 || loss < 0.2 ? 'is-ok' : '',
          )}
          style={{ marginTop: '0.55rem', padding: '0.5rem 0.65rem' }}
          aria-live="polite"
        >
          {status}
        </p>
      </div>

      <div className="ml-instrument-foot">
        <div className="ml-row ml-wrap ml-gap-xs" role="group" aria-label="Learning rate">
          {LEARNING_RATES.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`ml-btn ml-btn-sm ${lr === option.value ? 'ml-btn-primary' : 'ml-btn-outline'}`}
              onClick={() => reset(option.value)}
              aria-pressed={lr === option.value}
              title={option.hint}
            >
              lr {option.label}
            </button>
          ))}
        </div>
        <div className="ml-row ml-gap-xs">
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
