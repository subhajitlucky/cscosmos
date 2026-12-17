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
      className="csc-glass-strong relative w-full overflow-hidden rounded-[26px] p-5 sm:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.22),transparent_64%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--csc-highlight)] to-transparent opacity-70"
      />

      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[var(--csc-accent-2)]">
          <span className="h-2 w-2 rounded-sm bg-[var(--csc-highlight)] shadow-[0_0_14px_var(--csc-highlight)]" aria-hidden="true" />
          Try it now
        </span>
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">
          Binary search · {state.comparisons}/3 checks
        </span>
      </div>

      <h2 className="display relative mt-3 text-[1.55rem] leading-[1.02] text-[var(--csc-ink)] sm:text-[1.85rem]">
        Can you find <span className="csc-gradient-text">23</span> in three checks?
      </h2>
      <p className="relative mt-2 text-sm leading-relaxed text-[var(--csc-muted)]">
        Binary search halves the search space at every step.
      </p>

      <div
        role="group"
        aria-label={`Sorted array: ${ARRAY.join(', ')}. Target: ${TARGET}`}
        className="relative mt-5 grid grid-cols-9 gap-1.5"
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
                  'csc-demo-cell flex h-10 w-full items-center justify-center rounded-xl border text-[13px] font-extrabold tabular-nums sm:h-11 sm:text-sm',
                  isFound &&
                    'csc-pop border-transparent bg-[linear-gradient(135deg,var(--csc-highlight),var(--csc-accent-2))] text-[#080d18] shadow-[0_0_24px_-6px_var(--csc-highlight)]',
                  isLastMid &&
                    'border-[color-mix(in_srgb,var(--csc-highlight)_70%,transparent)] bg-[var(--csc-highlight)] text-[#080d18] shadow-[0_0_22px_-6px_var(--csc-highlight)]',
                  !isFound &&
                    !isLastMid &&
                    inRange &&
                    'border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-surface-solid)_42%,transparent)] text-[var(--csc-ink)]',
                  !isFound &&
                    !isLastMid &&
                    !inRange &&
                    'border-transparent bg-[var(--csc-surface-2)] text-[var(--csc-muted)] opacity-40'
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
          'relative mt-4 flex min-h-[3.25rem] items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-[13px] font-medium leading-relaxed',
          state.found
            ? 'border-[color-mix(in_srgb,var(--csc-highlight)_40%,var(--csc-line))] bg-[color-mix(in_srgb,var(--csc-highlight)_10%,transparent)] text-[var(--csc-ink)]'
            : 'border-[var(--csc-line)] bg-[var(--csc-surface-2)] text-[var(--csc-ink)]'
        )}
      >
        {state.found ? (
          <Check className="h-4 w-4 shrink-0 text-[var(--csc-highlight)]" aria-hidden="true" />
        ) : (
          <Sparkles className="h-4 w-4 shrink-0 text-[var(--csc-accent-2)]" aria-hidden="true" />
        )}
        <span>{state.message}</span>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setState(INITIAL_STATE)}
          disabled={state.comparisons === 0}
          className="csc-btn csc-btn-ghost h-10 min-h-0 px-3.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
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
