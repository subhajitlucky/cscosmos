'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, RotateCcw, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

const ARRAY = [3, 8, 12, 16, 21, 23, 31, 40, 56] as const;
const TARGET = 23;

interface DemoState {
  low: number;
  high: number;
  comparisons: number;
  lastMid: number | null;
  found: boolean;
  message: string;
}

const INITIAL_STATE: DemoState = {
  low: 0,
  high: ARRAY.length - 1,
  comparisons: 0,
  lastMid: null,
  found: false,
  message: `Target is ${TARGET}. Press "Next step" to check the middle value.`,
};

function advance(previous: DemoState): DemoState {
  if (previous.found || previous.low > previous.high) return previous;

  const mid = Math.floor((previous.low + previous.high) / 2);
  const value = ARRAY[mid];
  const comparisons = previous.comparisons + 1;

  if (value === TARGET) {
    return {
      ...previous,
      comparisons,
      lastMid: mid,
      found: true,
      message: `${value} equals ${TARGET} — found it in ${comparisons} comparisons.`,
    };
  }

  if (value < TARGET) {
    return {
      low: mid + 1,
      high: previous.high,
      comparisons,
      lastMid: mid,
      found: false,
      message: `${value} is smaller than ${TARGET}. Discard the left half and search right.`,
    };
  }

  return {
    low: previous.low,
    high: mid - 1,
    comparisons,
    lastMid: mid,
    found: false,
    message: `${value} is larger than ${TARGET}. Discard the right half and search left.`,
  };
}

export function MiniLessonDemo() {
  const [state, setState] = useState<DemoState>(INITIAL_STATE);

  return (
    <section
      aria-label="Interactive binary search demo"
      className="csc-surface relative w-full p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-[var(--csc-accent)]">
          <span className="h-2 w-2 rounded-full bg-[var(--csc-accent)]" aria-hidden="true" />
          Interactive preview
        </span>
        <span className="font-mono text-[11px] text-[var(--csc-muted)]">
          Binary search · {state.comparisons}/3 comparisons
        </span>
      </div>

      <h2 className="mt-3 text-[1.35rem] font-extrabold leading-snug tracking-[-0.025em] text-[var(--csc-ink)] sm:text-[1.5rem]">
        Can you find <span className="text-primary">23</span> in three checks?
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-[var(--csc-muted)]">
        Binary search halves the search space at every step.
      </p>

      <div
        role="group"
        aria-label={`Sorted array: ${ARRAY.join(', ')}. Target: ${TARGET}`}
        className="mt-5 grid grid-cols-9 gap-1.5"
      >
        {ARRAY.map((value, index) => {
          const isFound = state.found && value === TARGET;
          const isLastMid = state.lastMid === index && !isFound;
          const inRange = index >= state.low && index <= state.high;
          return (
            <div key={value} className="flex flex-col items-center gap-1">
              <span
                aria-label={`Index ${index}, value ${value}`}
                className={cn(
                  'csc-demo-cell flex h-10 w-full items-center justify-center rounded-xl border text-[13px] font-bold tabular-nums sm:h-11 sm:text-sm',
                  isFound &&
                    'csc-pop border-transparent bg-[var(--csc-accent)] text-[var(--csc-accent-ink)] shadow-[0_8px_18px_-8px_var(--csc-accent)]',
                  isLastMid &&
                    'border-[var(--csc-accent)] bg-[var(--csc-accent-soft)] text-[var(--csc-accent)]',
                  !isFound &&
                    !isLastMid &&
                    inRange &&
                    'border-[var(--csc-line)] bg-[var(--csc-surface)] text-[var(--csc-ink)]',
                  !isFound &&
                    !isLastMid &&
                    !inRange &&
                    'border-transparent bg-[var(--csc-surface-2)] text-[var(--csc-muted)] opacity-45'
                )}
              >
                {value}
              </span>
              <span className="font-mono text-[9px] text-[var(--csc-muted)]" aria-hidden="true">
                {index}
              </span>
            </div>
          );
        })}
      </div>

      <div
        role="status"
        aria-live="polite"
        className={cn(
          'mt-4 flex min-h-[3.25rem] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-[13px] leading-relaxed',
          state.found
            ? 'border-[color-mix(in_srgb,var(--csc-accent)_30%,transparent)] bg-[var(--csc-accent-soft)] text-[var(--csc-ink)]'
            : 'border-[var(--csc-line)] bg-[var(--csc-surface-2)] text-[var(--csc-muted)]'
        )}
      >
        {state.found ? (
          <Check className="h-4 w-4 shrink-0 text-[var(--csc-accent)]" aria-hidden="true" />
        ) : (
          <Sparkles className="h-4 w-4 shrink-0 text-[var(--csc-accent)]" aria-hidden="true" />
        )}
        <span>{state.message}</span>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setState(INITIAL_STATE)}
          disabled={state.comparisons === 0}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-[var(--csc-muted)] transition-colors hover:bg-[var(--csc-surface-2)] hover:text-[var(--csc-ink)] disabled:cursor-not-allowed disabled:opacity-40 focus-ring"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>

        {state.found ? (
          <Link href="/arena" className="csc-btn csc-btn-primary h-10 min-h-0 px-4 text-xs">
            Practice a real set
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setState((previous) => advance(previous))}
            className="csc-btn csc-btn-primary h-10 min-h-0 px-4 text-xs"
          >
            Next step
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
