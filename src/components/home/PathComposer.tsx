'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, RotateCcw, Sparkles } from 'lucide-react';
import { PATH_GOALS, matchPathGoal, type LearningPathGoal } from '@/lib/learning-path';

const BUILD_DELAY_MS = 520;

export function PathComposer() {
  const [goal, setGoal] = useState<LearningPathGoal>(PATH_GOALS[0]);
  const [input, setInput] = useState('');
  const [building, setBuilding] = useState(false);
  const [runId, setRunId] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const assemble = (nextGoal: LearningPathGoal) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setGoal(nextGoal);
    setBuilding(true);
    setRunId((value) => value + 1);
    timerRef.current = window.setTimeout(() => {
      setBuilding(false);
      timerRef.current = null;
    }, BUILD_DELAY_MS);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextGoal = matchPathGoal(input);
    setInput('');
    assemble(nextGoal);
  };

  const tryAnother = () => {
    const currentIndex = PATH_GOALS.findIndex((item) => item.id === goal.id);
    const nextGoal = PATH_GOALS[(currentIndex + 1 + PATH_GOALS.length) % PATH_GOALS.length];
    assemble(nextGoal);
  };

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-10 rounded-[48px] bg-[radial-gradient(circle_at_30%_20%,rgba(139,92,246,0.35),transparent_58%),radial-gradient(circle_at_75%_70%,rgba(34,211,238,0.28),transparent_58%)] blur-2xl"
      />

      <section
        aria-label="AI learning path composer"
        className="csc-glass-strong relative overflow-hidden rounded-[28px] p-5 sm:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--csc-accent-2)] to-transparent opacity-80"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--csc-accent-2)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Cosmos AI · Path composer
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--csc-line)] bg-[var(--csc-surface-2)] px-2.5 py-1 text-[10px] font-bold text-[var(--csc-muted)]">
            <span className="csc-pulse-dot h-1.5 w-1.5 rounded-full bg-[var(--csc-highlight)]" aria-hidden="true" />
            Live catalog
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5">
          <label htmlFor="path-prompt" className="sr-only">
            What do you want to learn?
          </label>
          <div className="flex items-center gap-2 rounded-2xl border border-[var(--csc-line-strong)] bg-[color-mix(in_srgb,var(--csc-bg)_55%,transparent)] p-1.5 pl-3.5 transition-colors focus-within:border-[color-mix(in_srgb,var(--csc-accent-2)_60%,var(--csc-line))]">
            <input
              id="path-prompt"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="What do you want to learn?"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[var(--csc-ink)] placeholder:text-[var(--csc-muted)] focus:outline-none"
            />
            <button type="submit" className="csc-btn csc-btn-primary h-10 min-h-0 shrink-0 px-3.5 text-xs sm:px-4">
              <span className="sm:hidden">Build</span>
              <span className="hidden sm:inline">Build path</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {PATH_GOALS.map((item) => {
            const active = item.id === goal.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => assemble(item)}
                aria-pressed={active}
                className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition-all duration-200 ${
                  active
                    ? 'border-transparent bg-[var(--csc-accent-soft)] text-[var(--csc-ink)] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--csc-accent)_50%,transparent)]'
                    : 'border-[var(--csc-line)] text-[var(--csc-muted)] hover:border-[var(--csc-line-strong)] hover:text-[var(--csc-ink)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="mt-5 rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-[var(--csc-ink)]">{goal.prompt}</p>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">
              {goal.totalMinutes} min · 3 steps
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--csc-muted)]">{goal.summary}</p>

          <div className="mt-4 space-y-2">
            {building
              ? [0, 1, 2].map((row) => (
                  <div
                    key={row}
                    className="csc-shimmer flex items-center gap-3 rounded-2xl border border-[var(--csc-line)] px-3 py-3.5"
                  >
                    <span className="h-7 w-7 shrink-0 rounded-full bg-[var(--csc-surface-2)]" />
                    <span className="flex-1 space-y-2">
                      <span className="block h-3 w-2/5 rounded-full bg-[var(--csc-surface-2)]" />
                      <span className="block h-2.5 w-3/5 rounded-full bg-[var(--csc-surface-2)]" />
                    </span>
                  </div>
                ))
              : goal.steps.map((step, index) => (
                  <Link
                    key={`${goal.id}-${runId}-${step.href}`}
                    href={step.href}
                    className="csc-rise group flex items-center gap-3 rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface-solid)_36%,transparent)] px-3 py-3 transition-all duration-200 hover:border-[color-mix(in_srgb,var(--csc-accent-2)_45%,var(--csc-line))] hover:bg-[var(--csc-glass-hover)]"
                    style={{ animationDelay: `${index * 70}ms` }}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,var(--csc-accent),var(--csc-accent-2))] text-[11px] font-extrabold text-white shadow-[0_0_18px_-4px_var(--csc-accent-2)]">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--csc-accent-2)]">
                        {step.kicker} · {step.meta}
                      </span>
                      <span className="mt-0.5 block truncate text-sm font-extrabold text-[var(--csc-ink)]">
                        {step.title}
                      </span>
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 text-[var(--csc-muted)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--csc-highlight)]"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/tutor"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--csc-ink)] transition-colors hover:text-[var(--csc-accent-2)]"
          >
            Continue with AI Tutor
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={tryAnother}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-bold text-[var(--csc-muted)] transition-colors hover:bg-[var(--csc-surface-2)] hover:text-[var(--csc-ink)] focus-ring"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Try another path
          </button>
        </div>
      </section>
    </div>
  );
}
