'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { getAdjacentMemProblems, getMemProblem } from '../data/problems';
import { getMemChapter } from '../data/curriculum';
import { useMemProgress } from '../lib/progress';
import { useMemBasePath } from '../components/MemShell';
import { CodeBlock } from '../components/CodeBlock';

export function ProblemDetail({ problemId }: { problemId: string }) {
  const basePath = useMemBasePath();
  const problem = getMemProblem(problemId);
  const { previous, next } = getAdjacentMemProblems(problemId);
  const { progress, markProblemSolved } = useMemProgress();
  const [selected, setSelected] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);

  if (!problem) {
    return (
      <div className="mx-auto flex min-h-[60vh] w-full max-w-3xl flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="font-mono text-sm font-bold" style={{ color: 'var(--mem-danger)' }}>
          PROBLEM_NOT_FOUND
        </p>
        <Link href={`${basePath}/problems`} className="memviz-link text-sm font-semibold">
          Back to the practice arena
        </Link>
      </div>
    );
  }

  const chapter = getMemChapter(problem.chapterId);
  const answered = selected !== null;
  const correct = selected === problem.answer;
  const solved = progress.solvedProblems.includes(problem.id);
  const optionLabels = ['A', 'B', 'C', 'D', 'E', 'F'];

  const choose = (index: number) => {
    if (answered) return;
    setSelected(index);
    if (index === problem.answer) markProblemSolved(problem.id);
  };

  const reset = () => {
    setSelected(null);
    setShowHint(false);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--mem-border)' }}>
        <Link
          href={`${basePath}/problems`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold"
          style={{ color: 'var(--mem-muted)' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Practice arena
        </Link>
        <div className="flex items-center gap-3 text-xs">
          {previous && (
            <Link href={`${basePath}/problems/${previous.id}`} className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--mem-muted)' }}>
              <ArrowLeft className="h-3.5 w-3.5" /> #{previous.number}
            </Link>
          )}
          {next && (
            <Link href={`${basePath}/problems/${next.id}`} className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--mem-primary)' }}>
              #{next.number} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-bold" style={{ color: 'var(--mem-primary)' }}>
            PROBLEM {problem.number.toString().padStart(2, '0')}
          </span>
          <span className="rounded px-2 py-0.5 text-[10px] font-bold" style={{ backgroundColor: 'var(--mem-surface-2)', color: 'var(--mem-muted)' }}>
            {problem.difficulty}
          </span>
          <span className="rounded px-2 py-0.5 font-mono text-[10px]" style={{ backgroundColor: 'var(--mem-surface-2)', color: 'var(--mem-muted)' }}>
            {problem.type}
          </span>
          {solved && (
            <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold" style={{ backgroundColor: 'var(--mem-ok-soft)', color: 'var(--mem-ok)' }}>
              <CheckCircle2 className="h-3 w-3" /> Solved
            </span>
          )}
        </div>
        <h1 className="text-3xl font-black tracking-tight" style={{ color: 'var(--mem-text)' }}>{problem.title}</h1>
        {chapter && (
          <Link href={`${basePath}/learn/${chapter.id}`} className="memviz-link text-xs font-semibold">
            Lesson: {chapter.title}
          </Link>
        )}
      </div>

      <div className="mt-6 space-y-4">
        <p className="text-base leading-relaxed" style={{ color: 'var(--mem-text)' }}>{problem.prompt}</p>
        {problem.context && <CodeBlock code={problem.context} caption="Given" />}
      </div>

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        {problem.options.map((option, idx) => {
          const isChosen = selected === idx;
          const isCorrect = answered && idx === problem.answer;
          const isWrong = answered && isChosen && idx !== problem.answer;
          return (
            <button
              key={idx}
              type="button"
              disabled={answered}
              onClick={() => choose(idx)}
              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition-colors ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : isWrong
                    ? 'border-rose-500 bg-rose-500/10'
                    : isChosen
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'hover:bg-[var(--mem-primary-soft)]'
              }`}
              style={{
                borderColor: isCorrect || isWrong || isChosen ? undefined : 'var(--mem-border)',
                backgroundColor: isCorrect || isWrong || isChosen ? undefined : 'var(--mem-surface)',
                color: 'var(--mem-text)',
              }}
            >
              <span className="font-mono text-xs font-bold mt-0.5 shrink-0" style={{ color: 'var(--mem-primary)' }}>
                {optionLabels[idx]}.
              </span>
              <span className="flex-1">{option}</span>
              {isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
              {isWrong && <XCircle className="h-4 w-4 shrink-0 text-rose-500" />}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {!answered ? (
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors hover:bg-[var(--mem-primary-soft)]"
            style={{ borderColor: 'var(--mem-border)', color: 'var(--mem-text)' }}
          >
            <Lightbulb className="h-3.5 w-3.5" /> {showHint ? 'Hide hint' : 'Show hint'}
          </button>
        ) : (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors hover:bg-[var(--mem-primary-soft)]"
            style={{ borderColor: 'var(--mem-border)', color: 'var(--mem-text)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Try again
          </button>
        )}
      </div>

      {showHint && !answered && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border p-3.5 text-xs leading-relaxed" style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-accent-soft)', color: 'var(--mem-text)' }}>
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--mem-accent)' }} />
          <span>{problem.hint}</span>
        </div>
      )}

      {answered && (
        <div
          className={`mt-3 flex items-start gap-2 rounded-xl border p-3.5 text-xs leading-relaxed ${
            correct ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-rose-500/40 bg-rose-500/5'
          }`}
        >
          {correct ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
          )}
          <span style={{ color: 'var(--mem-text)' }}>
            <span className="font-bold">{correct ? 'Correct. ' : 'Not quite. '}</span>
            {problem.explanation}
          </span>
        </div>
      )}

      <div className="mt-8 flex items-center justify-between border-t pt-5 text-xs" style={{ borderColor: 'var(--mem-border)' }}>
        {previous ? (
          <Link href={`${basePath}/problems/${previous.id}`} className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--mem-muted)' }}>
            <ArrowLeft className="h-3.5 w-3.5" /> #{previous.number} {previous.title}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`${basePath}/problems/${next.id}`} className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--mem-primary)' }}>
            #{next.number} {next.title} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
