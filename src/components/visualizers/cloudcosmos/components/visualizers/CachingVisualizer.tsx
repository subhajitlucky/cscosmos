'use client';

import { useState } from 'react';
import { Database, Globe, Layers, Monitor, Search, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

type PathId = 'cdn' | 'cache' | 'miss';

const LAYERS = [
  { id: 'browser', label: 'Browser', hint: 'local cache', icon: Monitor },
  { id: 'cdn', label: 'CloudFront CDN', hint: 'edge cache', icon: Globe },
  { id: 'cache', label: 'ElastiCache Redis', hint: 'shared RAM cache', icon: Zap },
  { id: 'db', label: 'RDS Database', hint: 'origin · slower', icon: Database },
] as const;

const PATHS: Record<
  PathId,
  {
    label: string;
    result: string;
    latency: string;
    active: string[];
    note: string;
  }
> = {
  cdn: {
    label: 'Static asset',
    result: 'Served at the edge',
    latency: '4 ms',
    active: ['browser', 'cdn'],
    note: 'A CDN hit never reaches your origin. Cache-Control headers decide how long the edge keeps it.',
  },
  cache: {
    label: 'Product page',
    result: 'Redis cache hit',
    latency: '12 ms',
    active: ['browser', 'cdn', 'cache'],
    note: 'The shared cache absorbs repeated reads before they ever reach the database.',
  },
  miss: {
    label: 'Price update',
    result: 'Cache miss → DB',
    latency: '185 ms',
    active: ['browser', 'cdn', 'cache', 'db'],
    note: 'On a miss the app reads the database, returns the result, and stores a fresh copy with a TTL.',
  },
};

export function CachingVisualizer() {
  const [pathId, setPathId] = useState<PathId | null>(null);
  const activePath = pathId ? PATHS[pathId] : null;

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap justify-center gap-2">
        {(Object.keys(PATHS) as PathId[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={pathId === id}
            onClick={() => setPathId(id)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[10px] font-bold transition-colors',
              pathId === id
                ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                : 'border-border bg-muted/20 text-muted-foreground hover:border-primary/40 hover:text-foreground',
            )}
          >
            <Search className="h-3 w-3" aria-hidden="true" />
            {PATHS[id].label}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        {LAYERS.map((layer, index) => {
          const Icon = layer.icon;
          const active = activePath?.active.includes(layer.id) ?? false;
          const dimmed = activePath !== null && !active;
          const isOrigin = layer.id === 'db' && active;
          return (
            <div key={layer.id}>
              <div
                className={cn(
                  'flex items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2.5 transition-all',
                  active
                    ? isOrigin
                      ? 'cc-border-warn cc-bg-warn'
                      : 'border-primary/50 bg-primary/5'
                    : 'border-border bg-muted/15',
                  dimmed && 'opacity-50',
                )}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-xl border',
                      active
                        ? isOrigin
                          ? 'cc-border-warn cc-status-warn'
                          : 'border-primary/40 text-primary'
                        : 'border-border text-muted-foreground',
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-foreground">
                      {layer.label}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {layer.hint}
                    </div>
                  </div>
                </div>
                {active && (
                  <span
                    className={cn(
                      'rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold uppercase',
                      isOrigin
                        ? 'cc-border-warn cc-status-warn'
                        : 'border-primary/30 bg-primary/10 text-primary',
                    )}
                  >
                    {isOrigin ? 'origin' : 'hit'}
                  </span>
                )}
              </div>
              {index < LAYERS.length - 1 && (
                <div className="flex h-4 items-center justify-center" aria-hidden="true">
                  <Layers className="h-3 w-3 text-muted-foreground" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {activePath && (
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-border bg-muted/25 p-3 text-center">
            <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
              Result
            </div>
            <div className="mt-1 text-[11px] font-bold text-foreground">
              {activePath.result}
            </div>
          </div>
          <div className="rounded-2xl border border-primary/25 bg-primary/5 p-3 text-center">
            <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
              Est. latency
            </div>
            <div className="mt-1 font-mono text-sm font-extrabold text-primary">
              {activePath.latency}
            </div>
          </div>
        </div>
      )}

      <p
        className="rounded-2xl border border-border bg-muted/25 p-3 text-[11px] leading-relaxed text-muted-foreground"
        aria-live="polite"
      >
        {activePath
          ? activePath.note
          : 'Choose a request type to see which cache layers serve it and where the origin is protected.'}
      </p>
    </div>
  );
}
