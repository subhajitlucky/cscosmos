'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Compass, RotateCcw, Sparkles } from 'lucide-react';
import {
  PATH_PRESETS,
  composeAdaptivePath,
  type AdaptivePath,
  type CatalogItem,
} from '@/lib/catalog';

const BUILD_DELAY_MS = 520;

export function PathComposer({ catalog }: { catalog: CatalogItem[] }) {
  const [goal, setGoal] = useState<AdaptivePath>(() => {
    const preset = PATH_PRESETS[0];
    return composeAdaptivePath(catalog, {
      query: preset.query,
      seedSlug: preset.seedSlug,
      intent: preset.intent,
      promptOverride: preset.prompt,
    });
  });
  const [activePreset, setActivePreset] = useState<string | null>(PATH_PRESETS[0].id);
  const [input, setInput] = useState('');
  const [building, setBuilding] = useState(false);
  const [runId, setRunId] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const assemble = (nextGoal: AdaptivePath, presetId: string | null) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setGoal(nextGoal);
    setActivePreset(presetId);
    setBuilding(true);
    setRunId((value) => value + 1);
    timerRef.current = window.setTimeout(() => {
      setBuilding(false);
      timerRef.current = null;
    }, BUILD_DELAY_MS);
  };

  const buildFromQuery = (query: string) => {
    assemble(composeAdaptivePath(catalog, { query }), null);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = input;
    setInput('');
    buildFromQuery(query);
  };

  const selectPreset = (presetId: string) => {
    const preset = PATH_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    assemble(
      composeAdaptivePath(catalog, {
        query: preset.query,
        seedSlug: preset.seedSlug,
        intent: preset.intent,
        promptOverride: preset.prompt,
      }),
      preset.id,
    );
  };

  const tryAnother = () => {
    const currentIndex = PATH_PRESETS.findIndex((item) => item.id === activePreset);
    const nextPreset = PATH_PRESETS[(currentIndex + 1 + PATH_PRESETS.length) % PATH_PRESETS.length];
    selectPreset(nextPreset.id);
  };

  return (
    <div className="relative">
      <section
        aria-label="AI learning path composer"
        className="csc-glass-strong relative overflow-hidden rounded-[28px] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--csc-accent-2)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Cosmos AI · Path composer
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--csc-line)] bg-[var(--csc-surface-2)] px-2.5 py-1 text-[10px] font-bold text-[var(--csc-muted)]">
            <span className="csc-pulse-dot h-1.5 w-1.5 rounded-full bg-[var(--csc-highlight)]" aria-hidden="true" />
            {catalog.length} modules indexed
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
          {PATH_PRESETS.map((item) => {
            const active = activePreset === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectPreset(item.id)}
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

        <div className="mt-5 rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] p-4" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 text-xs font-bold text-[var(--csc-ink)]">{goal.prompt}</p>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">
              {goal.totalMinutes} min · 3 steps
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--csc-muted)]">{goal.summary}</p>
          {goal.matchedStatus === 'coming-soon' && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[var(--csc-accent-2)]">
              <Compass className="h-3 w-3" aria-hidden="true" />
              Planned module · live fast-track generated
            </p>
          )}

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
                    key={`${goal.id}-${runId}-${index}-${step.href}`}
                    href={step.href}
                    className="csc-rise group flex items-center gap-3 rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface-solid)_36%,transparent)] px-3 py-3 transition-all duration-200 hover:border-[color-mix(in_srgb,var(--csc-accent-2)_45%,var(--csc-line))] hover:bg-[var(--csc-glass-hover)]"
                    style={{ animationDelay: `${index * 70}ms` }}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--csc-accent-2)] text-[11px] font-extrabold text-[var(--csc-accent-ink)]">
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
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link
              href="/tutor"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--csc-ink)] transition-colors hover:text-[var(--csc-accent-2)]"
            >
              Continue with Guided Tutor
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/calibrate"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--csc-accent-2)] underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:decoration-[var(--csc-accent-2)]"
            >
              Calibrate in 60s
            </Link>
          </div>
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
