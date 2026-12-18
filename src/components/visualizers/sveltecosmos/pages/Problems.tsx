'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Hammer,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  SVELTE_FORGE_CATEGORIES,
  SVELTE_FORGE_TRIALS,
  type SvelteForgeCategory,
} from '../data/problems';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'sveltecosmos_problems_progress';

export function Problems() {
  const { solved, hydrated, markSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);
  const [category, setCategory] = useState<'All' | SvelteForgeCategory>('All');
  const [activeId, setActiveId] = useState(SVELTE_FORGE_TRIALS[0].id);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'forged' | 'cracked'>('idle');

  const filtered = useMemo(
    () => SVELTE_FORGE_TRIALS.filter((item) => category === 'All' || item.category === category),
    [category],
  );
  const active =
    SVELTE_FORGE_TRIALS.find((item) => item.id === activeId) ?? SVELTE_FORGE_TRIALS[0];
  const solvedActive = Boolean(solved[active.id]);
  const percent = Math.round((solvedCount / SVELTE_FORGE_TRIALS.length) * 100);

  const choose = (id: string) => {
    setActiveId(id);
    setSelected(null);
    setVerdict('idle');
  };

  const temper = () => {
    if (selected === null) return;
    if (selected === active.answer) {
      setVerdict('forged');
      markSolved(active.id);
    } else {
      setVerdict('cracked');
    }
  };

  const nextTrial = () => {
    const index = filtered.findIndex((item) => item.id === active.id);
    const next =
      filtered.slice(index + 1).find((item) => !solved[item.id]) ??
      filtered.find((item) => !solved[item.id]) ??
      filtered[(index + 1) % Math.max(filtered.length, 1)];
    if (next) choose(next.id);
  };

  return (
    <div className="forge-trials">
      <section className="forge-hero">
        <div className="forge-hero-copy">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--svelte-primary-30)] bg-[var(--svelte-primary-10)] text-[var(--svelte-primary)] text-xs font-mono">
            <Hammer className="w-3.5 h-3.5" /> Rune Forge trials · 12 compile checks
          </div>
          <h1 className="font-display text-4xl md:text-6xl font-extrabold tracking-tight text-[var(--svelte-text)] mt-5">
            Temper the <span className="text-[var(--svelte-primary)] svelte-glow">rune model.</span>
          </h1>
          <p className="text-sm md:text-base text-[var(--svelte-muted)] max-w-2xl leading-relaxed mt-4">
            Each trial throws a broken component into the forge: an effect loop, a lost binding, an
            SSR-only crash, or a template block that refuses to transition. Pick the pattern that
            compiles cleanly, then copy the forged fix into your own component.
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-6">
            <Link
              href="/sveltecosmos/learn"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--svelte-primary-fill)] text-white text-sm font-semibold hover:bg-[var(--svelte-primary-fill-hover)] transition-colors"
            >
              Concept map <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/sveltecosmos/runes"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[var(--svelte-border)] bg-[var(--svelte-surface)] text-[var(--svelte-text)] font-mono text-sm hover:border-[var(--svelte-primary)] transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[var(--svelte-primary)]" /> Runes Sandbox
            </Link>
          </div>
        </div>

        <aside className="forge-progress">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--svelte-muted)]">
            <span>FORGE SCORE</span>
            <strong className="text-[var(--svelte-primary)]">
              {hydrated ? `${solvedCount}/${SVELTE_FORGE_TRIALS.length}` : '—'}
            </strong>
          </div>
          <div className="forge-progress-track">
            <span style={{ width: `${hydrated ? percent : 0}%` }} />
          </div>
          <p className="text-xs text-[var(--svelte-muted)] mt-3">
            Stored locally. Failed attempts never lock a trial; re-read the signal and strike again.
          </p>
          {solvedCount > 0 && (
            <button
              type="button"
              onClick={resetProgress}
              className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--svelte-muted)] hover:text-[var(--svelte-text)] mt-3"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset forge
            </button>
          )}
        </aside>
      </section>

      <div className="forge-filter-row" role="group" aria-label="Filter forge trials">
        {(['All', ...SVELTE_FORGE_CATEGORIES] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={category === item}
            className={category === item ? 'is-active' : ''}
            onClick={() => {
              setCategory(item);
              const first = SVELTE_FORGE_TRIALS.find(
                (trial) => item === 'All' || trial.category === item,
              );
              if (first) choose(first.id);
            }}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="forge-layout">
        <aside className="forge-list">
          {filtered.map((item) => {
            const isActive = item.id === active.id;
            const done = Boolean(solved[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => choose(item.id)}
                className={`forge-list-item ${isActive ? 'is-active' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-[var(--svelte-primary)] uppercase tracking-wider">
                    {item.category}
                  </span>
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--svelte-accent)]" />
                  ) : (
                    <Flame className="w-3.5 h-3.5 text-[var(--svelte-muted)]" />
                  )}
                </div>
                <strong className="font-display text-sm text-[var(--svelte-text)] text-left leading-snug">
                  {item.title}
                </strong>
                <small className="font-mono text-[10px] text-[var(--svelte-muted)]">
                  {item.difficulty}
                </small>
              </button>
            );
          })}
        </aside>

        <article className="forge-stage">
          <header className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rune-pill">{active.category}</span>
              <span className="rune-pill">{active.difficulty}</span>
              {solvedActive && (
                <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-mono text-[var(--svelte-accent)]">
                  <CheckCircle2 className="w-4 h-4" /> Forged
                </span>
              )}
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[var(--svelte-text)]">
              {active.title}
            </h2>
            <p className="text-sm text-[var(--svelte-muted)] leading-relaxed">{active.symptom}</p>
          </header>

          <div className="forge-code">
            <div className="forge-code-head">
              <span>Forge input · .svelte</span>
              <span>Svelte 5</span>
            </div>
            <pre>
              <code>{active.source}</code>
            </pre>
          </div>

          <fieldset className="forge-options">
            <legend className="text-sm font-semibold text-[var(--svelte-text)]">
              {active.prompt}
            </legend>
            {active.options.map((option, index) => {
              const isSelected = selected === index;
              const right = verdict === 'forged' && isSelected;
              const wrong = verdict === 'cracked' && isSelected;
              return (
                <label
                  key={option}
                  className={`forge-option ${isSelected ? 'is-selected' : ''} ${
                    right ? 'is-correct' : ''
                  } ${wrong ? 'is-wrong' : ''}`}
                >
                  <input
                    type="radio"
                    name={`forge-${active.id}`}
                    value={index}
                    checked={isSelected}
                    onChange={() => {
                      setSelected(index);
                      setVerdict('idle');
                    }}
                  />
                  <span>{option}</span>
                </label>
              );
            })}
          </fieldset>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={temper}
              disabled={selected === null}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--svelte-primary-fill)] text-white text-sm font-semibold hover:bg-[var(--svelte-primary-fill-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Hammer className="w-4 h-4" /> Strike rune
            </button>
            {verdict === 'forged' && (
              <button
                type="button"
                onClick={nextTrial}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--svelte-border)] bg-[var(--svelte-surface)] text-[var(--svelte-text)] text-sm font-mono hover:border-[var(--svelte-primary)]"
              >
                Next trial <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {verdict === 'cracked' && (
            <div role="status" className="forge-verdict is-wrong">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>The metal cracked.</strong>
                <p>
                  That pattern will not survive the compiler. Re-check rune ownership, effect
                  dependencies, or SSR timing and try again.
                </p>
              </div>
            </div>
          )}

          {verdict === 'forged' && (
            <div role="status" className="forge-verdict is-correct">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <strong>Rune forged cleanly</strong>
                <p>{active.explanation}</p>
                <pre className="forge-forged-fix">
                  <code>{active.forged}</code>
                </pre>
              </div>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}

export default Problems;
