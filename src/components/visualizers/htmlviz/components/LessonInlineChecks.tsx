'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import type { HtmlLessonCheck } from '../data/lessons/types';

export function HtmlLessonChecks({
  topicId,
  checks,
  onCompleteChange,
}: {
  topicId: string;
  checks: HtmlLessonCheck[];
  onCompleteChange?: (allCorrect: boolean) => void;
}) {
  const [answers, setAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    setAnswers({});
  }, [topicId]);

  const answeredCount = checks.filter((_, index) => answers[index] !== undefined).length;
  const correctCount = checks.filter((check, index) => answers[index] === check.correctIndex).length;
  const allCorrect = checks.length > 0 && answeredCount === checks.length && correctCount === checks.length;

  useEffect(() => {
    onCompleteChange?.(allCorrect);
  }, [allCorrect, onCompleteChange]);

  if (checks.length === 0) return null;

  return (
    <section aria-labelledby="inline-checks-heading" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Quick check
          </p>
          <h2 id="inline-checks-heading" className="mt-1 text-xl font-bold tracking-tight text-foreground">
            Check your understanding
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Answer both questions correctly to unlock “Mark concept complete”.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-muted-foreground">
            {correctCount}/{checks.length} correct
          </span>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={() => setAnswers({})}
              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-bold text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-5">
        {checks.map((check, index) => {
          const picked = answers[index];
          const answered = picked !== undefined;
          const isCorrect = answered && picked === check.correctIndex;
          return (
            <div key={`${topicId}-${index}`} className="rounded-xl border border-border bg-muted/20 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Question {index + 1} of {checks.length}
                </span>
                {answered && (
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                      isCorrect ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isCorrect ? 'Correct' : 'Review'}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm font-bold leading-snug text-foreground sm:text-[15px]">{check.question}</p>
              <div className="mt-3 grid gap-2" role="group" aria-label={`Answer options for question ${index + 1}`}>
                {check.options.map((option, optionIndex) => {
                  const isPicked = picked === optionIndex;
                  const showCorrect = answered && optionIndex === check.correctIndex;
                  const showWrong = answered && isPicked && !isCorrect;
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={answered}
                      onClick={() => setAnswers((prev) => ({ ...prev, [index]: optionIndex }))}
                      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-left text-sm font-semibold leading-relaxed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default ${
                        showCorrect
                          ? 'border-emerald-600/50 bg-emerald-500/10 text-foreground'
                          : showWrong
                            ? 'border-red-600/50 bg-red-500/10 text-foreground'
                            : answered
                              ? 'border-border text-muted-foreground opacity-70'
                              : 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-muted'
                      }`}
                    >
                      <span className="font-mono text-[11px] font-bold text-muted-foreground">
                        {String.fromCharCode(65 + optionIndex)}
                      </span>
                      <span className="min-w-0 flex-1">{option}</span>
                    </button>
                  );
                })}
              </div>
              {answered && (
                <p
                  aria-live="polite"
                  className="mt-3 rounded-xl border border-border bg-card px-3.5 py-3 text-sm leading-relaxed text-muted-foreground"
                >
                  <strong className="text-foreground">{isCorrect ? 'Correct. ' : 'Not quite. '}</strong>
                  {check.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
