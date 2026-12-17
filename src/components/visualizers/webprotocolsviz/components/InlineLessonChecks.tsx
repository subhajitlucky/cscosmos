'use client';

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { WEB_PROTOCOL_PROBLEMS, getDisplayedOptions } from '../data/problems';

export function InlineLessonChecks({ topicId, onCompleteChange }: { topicId: string; onCompleteChange?: (allCorrect: boolean) => void }) {
  const pool = useMemo(
    () => WEB_PROTOCOL_PROBLEMS.filter((problem) => problem.topicId === topicId),
    [topicId],
  );
  const checks = useMemo(() => pool.slice(0, 2), [pool]);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    setAnswers({});
  }, [topicId]);

  const answeredCount = checks.filter((check) => answers[check.id] !== undefined).length;
  const correctCount = checks.filter((check) => {
    const picked = answers[check.id];
    if (picked === undefined) return false;
    return picked === getDisplayedOptions(check).correctIndex;
  }).length;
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
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Answer both questions correctly to unlock “Mark module complete”.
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
              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-bold text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-5">
        {checks.map((check) => {
          const displayed = getDisplayedOptions(check);
          const picked = answers[check.id];
          const answered = picked !== undefined;
          const isCorrect = answered && picked === displayed.correctIndex;
          return (
            <div key={check.id} className="rounded-xl border border-border bg-muted/20 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {check.difficulty} · {check.category}
                </span>
                {answered && (
                  <span className={`inline-flex items-center gap-1 text-[10px] font-bold ${isCorrect ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
                    {isCorrect ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : <XCircle className="h-3.5 w-3.5" aria-hidden="true" />}
                    {isCorrect ? 'Correct' : 'Review'}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm font-bold leading-snug text-foreground">{check.question}</p>
              <div className="mt-3 grid gap-2" role="group" aria-label={`Answer options for question ${check.id}`}>
                {displayed.options.map((option, index) => {
                  const isPicked = picked === index;
                  const showCorrect = answered && index === displayed.correctIndex;
                  const showWrong = answered && isPicked && !isCorrect;
                  return (
                    <button
                      key={`${check.id}-${option}`}
                      type="button"
                      disabled={answered}
                      onClick={() => setAnswers((prev) => ({ ...prev, [check.id]: index }))}
                      className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-xs font-semibold leading-relaxed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default ${
                        showCorrect
                          ? 'border-emerald-600/50 bg-emerald-500/10 text-foreground'
                          : showWrong
                            ? 'border-red-600/50 bg-red-500/10 text-foreground'
                            : answered
                              ? 'border-border text-muted-foreground opacity-70'
                              : 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-muted'
                      }`}
                    >
                      <span className="font-mono text-[10px] font-bold text-muted-foreground">{String.fromCharCode(65 + index)}</span>
                      <span className="min-w-0 flex-1">{option}</span>
                    </button>
                  );
                })}
              </div>
              {answered && (
                <p aria-live="polite" className="mt-3 rounded-xl border border-border bg-card px-3.5 py-3 text-sm leading-relaxed text-muted-foreground">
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
