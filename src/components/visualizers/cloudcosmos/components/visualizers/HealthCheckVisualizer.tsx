'use client';

import { useState } from 'react';
import { Activity, HeartPulse, Server, ShieldCheck, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProbeTarget {
  id: string;
  name: string;
  healthy: boolean;
}

export function HealthCheckVisualizer() {
  const [targets, setTargets] = useState<ProbeTarget[]>([
    { id: 'i-1', name: 'web-1a', healthy: true },
    { id: 'i-2', name: 'web-1b', healthy: true },
    { id: 'i-3', name: 'web-1c', healthy: true },
  ]);
  const [lastProbe, setLastProbe] = useState(
    'All targets passing /healthz. Traffic is balanced across 3 nodes.',
  );

  const healthyTargets = targets.filter((target) => target.healthy);

  const toggleTarget = (id: string) => {
    const next = targets.map((target) =>
      target.id === id
        ? { ...target, healthy: !target.healthy }
        : target,
    );
    setTargets(next);
    const target = next.find((item) => item.id === id);
    if (target) {
      setLastProbe(
        target.healthy
          ? `${target.name} passed 2 consecutive checks and rejoined the load balancer rotation.`
          : `${target.name} failed 3 checks in a row and was removed from rotation. Other targets keep serving.`,
      );
    }
  };

  const share =
    healthyTargets.length > 0
      ? Math.round(100 / healthyTargets.length)
      : 0;

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
          <div>
            <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
              Edge Balancer
            </div>
            <div className="font-mono text-[11px] font-bold text-foreground">
              /healthz · every 10s
            </div>
          </div>
        </div>
        <span
          className={cn(
            'rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider',
            healthyTargets.length > 0
              ? 'cc-border-ok cc-status-ok cc-bg-ok'
              : 'cc-border-danger cc-status-danger cc-bg-danger',
          )}
        >
          {healthyTargets.length} / {targets.length} in rotation
        </span>
      </div>

      <div className="space-y-2" role="list" aria-label="Load balancer target health">
        {targets.map((target) => {
          const sharePct = target.healthy ? share : 0;
          return (
            <div
              key={target.id}
              role="listitem"
              className={cn(
                'rounded-2xl border p-3 transition-colors',
                target.healthy
                  ? 'border-border bg-muted/20'
                  : 'cc-border-danger cc-bg-danger',
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  {target.healthy ? (
                    <ShieldCheck className="h-4 w-4 cc-status-ok" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 cc-status-danger" aria-hidden="true" />
                  )}
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-foreground">
                      <Server className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                      {target.name}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {target.healthy
                        ? 'healthy · receiving traffic'
                        : 'unhealthy · removed from rotation'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleTarget(target.id)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1.5 text-[10px] font-bold transition-colors',
                    target.healthy
                      ? 'cc-border-danger cc-status-danger hover:bg-destructive/10'
                      : 'cc-border-ok cc-status-ok hover:bg-primary/10',
                  )}
                >
                  {target.healthy ? 'Fail health check' : 'Restore node'}
                </button>
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${sharePct}%` }}
                  />
                </div>
                <span className="w-14 text-right font-mono text-[10px] font-bold text-muted-foreground">
                  {target.healthy ? `${sharePct}% load` : 'drained'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <p
        className="flex items-start gap-2 rounded-2xl border border-border bg-muted/25 p-3 text-[11px] leading-relaxed text-muted-foreground"
        aria-live="polite"
      >
        <HeartPulse className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        {lastProbe}
      </p>
    </div>
  );
}
