'use client';

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { prepareJsvizQuestions } from '../../lib/quiz';

export interface JsvizQuizOption {
  letter?: string;
  label?: string;
  text?: string;
  correct?: boolean;
  why?: string;
  explanation?: string;
}

export interface JsvizQuizQuestion {
  id?: string;
  category?: string;
  title?: string;
  question?: string;
  code?: string;
  options?: JsvizQuizOption[];
}

function cleanWhy(value: string | undefined): string {
  return (value || '').replace(/^(Correct!?|Incorrect\.?|Incorrect\s*[-—:])[\s—:-]*/i, '').trim();
}

export function JsvizLessonChecks({
  topicId,
  questions,
  onCompleteChange,
}: {
  topicId: string;
  questions: JsvizQuizQuestion[];
  onCompleteChange?: (allCorrect: boolean) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    setAnswers({});
  }, [topicId]);

  const preparedQuestions = useMemo(
    () => prepareJsvizQuestions(questions, topicId),
    [questions, topicId],
  );

  const answeredCount = preparedQuestions.filter((question) => answers[question.key] !== undefined).length;
  const correctCount = preparedQuestions.filter((question) => {
    const picked = answers[question.key];
    if (picked === undefined) return false;
    return question.options[picked]?.correct === true;
  }).length;
  const allCorrect = preparedQuestions.length > 0 && answeredCount === preparedQuestions.length && correctCount === preparedQuestions.length;

  useEffect(() => {
    onCompleteChange?.(allCorrect);
  }, [allCorrect, onCompleteChange]);

  if (preparedQuestions.length === 0) return null;

  return (
    <section aria-labelledby="jsviz-checks-heading" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Quick check
          </p>
          <h2 id="jsviz-checks-heading" className="mt-1 text-xl font-bold tracking-tight text-foreground">
            Check your understanding
          </h2>
          <p className="mt-1 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
            Answer all {preparedQuestions.length} questions correctly to unlock “Mark concept complete”. A wrong answer explains why and can be retried.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-muted-foreground">
            {correctCount}/{preparedQuestions.length} correct
          </span>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={() => setAnswers({})}
              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-bold text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset quiz
            </button>
          )}
        </div>
      </div>

      <ol className="mt-5 space-y-4">
        {preparedQuestions.map((question, questionIndex) => {
          const key = question.key;
          const picked = answers[key];
          const answered = picked !== undefined;
          const selectedOption = answered ? question.options[picked] : undefined;
          const isCorrect = selectedOption?.correct === true;
          const prompt = question.prompt;
          const options = question.options;
          return (
            <li key={key} className="rounded-xl border border-border bg-muted/20 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Question {questionIndex + 1} of {preparedQuestions.length}
                  {question.category ? ` · ${question.category}` : ''}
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

              <p className="mt-2 text-sm font-bold leading-snug text-foreground sm:text-[15px]">{prompt}</p>
              {question.code && (
                <pre
                  tabIndex={0}
                  className="mt-2.5 overflow-x-auto rounded-lg border border-border bg-background p-3 font-mono text-xs leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <code>{question.code}</code>
                </pre>
              )}

              <div className="mt-3 grid gap-2" role="group" aria-label={`Answer options for question ${questionIndex + 1}`}>
                {options.map((option, optionIndex) => {
                  const isPicked = picked === optionIndex;
                  const showCorrect = answered && option.correct === true;
                  const showWrong = answered && isPicked && option.correct !== true;
                  const letter = option.letter || String.fromCharCode(65 + optionIndex);
                  return (
                    <button
                      key={`${key}-${letter}-${optionIndex}`}
                      type="button"
                      disabled={answered}
                      onClick={() => setAnswers((prev) => ({ ...prev, [key]: optionIndex }))}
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
                      <span className="font-mono text-[11px] font-bold text-muted-foreground">{letter}</span>
                      <span className="min-w-0 flex-1">{option.label || option.text || `Option ${optionIndex + 1}`}</span>
                    </button>
                  );
                })}
              </div>

              {answered && (
                <div
                  aria-live="polite"
                  className="mt-3 rounded-xl border border-border bg-card px-3.5 py-3 text-sm leading-relaxed text-muted-foreground"
                >
                  <p>
                    <strong className="text-foreground">{isCorrect ? 'Correct. ' : 'Not quite. '}</strong>
                    {cleanWhy(selectedOption?.why || selectedOption?.explanation) ||
                      (isCorrect
                        ? 'That matches the ECMAScript behavior for this scenario.'
                        : 'Review the relevant section above and try again.')}
                  </p>
                  {!isCorrect && (
                    <button
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => {
                          const next = { ...prev };
                          delete next[key];
                          return next;
                        })
                      }
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-bold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Try this question again
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
