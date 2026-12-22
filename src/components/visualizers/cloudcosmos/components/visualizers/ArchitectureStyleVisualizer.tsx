'use client';

import { useState } from 'react';
import { Boxes, Container, GitBranch, ShieldAlert, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

type Style = 'monolith' | 'microservices';
type Action = 'deploy' | 'scale' | 'fail';

const FEATURES = ['Catalog', 'Checkout', 'Search', 'Billing'];

const MESSAGES: Record<Style, Record<Action, string>> = {
  monolith: {
    deploy: 'Redeploying Checkout restarts the whole process — Catalog, Search and Billing share the same release window and blast radius.',
    scale: 'Scaling Search scales the entire monolith, so every feature pays for the extra copies.',
    fail: 'A crash in Checkout takes the whole application process down with it.',
  },
  microservices: {
    deploy: 'Only Checkout redeploys. Catalog, Search and Billing keep serving uninterrupted.',
    scale: 'Only Search scales out to absorb the spike. The other services stay at baseline cost.',
    fail: 'Checkout fails in isolation. The other services keep serving, and callers can degrade gracefully.',
  },
};

export function ArchitectureStyleVisualizer() {
  const [style, setStyle] = useState<Style>('monolith');
  const [action, setAction] = useState<Action | null>(null);

  const target = action === 'scale' ? 'Search' : 'Checkout';
  const message = action
    ? MESSAGES[style][action]
    : 'Pick an action to see its blast radius in each architecture style.';

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex rounded-xl bg-muted p-1" role="group" aria-label="Architecture style">
          {(['monolith', 'microservices'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={style === option}
              onClick={() => {
                setStyle(option);
                setAction(null);
              }}
              className={cn(
                'rounded-lg px-3 py-1.5 text-[10px] font-bold capitalize transition-colors',
                style === option
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {option}
            </button>
          ))}
        </div>
        <GitBranch className="h-4 w-4 text-primary" aria-hidden="true" />
      </div>

      {style === 'monolith' ? (
        <div
          className={cn(
            'rounded-2xl border-2 p-4 transition-colors',
            action === 'fail'
              ? 'cc-border-danger cc-bg-danger'
              : action
                ? 'border-primary/50 bg-primary/5'
                : 'border-border bg-muted/20',
          )}
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-foreground">
              <Container className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              One deployable · one process
            </span>
            <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[9px] text-muted-foreground">
              v42
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {FEATURES.map((feature) => {
              const active = action !== null;
              const failing = action === 'fail' && feature === 'Checkout';
              return (
                <div
                  key={feature}
                  className={cn(
                    'rounded-xl border px-2.5 py-2 text-center text-[10px] font-bold transition-all',
                    failing
                      ? 'cc-border-danger cc-bg-danger cc-status-danger'
                      : active
                        ? 'border-primary/40 bg-primary/10 text-primary'
                        : 'border-border bg-background/60 text-muted-foreground',
                  )}
                >
                  {feature}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {FEATURES.map((feature) => {
            const isTarget = feature === target && action !== null;
            const failing = action === 'fail' && feature === 'Checkout';
            const affected = action === 'deploy' && feature === 'Checkout';
            return (
              <div
                key={feature}
                className={cn(
                  'rounded-2xl border-2 p-3 transition-colors',
                  failing
                    ? 'cc-border-danger cc-bg-danger'
                    : isTarget
                      ? 'border-primary/60 bg-primary/10'
                      : 'border-border bg-muted/20',
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'text-[10px] font-bold',
                      failing ? 'cc-status-danger' : 'text-foreground',
                    )}
                  >
                    {feature}
                  </span>
                  {affected ? (
                    <span className="font-mono text-[8px] font-bold text-primary">
                      new deploy
                    </span>
                  ) : (
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        failing ? 'cc-dot-danger' : 'bg-primary',
                      )}
                    />
                  )}
                </div>
                <div className="mt-2 text-[9px] text-muted-foreground">
                  {failing
                    ? 'unhealthy · isolated'
                    : isTarget
                      ? action === 'scale'
                        ? 'scaled ×3'
                        : 'updated only'
                      : 'unchanged · serving'}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        {(
          [
            { id: 'deploy', label: 'Deploy fix', icon: GitBranch },
            { id: 'scale', label: 'Scale Search', icon: TrendingUp },
            { id: 'fail', label: 'Checkout crash', icon: ShieldAlert },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={action === item.id}
              onClick={() => setAction(item.id)}
              className={cn(
                'flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[9px] font-bold transition-colors',
                action === item.id
                  ? 'border-primary/50 bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      <p
        className="flex items-start gap-2 rounded-2xl border border-border bg-muted/25 p-3 text-[11px] leading-relaxed text-muted-foreground"
        aria-live="polite"
      >
        <Boxes className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        {message}
      </p>
    </div>
  );
}
