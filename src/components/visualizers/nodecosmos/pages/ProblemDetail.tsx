'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleHelp,
  RotateCcw,
  Terminal,
  XCircle,
} from 'lucide-react';
import { NODE_PROBLEMS } from '../data/problems';

const STORAGE_KEY = 'nodecosmos_solved_problems';

type StoredAnswer = { selectedIndex: number; isCorrect: boolean };

export default function ProblemDetail({ problemId }: { problemId: string }) {
  const numericId = Number(problemId);
  const problem = useMemo(
    () => NODE_PROBLEMS.find((item) => item.id === numericId),
    [numericId],
  );

  if (!problem) {
    notFound();
  }

  const index = NODE_PROBLEMS.findIndex((item) => item.id === problem.id);
  const prevProblem = index > 0 ? NODE_PROBLEMS[index - 1] : null;
  const nextProblem =
    index < NODE_PROBLEMS.length - 1 ? NODE_PROBLEMS[index + 1] : null;

  return (
    <ProblemDetailContent
      problem={problem}
      prevProblem={prevProblem}
      nextProblem={nextProblem}
    />
  );
}

function ProblemDetailContent({
  problem,
  prevProblem,
  nextProblem,
}: {
  problem: (typeof NODE_PROBLEMS)[number];
  prevProblem: (typeof NODE_PROBLEMS)[number] | null;
  nextProblem: (typeof NODE_PROBLEMS)[number] | null;
}) {
  const [answers, setAnswers] = useState<Record<number, StoredAnswer>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const next: Record<number, StoredAnswer> = {};
          for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
            const id = Number(key);
            if (
              Number.isFinite(id) &&
              value &&
              typeof value === 'object' &&
              'selectedIndex' in value &&
              'isCorrect' in value
            ) {
              const candidate = value as { selectedIndex: unknown; isCorrect: unknown };
              if (
                typeof candidate.selectedIndex === 'number' &&
                typeof candidate.isCorrect === 'boolean'
              ) {
                next[id] = {
                  selectedIndex: candidate.selectedIndex,
                  isCorrect: candidate.isCorrect,
                };
              }
            }
          }
          setAnswers(next);
          const existing = next[problem.id];
          if (existing) setSelected(existing.selectedIndex);
        }
      }
    } catch {
      // Ignore storage failures.
    } finally {
      setHydrated(true);
    }
  }, [problem.id]);

  const current = answers[problem.id];
  const solvedCount = Object.values(answers).filter((item) => item.isCorrect).length;

  const verify = () => {
    if (selected === null || current?.isCorrect) return;
    const isCorrect = selected === problem.correctIndex;
    const next = { ...answers, [problem.id]: { selectedIndex: selected, isCorrect } };
    setAnswers(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage failures.
    }
  };

  const resetCurrent = () => {
    const next = { ...answers };
    delete next[problem.id];
    setAnswers(next);
    setSelected(null);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage failures.
    }
  };

  return (
    <div className="node-reactor-grid min-h-screen">
      <div className="mx-auto max-w-5xl space-y-6 px-4 pb-20 pt-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/nodecosmos/problems"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All 15 problems
          </Link>
          <div className="flex items-center gap-2">
            <span className="node-jade-chip rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
              {problem.category}
            </span>
            <span className="node-amber-chip rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
              {problem.difficulty}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
            Problem #{problem.id} / {NODE_PROBLEMS.length}
          </p>
          <span className="font-mono text-[11px] text-muted-foreground">
            {hydrated ? `${solvedCount} solved locally` : 'Loading local progress...'}
          </span>
        </div>

        <section className="node-reactor-shell rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{problem.title}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">{problem.question}</p>
          </div>

          {problem.code && (
            <div className="node-code-panel overflow-hidden rounded-2xl">
              <div className="flex items-center gap-2 border-b border-border px-4 py-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                <Terminal className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Runtime trace
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap p-4 text-xs leading-relaxed text-foreground">
                <code>{problem.code}</code>
              </pre>
            </div>
          )}

          <fieldset className="space-y-2.5">
            <legend className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Choose the behavior Node.js exhibits
            </legend>
            {problem.options.map((option, optionIndex) => {
              const isSelected = selected === optionIndex;
              const isCorrect = optionIndex === problem.correctIndex;
              const answered = Boolean(current);
              return (
                <label
                  key={option}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-xs leading-relaxed transition-colors sm:text-sm ${
                    answered
                      ? isCorrect
                        ? 'border-emerald-500/60 bg-emerald-500/10 text-foreground'
                        : isSelected
                          ? 'border-rose-500/60 bg-rose-500/10 text-foreground'
                          : 'border-border bg-card text-muted-foreground'
                      : isSelected
                        ? 'border-emerald-600 bg-emerald-500/10 text-foreground'
                        : 'border-border bg-card text-foreground hover:border-emerald-600/60'
                  }`}
                >
                  <input
                    type="radio"
                    name={`node-problem-${problem.id}`}
                    value={optionIndex}
                    checked={isSelected}
                    disabled={Boolean(current?.isCorrect)}
                    onChange={() => setSelected(optionIndex)}
                    className="mt-1 h-4 w-4 accent-[#2f6f3a]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-md bg-muted font-mono text-[10px] font-bold text-foreground">
                      {String.fromCharCode(65 + optionIndex)}
                    </span>
                    {option}
                  </span>
                </label>
              );
            })}
          </fieldset>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={verify}
              disabled={selected === null || Boolean(current?.isCorrect)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {current?.isCorrect ? 'Verified' : 'Check answer'}
            </button>
            {current && !current.isCorrect && (
              <button
                type="button"
                onClick={resetCurrent}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear this answer
              </button>
            )}
            {prevProblem && (
              <Link
                href={`/nodecosmos/problems/${prevProblem.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-xs font-semibold text-foreground hover:border-emerald-600"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Previous
              </Link>
            )}
            {nextProblem && (
              <Link
                href={`/nodecosmos/problems/${nextProblem.id}`}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-xs font-semibold text-foreground hover:border-emerald-600"
              >
                Next problem <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {current && (
            <div
              role="status"
              className={`space-y-2 rounded-2xl border p-4 ${
                current.isCorrect
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-rose-500/40 bg-rose-500/10'
              }`}
            >
              <p
                className={`flex items-center gap-2 text-sm font-bold ${
                  current.isCorrect
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300'
                }`}
              >
                {current.isCorrect ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Correct — runtime rationale
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" /> Not quite — compare the event-loop phases
                  </>
                )}
              </p>
              <p className="text-sm leading-relaxed text-foreground">{problem.explanation}</p>
              {!current.isCorrect && (
                <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                  <CircleHelp className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Try clearing the answer and selecting the explanation that matches the observed
                  ordering or libuv phase.
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
