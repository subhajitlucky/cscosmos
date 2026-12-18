'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleDot,
  FlaskConical,
  RotateCcw,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import {
  REACT_CLINIC_CASES,
  REACT_CLINIC_CATEGORIES,
  type ReactClinicCategory,
} from '../data/problems';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'reactcosmos_clinic_progress';

export default function Problems() {
  const { solved, hydrated, markSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);
  const [category, setCategory] = useState<'All' | ReactClinicCategory>('All');
  const [activeId, setActiveId] = useState(REACT_CLINIC_CASES[0].id);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const filtered = useMemo(
    () =>
      REACT_CLINIC_CASES.filter(
        (caseItem) => category === 'All' || caseItem.category === category,
      ),
    [category],
  );

  const activeCase =
    REACT_CLINIC_CASES.find((caseItem) => caseItem.id === activeId) ?? REACT_CLINIC_CASES[0];
  const activeSolved = Boolean(solved[activeCase.id]);
  const percent = Math.round((solvedCount / REACT_CLINIC_CASES.length) * 100);

  const chooseCase = (id: string) => {
    setActiveId(id);
    setSelected(null);
    setVerdict('idle');
  };

  const diagnose = () => {
    if (selected === null) return;
    if (selected === activeCase.answer) {
      setVerdict('correct');
      markSolved(activeCase.id);
    } else {
      setVerdict('wrong');
    }
  };

  const nextCase = () => {
    const index = filtered.findIndex((caseItem) => caseItem.id === activeCase.id);
    const next =
      filtered.slice(index + 1).find((caseItem) => !solved[caseItem.id]) ??
      filtered.find((caseItem) => !solved[caseItem.id]) ??
      filtered[(index + 1) % Math.max(filtered.length, 1)];
    if (next) chooseCase(next.id);
  };

  return (
    <div className="pt-24 pb-20 px-4 sm:px-6 max-w-7xl mx-auto space-y-8">
      <section className="react-clinic-shell react-orbit-field rounded-3xl p-6 sm:p-10">
        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="react-accent-chip inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.22em]">
                <Stethoscope className="h-3.5 w-3.5" />
                Render clinic
              </span>
              <span className="rounded-full border border-border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                {REACT_CLINIC_CASES.length} symptom cases
              </span>
            </div>
            <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl md:text-5xl">
              Diagnose the render before it ships.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Every case starts from a symptom, a snippet, and a set of plausible fixes. Identify the
              mechanism React is actually applying — closure capture, identity, reconciliation,
              scheduling, or the server boundary — then read the treatment plan.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/reactcosmos/learn"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-react"
              >
                Back to the Pathway
              </Link>
              <Link
                href="/reactcosmos/playground"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-react"
              >
                <FlaskConical className="h-4 w-4 text-react" />
                Open Simulation Lab
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-background/80 p-4">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span>Clinic score</span>
              <span className="inline-flex items-center gap-1 font-mono text-foreground">
                <Sparkles className="h-3.5 w-3.5 text-react" />
                {hydrated ? `${solvedCount}/${REACT_CLINIC_CASES.length}` : '—'}
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-react transition-all duration-300"
                style={{ width: `${hydrated ? percent : 0}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>Saved locally</span>
              {solvedCount > 0 && (
                <button
                  type="button"
                  onClick={resetProgress}
                  className="inline-flex items-center gap-1 font-semibold hover:text-foreground"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        {(['All', ...REACT_CLINIC_CATEGORIES] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={category === item}
            onClick={() => {
              setCategory(item);
              const first = REACT_CLINIC_CASES.find(
                (caseItem) => item === 'All' || caseItem.category === item,
              );
              if (first) chooseCase(first.id);
            }}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              category === item
                ? 'border-react bg-react/15 text-foreground'
                : 'border-border bg-card text-muted-foreground hover:border-react/60 hover:text-foreground'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[330px_1fr]">
        <aside className="space-y-2">
          {filtered.map((caseItem) => {
            const isActive = caseItem.id === activeCase.id;
            const isSolved = Boolean(solved[caseItem.id]);
            return (
              <button
                key={caseItem.id}
                type="button"
                onClick={() => chooseCase(caseItem.id)}
                className={`w-full rounded-2xl border p-3.5 text-left transition-colors ${
                  isActive
                    ? 'border-react bg-react/10'
                    : 'border-border bg-card hover:border-react/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-react">
                    {caseItem.category}
                  </span>
                  {isSolved ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <CircleDot className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                </div>
                <div className="mt-1.5 text-sm font-bold leading-snug text-foreground">
                  {caseItem.title}
                </div>
                <div className="mt-1 text-[11px] text-muted-foreground">
                  {caseItem.difficulty}
                </div>
              </button>
            );
          })}
        </aside>

        <article className="react-clinic-shell min-w-0 rounded-3xl p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="react-accent-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-wider">
              <Activity className="h-3.5 w-3.5" />
              {activeCase.category}
            </span>
            <span className="rounded-full border border-border px-3 py-1 font-mono text-[10px] text-muted-foreground">
              {activeCase.difficulty}
            </span>
            {activeSolved && (
              <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" /> Treated
              </span>
            )}
          </div>

          <h2 className="mt-4 text-2xl font-bold sm:text-3xl">{activeCase.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {activeCase.symptom}
          </p>

          <div className="react-clinic-code mt-5 overflow-hidden rounded-2xl">
            <div className="border-b border-border px-4 py-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Symptom snippet
            </div>
            <pre className="overflow-x-auto p-4 text-xs leading-relaxed text-foreground">
              <code>{activeCase.code}</code>
            </pre>
          </div>

          <fieldset className="mt-6 space-y-3">
            <legend className="text-sm font-semibold text-foreground">
              {activeCase.prompt}
            </legend>
            {activeCase.options.map((option, index) => {
              const isSelected = selected === index;
              const isCorrect = verdict === 'correct' && isSelected;
              const isWrong = verdict === 'wrong' && isSelected;
              return (
                <label
                  key={option}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors ${
                    isCorrect
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : isWrong
                        ? 'border-rose-500 bg-rose-500/10'
                        : isSelected
                          ? 'border-react bg-react/10'
                          : 'border-border bg-card hover:border-react/60'
                  }`}
                >
                  <input
                    type="radio"
                    name={`react-clinic-${activeCase.id}`}
                    value={index}
                    checked={isSelected}
                    onChange={() => {
                      setSelected(index);
                      setVerdict('idle');
                    }}
                    className="mt-1 h-4 w-4 accent-[var(--react-accent-text)]"
                  />
                  <span className="text-xs leading-relaxed text-foreground sm:text-sm">
                    {option}
                  </span>
                </label>
              );
            })}
          </fieldset>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={diagnose}
              disabled={selected === null}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Stethoscope className="h-4 w-4" />
              Confirm diagnosis
            </button>
            {verdict === 'correct' && (
              <button
                type="button"
                onClick={nextCase}
                className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:border-react"
              >
                Next case
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>

          {verdict === 'wrong' && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-foreground"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>
                Not the mechanism in this case. Look closely at identity and when the code actually
                runs, then choose again.
              </span>
            </div>
          )}

          {verdict === 'correct' && (
            <div
              role="status"
              className="mt-5 space-y-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4"
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Root cause confirmed
              </p>
              <p className="text-sm leading-relaxed text-foreground">{activeCase.explanation}</p>
              <div className="rounded-xl border border-border bg-background/70 p-3 text-xs leading-relaxed text-muted-foreground">
                <strong className="text-foreground">Treatment:</strong> {activeCase.fix}
              </div>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
