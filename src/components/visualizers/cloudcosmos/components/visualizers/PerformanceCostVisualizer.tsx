'use client';

import { useMemo, useState } from 'react';
import { CircleDollarSign, Scale, ShieldCheck, Timer, Zap } from 'lucide-react';
import { Slider } from '../ui/slider';
import { cn } from '@/lib/utils';

interface Props {
  mode: 'cost-perf' | 'latency-consistency';
}

export function PerformanceCostVisualizer({ mode }: Props) {
  const [value, setValue] = useState(50);

  const copy = useMemo(() => {
    if (mode === 'cost-perf') {
      if (value < 35) {
        return 'Lean sizing: lower run-rate cost, but little headroom if traffic spikes. Check your SLO before cutting further.';
      }
      if (value > 70) {
        return 'Performance headroom: faster responses and burst tolerance, at a higher hourly cost.';
      }
      return 'Balanced: capacity matches expected demand while preserving margin for normal peaks.';
    }
    if (value < 35) {
      return 'Eventual consistency: fast local reads, but copies converge over time. Good for feeds and counters.';
    }
    if (value > 70) {
      return 'Strong consistency: reads reflect the latest write, which requires coordination and raises latency.';
    }
    return 'Balanced session: read-your-writes for critical actions, eventual reads elsewhere.';
  }, [mode, value]);

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="space-y-2">
        <div className="flex items-end justify-between gap-2">
          <label
            htmlFor="perf-cost-slider"
            className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
          >
            {mode === 'cost-perf' ? 'Budget vs Power' : 'Speed vs Consistency'}
          </label>
          <span className="font-mono text-xs font-bold text-primary">
            {value}%
          </span>
        </div>
        <Slider
          id="perf-cost-slider"
          aria-label={
            mode === 'cost-perf'
              ? 'Performance versus cost slider'
              : 'Consistency versus latency slider'
          }
          value={[value]}
          min={0}
          max={100}
          step={1}
          onValueChange={(val) => setValue(val[0])}
        />
        <div className="flex justify-between font-mono text-[9px] text-muted-foreground">
          <span>{mode === 'cost-perf' ? 'LEAN · CHEAPER' : 'FAST · EVENTUAL'}</span>
          <span>{mode === 'cost-perf' ? 'POWER · PRICIER' : 'SAFE · STRONG'}</span>
        </div>
      </div>

      {mode === 'cost-perf' ? (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-border bg-muted/25 p-4 text-center">
            <CircleDollarSign
              className="mx-auto h-8 w-8 cc-status-warn"
              aria-hidden="true"
            />
            <div className="mt-2 text-[10px] font-bold uppercase tracking-widest text-foreground">
              Cost efficiency
            </div>
            <div className="mt-1 font-mono text-lg font-extrabold text-foreground">
              {100 - value}%
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-200"
                style={{ width: `${100 - value}%` }}
              />
            </div>
          </div>
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 text-center">
            <Zap className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
            <div className="mt-2 text-[10px] font-bold uppercase tracking-widest text-foreground">
              Performance
            </div>
            <div className="mt-1 font-mono text-lg font-extrabold text-primary">
              {value}%
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-200"
                style={{ width: `${value}%` }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 text-center">
            <Timer className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
            <div className="mt-2 text-[10px] font-bold uppercase tracking-widest text-foreground">
              Low latency
            </div>
            <div className="mt-1 text-[11px] font-bold text-primary">
              {100 - value}%
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-200"
                style={{ width: `${100 - value}%` }}
              />
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-muted/25 p-4 text-center">
            <ShieldCheck
              className="mx-auto h-8 w-8 cc-status-ok"
              aria-hidden="true"
            />
            <div className="mt-2 text-[10px] font-bold uppercase tracking-widest text-foreground">
              Strong consistency
            </div>
            <div className="mt-1 text-[11px] font-bold cc-status-ok">
              {value}%
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-200"
                style={{ width: `${value}%` }}
              />
            </div>
          </div>
        </div>
      )}

      <p
        className={cn(
          'flex items-start gap-2 rounded-2xl border border-border bg-muted/25 p-3 text-[11px] leading-relaxed text-muted-foreground',
        )}
        aria-live="polite"
      >
        <Scale className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        {copy}
      </p>
    </div>
  );
}
