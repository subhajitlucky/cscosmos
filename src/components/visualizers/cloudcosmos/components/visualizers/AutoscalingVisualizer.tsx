'use client';

import { useMemo, useState } from 'react';
import { Cpu, Server, Gauge } from 'lucide-react';
import { Slider } from '../ui/slider';
import { cn } from '@/lib/utils';

const MIN_CAPACITY = 2;
const MAX_CAPACITY = 8;
const CAPACITY_PER_INSTANCE = 20;

export function AutoscalingVisualizer() {
  const [traffic, setTraffic] = useState(45);
  const [targetCpu, setTargetCpu] = useState(60);

  const { desired, predictedCpu, slots } = useMemo(() => {
    const perInstance = CAPACITY_PER_INSTANCE * (targetCpu / 100);
    const desiredCount = Math.min(
      MAX_CAPACITY,
      Math.max(MIN_CAPACITY, Math.ceil(traffic / perInstance)),
    );
    return {
      desired: desiredCount,
      predictedCpu: Math.min(
        100,
        Math.round((traffic / desiredCount / CAPACITY_PER_INSTANCE) * 100),
      ),
      slots: Array.from({ length: MAX_CAPACITY }, (_, index) => index),
    };
  }, [traffic, targetCpu]);

  const atMax = desired === MAX_CAPACITY && predictedCpu > targetCpu;

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="asg-traffic"
              className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
            >
              Incoming traffic
            </label>
            <span className="font-mono text-xs font-bold text-primary">
              {traffic} req/s
            </span>
          </div>
          <Slider
            id="asg-traffic"
            aria-label="Incoming traffic in requests per second"
            value={[traffic]}
            min={5}
            max={120}
            step={5}
            onValueChange={(val) => setTraffic(val[0])}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="asg-target"
              className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
            >
              Target CPU
            </label>
            <span className="font-mono text-xs font-bold text-primary">
              {targetCpu}%
            </span>
          </div>
          <Slider
            id="asg-target"
            aria-label="Target average CPU percentage"
            value={[targetCpu]}
            min={40}
            max={80}
            step={5}
            onValueChange={(val) => setTargetCpu(val[0])}
          />
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          <span>Auto Scaling Group</span>
          <span>
            min {MIN_CAPACITY} · max {MAX_CAPACITY}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2" aria-live="polite">
          {slots.map((slot) => {
            const active = slot < desired;
            return (
              <div
                key={slot}
                className={cn(
                  'flex h-14 flex-col items-center justify-center rounded-xl border transition-colors',
                  active
                    ? 'glass border-primary/40 text-primary'
                    : 'border-dashed border-border text-muted-foreground',
                )}
              >
                <Server className="h-4 w-4" aria-hidden="true" />
                <span className="mt-1 font-mono text-[9px] font-bold">
                  {active ? `i-${slot + 1}` : 'standby'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3">
          <div className="flex items-center justify-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
            <Gauge className="h-3 w-3" aria-hidden="true" /> Desired
          </div>
          <div
            data-testid="asg-desired"
            className="mt-1 font-mono text-2xl font-extrabold text-primary"
          >
            {desired}
          </div>
          <div className="text-[10px] text-muted-foreground">instances</div>
        </div>
        <div className="rounded-2xl border border-border bg-muted/30 p-3">
          <div className="flex items-center justify-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
            <Cpu className="h-3 w-3" aria-hidden="true" /> Est. CPU
          </div>
          <div
            className={cn(
              'mt-1 font-mono text-2xl font-extrabold',
              predictedCpu > targetCpu
                ? 'cc-status-warn'
                : 'cc-status-ok',
            )}
          >
            {predictedCpu}%
          </div>
          <div className="text-[10px] text-muted-foreground">
            target {targetCpu}%
          </div>
        </div>
      </div>

      <p className="rounded-2xl border border-border bg-muted/25 p-3 text-[11px] leading-relaxed text-muted-foreground">
        {atMax
          ? 'The group is at max capacity and still above target. Raise the maximum, optimize the app, or lower demand.'
          : traffic / desired < 16
            ? 'Demand is within the target band. The group holds steady — and would scale in only after a sustained quiet period.'
            : 'Target tracking adds instances when average CPU stays above target, then removes them after a sustained drop.'}
      </p>
    </div>
  );
}
