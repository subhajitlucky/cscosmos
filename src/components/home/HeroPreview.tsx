import type { ReactNode } from 'react';
import { Cpu, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import styles from './HeroPreview.module.css';

interface HeroPreviewProps {
  totalTopics: number;
  liveTopics: number;
  indexedItems: number;
}

const CODE_LINES: { no: number; content: ReactNode; active?: boolean }[] = [
  {
    no: 1,
    content: (
      <>
        <span className="text-sky-700 dark:text-sky-300">const</span> memo ={' '}
        <span className="text-sky-700 dark:text-sky-300">new</span>{' '}
        <span className="text-violet-700 dark:text-violet-300">Map</span>();
      </>
    ),
  },
  {
    no: 2,
    content: (
      <>
        <span className="text-sky-700 dark:text-sky-300">function</span>{' '}
        <span className="text-violet-700 dark:text-violet-300">fib</span>(n) {'{'}
      </>
    ),
  },
  {
    no: 3,
    active: true,
    content: (
      <>
        {'  '}
        <span className="text-sky-700 dark:text-sky-300">if</span> (memo.
        <span className="text-violet-700 dark:text-violet-300">has</span>(n)){' '}
        <span className="text-sky-700 dark:text-sky-300">return</span> memo.
        <span className="text-violet-700 dark:text-violet-300">get</span>(n);
      </>
    ),
  },
  {
    no: 4,
    content: (
      <>
        {'  '}
        <span className="text-sky-700 dark:text-sky-300">if</span> (n &lt; 2){' '}
        <span className="text-sky-700 dark:text-sky-300">return</span> n;
      </>
    ),
  },
  {
    no: 5,
    content: (
      <>
        {'  '}
        <span className="text-sky-700 dark:text-sky-300">const</span> next ={' '}
        <span className="text-violet-700 dark:text-violet-300">fib</span>(n - 1) +{' '}
        <span className="text-violet-700 dark:text-violet-300">fib</span>(n - 2);
      </>
    ),
  },
  {
    no: 6,
    content: (
      <>
        {'  '}memo.
        <span className="text-violet-700 dark:text-violet-300">set</span>(n, next);
      </>
    ),
  },
  {
    no: 7,
    content: (
      <>
        {'  '}
        <span className="text-sky-700 dark:text-sky-300">return</span> next;
      </>
    ),
  },
  { no: 8, content: <>{'}'}</> },
];

type CacheCellState = 'hit' | 'miss';

const CACHE_CELLS: CacheCellState[] = [
  'miss', 'hit', 'hit', 'miss', 'hit', 'miss', 'hit', 'miss',
  'hit', 'hit', 'miss', 'miss', 'hit', 'hit', 'miss', 'hit',
  'miss', 'hit', 'miss', 'hit', 'miss', 'hit', 'hit', 'miss',
  'hit', 'miss', 'hit', 'hit', 'miss', 'miss', 'hit', 'hit',
];

const EXECUTION_BARS = [42, 68, 54, 88, 100, 74, 61, 46, 80];

export function HeroPreview({
  totalTopics,
  liveTopics,
  indexedItems,
}: HeroPreviewProps) {
  const formattedTopics = totalTopics.toLocaleString('en-US');
  const formattedLive = liveTopics.toLocaleString('en-US');
  const formattedIndexed = indexedItems.toLocaleString('en-US');

  return (
    <div className="relative isolate mx-auto w-full max-w-[540px] pb-16 pt-16 sm:px-2 lg:max-w-none">
      {/* Decorative grid + soft glow behind the card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 inset-y-10 -z-10"
      >
        <div className={cn('absolute inset-0', styles.gridBackdrop)} />
        <div className="absolute right-0 top-8 h-44 w-44 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-4 left-0 h-36 w-36 rounded-full bg-emerald-500/10 blur-3xl" />
      </div>

      {/* Floating mini engine card */}
      <div
        className={cn(
          'absolute right-1 top-0 z-10 w-[9.5rem] rounded-xl border border-border/80 bg-card/95 p-2.5 shadow-xl shadow-black/10 backdrop-blur-md dark:shadow-black/50 sm:right-0 sm:w-[11rem] sm:p-3',
          styles.floatSlow,
        )}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-secondary/60 text-foreground">
            <Cpu className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
              Live engines
            </p>
            <p className="text-sm font-bold leading-tight text-foreground">
              {formattedLive}
            </p>
          </div>
        </div>
        <p className="mt-2 flex items-center gap-1.5 truncate font-mono text-[9px] text-muted-foreground">
          <span
            className={cn(
              'h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 dark:bg-emerald-400',
              styles.liveDot,
            )}
          />
          JS Runtime · Event Loop
        </p>
      </div>

      {/* Main product preview card */}
      <div
        aria-hidden="true"
        className="relative select-none overflow-hidden rounded-2xl border border-border/80 bg-card/95 shadow-2xl shadow-black/10 backdrop-blur-sm dark:shadow-black/60"
      >
        <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-foreground/25 to-transparent" />

        {/* Window chrome + tabs */}
        <div className="flex items-center gap-3 border-b border-border/70 bg-secondary/30 px-4 py-2.5">
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/35" />
            <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/35" />
            <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/35" />
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border/70 bg-background/80 px-2 py-1 font-mono text-[10px] font-medium text-foreground shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              fib.js
            </span>
            <span className="hidden shrink-0 rounded-md px-2 py-1 font-mono text-[10px] text-muted-foreground sm:inline-flex">
              cache.grid
            </span>
            <span className="hidden shrink-0 rounded-md px-2 py-1 font-mono text-[10px] text-muted-foreground md:inline-flex">
              trace.log
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-emerald-800 dark:text-emerald-300">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400',
                styles.liveDot,
              )}
            />
            Live
          </span>
        </div>

        {/* Mini code editor */}
        <div className="overflow-hidden bg-background/50 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="mb-2.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            <span>js-runtime / fib.js</span>
            <span className="hidden sm:inline">memoized recursion</span>
          </div>
          <div className="overflow-hidden font-mono text-[10px] leading-5 sm:text-[10.5px]">
            {CODE_LINES.map((line) => (
              <div
                key={line.no}
                className={cn(
                  '-mx-2 flex items-start gap-3 rounded-md px-2',
                  line.active && styles.activeLine,
                )}
              >
                <span className="w-3 shrink-0 select-none text-right text-muted-foreground">
                  {line.no}
                </span>
                <code
                  className={cn(
                    'min-w-0 whitespace-pre text-foreground/90',
                    line.active ? 'text-foreground' : '',
                  )}
                >
                  {line.content}
                </code>
              </div>
            ))}
          </div>
        </div>

        {/* Live-looking visualization */}
        <div className="grid border-t border-border/70 sm:grid-cols-[1.08fr_0.92fr]">
          <div className="space-y-3 border-b border-border/70 p-4 sm:border-b-0 sm:border-r sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                L1 Cache Grid
              </span>
              <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                hit / miss
              </span>
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {CACHE_CELLS.map((state, index) => (
                <span
                  key={index}
                  className={cn(
                    'aspect-square rounded-[4px] border',
                    state === 'hit'
                      ? cn(
                          'border-emerald-500/40 bg-emerald-500/80',
                          styles.cellHit,
                        )
                      : 'border-border bg-secondary',
                  )}
                  style={{ animationDelay: `${(index % 8) * 140}ms` }}
                />
              ))}
            </div>
            <div className="flex items-center gap-3 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[2px] border border-emerald-500/50 bg-emerald-500/80" />
                Hit
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[2px] border border-border bg-secondary" />
                Miss
              </span>
              <span className="ml-auto hidden sm:inline">fib(n) memo</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Execution Trace
              </span>
              <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                live
              </span>
            </div>
            <div className="flex h-24 items-end gap-1.5 sm:h-[6.75rem]">
              {EXECUTION_BARS.map((height, index) => (
                <span
                  key={index}
                  className="flex h-full flex-1 items-end"
                >
                  <span
                    className={cn(
                      'block w-full rounded-t-[3px]',
                      index === 4
                        ? 'bg-emerald-500'
                        : 'bg-primary/70 dark:bg-primary/60',
                      styles.bar,
                    )}
                    style={{
                      height: `${height}%`,
                      animationDelay: `${index * 160}ms`,
                    }}
                  />
                </span>
              ))}
            </div>
            <div className="mt-auto flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              <span>call stack</span>
              <span>microtask</span>
              <span>render</span>
            </div>
          </div>
        </div>

        {/* Card footer */}
        <div className="flex items-center justify-between gap-3 border-t border-border/70 bg-secondary/20 px-4 py-2.5 font-mono text-[10px] text-muted-foreground">
          <span className="truncate">Interactive deep-dive · no setup</span>
          <span className="shrink-0 font-semibold text-foreground">
            {formattedTopics} topics
          </span>
        </div>
      </div>

      {/* Floating mini search-index card */}
      <div
        className={cn(
          'absolute bottom-0 left-1 z-10 w-[10.75rem] rounded-xl border border-border/80 bg-card/95 p-2.5 shadow-xl shadow-black/10 backdrop-blur-md dark:shadow-black/50 sm:left-0 sm:w-[12.5rem] sm:p-3',
          styles.floatDelayed,
        )}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-secondary/60 text-foreground">
            <Search className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
              Search index
            </p>
            <p className="text-sm font-bold leading-tight text-foreground">
              {formattedIndexed}{' '}
              <span className="text-[10px] font-medium text-muted-foreground">
                items
              </span>
            </p>
          </div>
        </div>
        <p className="mt-2 truncate font-mono text-[9px] text-muted-foreground">
          topics · lessons · problems · interview
        </p>
      </div>
    </div>
  );
}
