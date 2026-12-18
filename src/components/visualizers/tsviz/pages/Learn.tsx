'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Code2,
  FileCode2,
  Play,
  RotateCcw,
  ShieldCheck,
  Swords,
} from 'lucide-react';
import { concepts, type Phase } from '../data/concepts';

const STORAGE_KEY = 'tsviz_learn_progress';
const phases: Phase[] = ['Basics', 'Intermediate', 'Advanced'];

type PhaseCheck = {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
};

const PHASE_CHECKS: Record<Phase, PhaseCheck> = {
  Basics: {
    question:
      'A function returns `unknown` from a JSON parser. What is the safest next step before reading properties?',
    options: [
      'Cast it with `as User` immediately',
      'Narrow it with runtime checks (typeof / in) before using it',
      'Change the return type to `any` so it compiles',
      'Disable strict mode for this file',
    ],
    answer: 1,
    explanation:
      '`unknown` forces proof. Runtime narrowing turns an unknown value into a trusted type instead of silencing the compiler.',
  },
  Intermediate: {
    question:
      'Which utility gives you the exact literal union of a config object’s keys at compile time?',
    options: ['keyof typeof config', 'Object.keys(config)', 'typeof config[key]', 'Record<string, string>'],
    answer: 0,
    explanation:
      '`typeof config` lifts the runtime object into a type, and `keyof` yields the literal union of its property names.',
  },
  Advanced: {
    question:
      'In a generic helper `function first<T>(items: T[]): T | undefined`, what does `<T>` guarantee at the call site?',
    options: [
      'Every element is converted to a string',
      'The return type is linked to the element type passed in',
      'The array is deep-cloned before reading',
      'The function can only accept numbers',
    ],
    answer: 1,
    explanation:
      'Generics preserve relationships between inputs and outputs, so `first([1, 2])` is inferred as `number | undefined`.',
  },
};

export function Learn() {
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [answers, setAnswers] = useState<Record<Phase, number | null>>({
    Basics: null,
    Intermediate: null,
    Advanced: null,
  });
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const next: Record<string, boolean> = {};
          parsed.forEach((id) => {
            if (typeof id === 'string') next[id] = true;
          });
          setCompleted(next);
        }
      }
    } catch {
      // Storage can be unavailable in private mode; progress still works in-session.
    } finally {
      setHydrated(true);
    }
  }, []);

  const orderedConcepts = useMemo(
    () =>
      phases.flatMap((phase) =>
        concepts
          .filter((concept) => concept.phase === phase)
          .map((concept, index) => ({ ...concept, phaseIndex: index + 1 })),
      ),
    [],
  );

  const completedCount = orderedConcepts.filter((concept) => completed[concept.id]).length;
  const progressPercent = Math.round((completedCount / Math.max(orderedConcepts.length, 1)) * 100);
  const nextLesson = orderedConcepts.find((concept) => !completed[concept.id]) ?? orderedConcepts[0];

  const toggleLesson = (id: string) => {
    setCompleted((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = true;
      try {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(Object.keys(next).filter((key) => next[key])),
        );
      } catch {
        // Ignore storage failures.
      }
      return next;
    });
  };

  const resetProgress = () => {
    setCompleted({});
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
  };

  return (
    <div className="container mx-auto max-w-6xl px-4 py-10 md:py-14">
      <section className="tsviz-drafting-sheet tsviz-blueprint-grid relative overflow-hidden rounded-lg p-6 sm:p-8 md:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="tsviz-sheet-label">TYPE_BLUEPRINT // CURRICULUM_SHEET_01</p>
          <span className="tsviz-badge">
            <FileCode2 className="h-3 w-3" />
            {concepts.length} annotations
          </span>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
          <div className="space-y-4">
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">
              Draft the TypeScript mental model, layer by layer.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Three drafting phases, twenty-one annotated lessons, and a phase-gate check after each pass.
              Mark a sheet reviewed when you can explain it back — then test the same idea in the playground.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              {nextLesson && (
                <Link
                  href={`/tsviz/concepts/${nextLesson.id}`}
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  {completedCount > 0 && completedCount < orderedConcepts.length
                    ? 'Continue blueprint'
                    : 'Start with basics'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <Link
                href="/tsviz/problems"
                className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <Swords className="h-4 w-4" />
                Practice problems
              </Link>
              <Link
                href="/tsviz/playground"
                className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <Play className="h-4 w-4" />
                Compiler playground
              </Link>
            </div>
          </div>

          <div className="rounded-md border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Blueprint progress
              </span>
              <span className="font-mono text-sm font-bold text-foreground">
                {hydrated ? `${progressPercent}%` : '—'}
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${hydrated ? progressPercent : 0}%` }}
              />
            </div>
            <p className="mt-3 font-mono text-xs text-muted-foreground">
              {completedCount} / {orderedConcepts.length} sheets reviewed
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
              <span className="text-xs text-muted-foreground">Local progress only</span>
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={resetProgress}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mt-10 space-y-10">
        {phases.map((phase, phaseIndex) => {
          const phaseConcepts = orderedConcepts.filter((concept) => concept.phase === phase);
          const phaseDone = phaseConcepts.filter((concept) => completed[concept.id]).length;
          const check = PHASE_CHECKS[phase];
          const selected = answers[phase];

          return (
            <section key={phase} className="space-y-4">
              <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="tsviz-sheet-label">
                    SHEET_0{phaseIndex + 1} // {phase.toUpperCase()}
                  </p>
                  <h2 className="mt-1 text-2xl font-bold sm:text-3xl">{phase} types</h2>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tsviz-badge">
                    {phaseDone}/{phaseConcepts.length} reviewed
                  </span>
                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary"
                      style={{ width: `${(phaseDone / phaseConcepts.length) * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {phaseConcepts.map((concept) => {
                  const isDone = Boolean(completed[concept.id]);
                  return (
                    <div
                      key={concept.id}
                      className={`flex items-start gap-3 rounded-md border p-4 transition-colors ${
                        isDone
                          ? 'border-primary/40 bg-primary/5'
                          : 'border-border bg-card hover:border-primary/40'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-[11px] font-bold ${
                          isDone
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-muted text-muted-foreground'
                        }`}
                      >
                        {String(concept.phaseIndex).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/tsviz/concepts/${concept.id}`}
                          className="text-sm font-bold text-foreground underline-offset-4 hover:underline sm:text-base"
                        >
                          {concept.title}
                        </Link>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                          {concept.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleLesson(concept.id)}
                        aria-pressed={isDone}
                        aria-label={`${isDone ? 'Mark as not reviewed' : 'Mark as reviewed'}: ${concept.title}`}
                        className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          isDone
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-card text-muted-foreground hover:border-primary hover:text-foreground'
                        }`}
                      >
                        {isDone ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Circle className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="tsviz-drafting-sheet rounded-md p-4 sm:p-5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-bold sm:text-base">{phase} phase gate</h3>
                </div>
                <p className="mt-2 text-sm text-foreground">{check.question}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {check.options.map((option, index) => {
                    const isSelected = selected === index;
                    const isCorrect = index === check.answer;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [phase]: index }))
                        }
                        className={`flex items-start gap-2 rounded-md border px-3 py-2 text-left text-xs leading-relaxed transition-colors ${
                          selected === null
                            ? 'border-border bg-background text-foreground hover:border-primary'
                            : isCorrect
                              ? 'border-emerald-600 bg-emerald-500/10 text-foreground dark:border-emerald-400'
                              : isSelected
                                ? 'border-destructive bg-destructive/10 text-foreground'
                                : 'border-border bg-background text-muted-foreground'
                        }`}
                      >
                        {selected !== null && isCorrect ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : selected !== null && isSelected ? (
                          <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" />
                        ) : (
                          <Code2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        )}
                        <span>{option}</span>
                      </button>
                    );
                  })}
                </div>
                {selected !== null && (
                  <p className="tsviz-redline-note mt-3" role="status">
                    {selected === check.answer ? 'Correct. ' : 'Not quite. '}
                    {check.explanation}
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export default Learn;
