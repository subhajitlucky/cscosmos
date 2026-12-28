'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bug,
  CheckCircle2,
  Crosshair,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  BROWSER_PROBLEMS,
  BROWSER_PROBLEM_STAGES,
  type BrowserProblemStage,
} from '../../data/problems';
import { usePracticeProgress } from '../../../shared/usePracticeProgress';

const STORAGE_KEY = 'browseruniverse_problem_progress';
const DIFFICULTY_ORDER = ['Starter', 'Intermediate', 'Advanced'] as const;

export default function ProblemsPage() {
  const { solved, hydrated, markSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);
  const [activeStage, setActiveStage] = useState<'All' | BrowserProblemStage>('All');
  const [difficulty, setDifficulty] = useState<'All' | (typeof DIFFICULTY_ORDER)[number]>('All');
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState(BROWSER_PROBLEMS[0].id);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'incorrect'>('idle');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BROWSER_PROBLEMS.filter((problem) => {
      const matchesStage = activeStage === 'All' || problem.stage === activeStage;
      const matchesDifficulty = difficulty === 'All' || problem.difficulty === difficulty;
      const matchesSearch =
        q.length === 0 ||
        problem.title.toLowerCase().includes(q) ||
        problem.symptom.toLowerCase().includes(q) ||
        problem.stage.toLowerCase().includes(q);
      return matchesStage && matchesDifficulty && matchesSearch;
    });
  }, [activeStage, difficulty, search]);

  const activeProblem =
    BROWSER_PROBLEMS.find((problem) => problem.id === activeId) ?? BROWSER_PROBLEMS[0];
  const activeSolved = Boolean(solved[activeProblem.id]);
  const percent = Math.round((solvedCount / BROWSER_PROBLEMS.length) * 100);

  const chooseProblem = (id: string) => {
    setActiveId(id);
    setSelectedOption(null);
    setVerdict('idle');
  };

  const submitDiagnosis = () => {
    if (selectedOption === null) return;
    if (selectedOption === activeProblem.answer) {
      setVerdict('correct');
      markSolved(activeProblem.id);
    } else {
      setVerdict('incorrect');
    }
  };

  const nextCase = () => {
    const currentIndex = filtered.findIndex((problem) => problem.id === activeProblem.id);
    const next =
      filtered.slice(currentIndex + 1).find((problem) => !solved[problem.id]) ??
      filtered.find((problem) => !solved[problem.id]) ??
      filtered[(currentIndex + 1) % Math.max(filtered.length, 1)];
    if (next) chooseProblem(next.id);
  };

  return (
    <div className="space-y-8 pb-8">
      <section className="glass relative overflow-hidden rounded-3xl border border-[var(--bu-border)] p-6 sm:p-8">
        <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full border bu-border-blue-20" />
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border bu-border-blue-40 bu-bg-blue-10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--bu-accent-blue)]">
            <Crosshair className="h-3.5 w-3.5" />
            Pipeline forensics
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--bu-text-muted)]">
            {BROWSER_PROBLEMS.length} incident traces
          </span>
        </div>
        <div className="mt-4 grid gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
          <div className="space-y-3">
            <h1 className="font-display text-3xl font-bold leading-tight text-[var(--bu-text)] sm:text-4xl md:text-5xl">
              Browser pipeline forensics.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--bu-text-secondary)] sm:text-base">
              Each trace gives you a symptom, a piece of evidence, and four competing hypotheses.
              Pick the mechanism that explains the browser’s behavior, then verify it with the
              suggested DevTools check.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--bu-border)] bg-[var(--bu-base-70)] p-4">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--bu-text-muted)]">
              <span>Diagnostics solved</span>
              <span className="font-mono text-[var(--bu-text)]">
                {hydrated ? `${solvedCount}/${BROWSER_PROBLEMS.length}` : '—'}
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--bu-muted)]">
              <div
                className="h-full rounded-full bg-[var(--bu-accent-blue)] transition-all duration-300"
                style={{ width: `${hydrated ? percent : 0}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-[var(--bu-text-muted)]">
              <span>Local flight log only</span>
              {solvedCount > 0 && (
                <button
                  type="button"
                  onClick={resetProgress}
                  className="inline-flex items-center gap-1 font-semibold hover:text-[var(--bu-text)]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <div className="rounded-2xl border border-[var(--bu-border)] bg-[var(--bu-surface-card)] p-4">
            <label className="relative block">
              <span className="sr-only">Search incident traces</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--bu-text-muted)]" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search stage or symptom..."
                className="w-full rounded-xl border border-[var(--bu-border)] bg-[var(--bu-base-70)] py-2 pl-9 pr-3 text-xs text-[var(--bu-text)] placeholder:text-[var(--bu-text-muted)] focus:border-[var(--bu-accent-blue)] focus:outline-none"
              />
            </label>

            <div className="mt-4 space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--bu-text-muted)]">
                Pipeline stage
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(['All', ...BROWSER_PROBLEM_STAGES] as const).map((stage) => (
                  <button
                    key={stage}
                    type="button"
                    aria-pressed={activeStage === stage}
                    onClick={() => setActiveStage(stage)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      activeStage === stage
                        ? 'border-[var(--bu-accent-blue)] bu-bg-blue-15 text-[var(--bu-text)]'
                        : 'border-[var(--bu-border)] text-[var(--bu-text-muted)] hover:bu-border-blue-50 hover:text-[var(--bu-text)]'
                    }`}
                  >
                    {stage}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--bu-text-muted)]">
                Difficulty
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(['All', ...DIFFICULTY_ORDER] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={difficulty === level}
                    onClick={() => setDifficulty(level)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      difficulty === level
                        ? 'border-[var(--bu-accent)] bu-bg-accent-15 text-[var(--bu-text)]'
                        : 'border-[var(--bu-border)] text-[var(--bu-text-muted)] hover:bu-border-accent-50 hover:text-[var(--bu-text)]'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            {filtered.map((problem) => {
              const isActive = problem.id === activeProblem.id;
              const isSolved = Boolean(solved[problem.id]);
              return (
                <button
                  key={problem.id}
                  type="button"
                  onClick={() => chooseProblem(problem.id)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                    isActive
                      ? 'border-[var(--bu-accent-blue)] bu-bg-blue-10'
                      : 'border-[var(--bu-border)] bg-[var(--bu-surface-card)] hover:bu-border-blue-50'
                  }`}
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--bu-border)] bg-[var(--bu-base-70)] font-mono text-[10px] text-[var(--bu-accent-blue)]">
                    {problem.stage.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold leading-snug text-[var(--bu-text)]">
                      {problem.title}
                    </span>
                    <span className="mt-0.5 block font-mono text-[10px] text-[var(--bu-text-muted)]">
                      {problem.stage} · {problem.difficulty}
                    </span>
                  </span>
                  {isSolved && (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  )}
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="rounded-xl border border-dashed border-[var(--bu-border)] p-4 text-xs text-[var(--bu-text-muted)]">
                No traces match those filters. Reset a filter to continue.
              </p>
            )}
          </div>
        </aside>

        <div className="min-w-0 rounded-3xl border border-[var(--bu-border)] bg-[var(--bu-surface-card)] p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--bu-border)] bg-[var(--bu-base-70)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--bu-accent-blue)]">
              <Bug className="h-3.5 w-3.5" />
              Trace {activeProblem.id.replace('forensics-', '#')}
            </span>
            <span className="rounded-full border border-[var(--bu-border)] px-2.5 py-1 font-mono text-[10px] text-[var(--bu-text-muted)]">
              {activeProblem.stage} · {activeProblem.difficulty}
            </span>
            {activeSolved && (
              <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Solved
              </span>
            )}
          </div>

          <h2 className="mt-4 font-display text-2xl font-bold text-[var(--bu-text)] sm:text-3xl">
            {activeProblem.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--bu-text-secondary)]">
            {activeProblem.symptom}
          </p>

          <div className="mt-5 rounded-2xl border border-[var(--bu-border)] bg-[var(--bu-base-80)] p-4">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--bu-text-muted)]">
              Evidence captured
            </p>
            <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[var(--bu-text)]">
              {activeProblem.evidence}
            </pre>
          </div>

          <fieldset className="mt-6 space-y-3">
            <legend className="text-sm font-semibold text-[var(--bu-text)]">
              {activeProblem.prompt}
            </legend>
            {activeProblem.options.map((option, index) => {
              const isSelected = selectedOption === index;
              const showCorrect = verdict === 'correct' && isSelected;
              const showWrong = verdict === 'incorrect' && isSelected;
              return (
                <label
                  key={option}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors ${
                    showCorrect
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : showWrong
                        ? 'border-rose-500 bg-rose-500/10'
                        : isSelected
                          ? 'border-[var(--bu-accent-blue)] bu-bg-blue-10'
                          : 'border-[var(--bu-border)] bg-[var(--bu-base-70)] hover:bu-border-blue-50'
                  }`}
                >
                  <input
                    type="radio"
                    name={`diagnosis-${activeProblem.id}`}
                    value={index}
                    checked={isSelected}
                    onChange={() => {
                      setSelectedOption(index);
                      setVerdict('idle');
                    }}
                    className="mt-1 h-4 w-4 accent-[var(--bu-accent-blue)]"
                  />
                  <span className="text-xs leading-relaxed text-[var(--bu-text)] sm:text-sm">
                    {option}
                  </span>
                </label>
              );
            })}
          </fieldset>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={submitDiagnosis}
              disabled={selectedOption === null}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              Run diagnosis
            </button>
            {verdict === 'correct' && (
              <button
                type="button"
                onClick={nextCase}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--bu-border)] px-5 py-2.5 text-sm font-semibold text-[var(--bu-text)] hover:border-[var(--bu-accent-blue)]"
              >
                Next trace
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
            <Link
              href="/fullstack/browseruniverse/learn"
              className="ml-auto text-xs font-semibold text-[var(--bu-accent-soft)] underline-offset-4 hover:underline"
            >
              Back to flight plan
            </Link>
          </div>

          {verdict === 'correct' && (
            <div
              role="status"
              className="mt-5 space-y-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4"
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Diagnosis confirmed
              </p>
              <p className="text-sm leading-relaxed text-[var(--bu-text)]">
                {activeProblem.explanation}
              </p>
              <div className="flex items-start gap-2 rounded-xl border border-[var(--bu-border)] bg-[var(--bu-base-70)] p-3 text-xs text-[var(--bu-text-secondary)]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--bu-accent-blue)]" />
                <span>
                  <strong className="text-[var(--bu-text)]">Verify next:</strong>{' '}
                  {activeProblem.nextCheck}
                </span>
              </div>
            </div>
          )}

          {verdict === 'incorrect' && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-[var(--bu-text)]"
            >
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>
                Not this mechanism. Re-read the symptom and evidence, then try another hypothesis.
                A useful next check: {activeProblem.nextCheck}
              </span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
