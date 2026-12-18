'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
  Lightbulb,
  Check,
  Eye,
  Code2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import clsx from 'clsx';
import { cssProblems, type CssProblem } from '../data/problems';
import { BASE } from '../constants';

interface ProblemSolverProps {
  problemId: string | number;
}

function difficultyBadgeClass(diff: CssProblem['difficulty']) {
  switch (diff) {
    case 'Easy':
      return 'text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 border-emerald-600/30';
    case 'Medium':
      return 'text-amber-800 dark:text-amber-300 bg-amber-500/10 border-amber-600/30';
    case 'Hard':
      return 'text-red-800 dark:text-red-300 bg-red-500/10 border-red-600/30';
    default:
      return 'text-muted-foreground bg-muted border-border';
  }
}

export default function ProblemSolver({ problemId }: ProblemSolverProps) {
  const idNumber = Number(problemId);
  const problem = cssProblems.find((item) => item.id === idNumber);

  const [code, setCode] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [testResults, setTestResults] = useState<Record<string, boolean>>({});
  const [hasEvaluated, setHasEvaluated] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (!problem) return;
    setCode(problem.initialCode || '');
    setShowHint(false);
    setShowSolution(false);
    setHasEvaluated(false);
    setIsSuccess(false);
    const initialResults: Record<string, boolean> = {};
    problem.testCases.forEach((test) => {
      initialResults[test.id] = test.check(problem.initialCode || '');
    });
    setTestResults(initialResults);
  }, [problem]);

  const previewHtml = useMemo(() => {
    if (!problem) return '';
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>CSS challenge preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: #ffffff;
      color: #0f172a;
      min-height: 100vh;
    }
    ${code}
  </style>
</head>
<body>
  ${problem.targetHtml}
</body>
</html>`;
  }, [code, problem]);

  if (!problem) {
    return (
      <div className="mx-auto max-w-xl space-y-4 py-20 text-center">
        <h1 className="text-3xl font-bold text-foreground">Challenge not found</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The requested CSS challenge does not exist (ID: {problemId}).
        </p>
        <Link
          href={`${BASE}/problems`}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Problem Arena
        </Link>
      </div>
    );
  }

  const runEvaluation = () => {
    setHasEvaluated(true);
    const results: Record<string, boolean> = {};
    let allPassed = true;

    problem.testCases.forEach((test) => {
      const passed = test.check(code);
      results[test.id] = passed;
      if (!passed) allPassed = false;
    });

    setTestResults(results);
    setIsSuccess(allPassed);

    if (allPassed) {
      try {
        const stored = localStorage.getItem('cscosmos_solved_css_problems');
        const parsed = stored ? (JSON.parse(stored) as unknown) : [];
        const solvedList: number[] = Array.isArray(parsed)
          ? parsed.filter((id): id is number => typeof id === 'number')
          : [];
        if (!solvedList.includes(problem.id)) {
          solvedList.push(problem.id);
          localStorage.setItem('cscosmos_solved_css_problems', JSON.stringify(solvedList));
        }
      } catch {
        // Ignore unavailable storage; the challenge still works for this session.
      }

      const reduceMotion =
        typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduceMotion) {
        confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
      }
    }
  };

  const resetCode = () => {
    setCode(problem.initialCode);
    setHasEvaluated(false);
    setIsSuccess(false);
  };

  const prevProblem = cssProblems.find((item) => item.id === problem.id - 1);
  const nextProblem = cssProblems.find((item) => item.id === problem.id + 1);
  const passedCount = problem.testCases.filter((test) => testResults[test.id]).length;

  return (
    <div className="mx-auto max-w-7xl space-y-5 py-3 pb-16">
      <div className="flex flex-col gap-3 border-b border-border pb-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Link
            href={`${BASE}/problems`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All Challenges</span>
          </Link>

          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-muted-foreground">
              #{String(problem.id).padStart(2, '0')}
            </span>
            <h1 className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
              {problem.title}
            </h1>
            <span className={clsx('rounded-full border px-2.5 py-0.5 text-[11px] font-bold', difficultyBadgeClass(problem.difficulty))}>
              {problem.difficulty}
            </span>
            <span className="text-xs font-semibold text-muted-foreground">Category: {problem.category}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {prevProblem && (
            <Link
              href={`${BASE}/problems/${prevProblem.id}`}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label={`Previous challenge: ${prevProblem.title}`}
              title="Previous challenge"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Prev</span>
            </Link>
          )}
          {nextProblem && (
            <Link
              href={`${BASE}/problems/${nextProblem.id}`}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label={`Next challenge: ${nextProblem.title}`}
              title="Next challenge"
            >
              <span className="hidden sm:inline">Next</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
          <button
            type="button"
            onClick={resetCode}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            title="Reset code to the starter state"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={runEvaluation}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Run Tests</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <section aria-labelledby="challenge-brief-heading" className="space-y-4 rounded-2xl border border-border bg-card p-5">
            <div className="space-y-1.5">
              <h2 id="challenge-brief-heading" className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
                Challenge brief
              </h2>
              <p className="text-[15px] font-medium leading-relaxed text-foreground">{problem.description}</p>
            </div>

            <div className="space-y-1.5">
              <span className="block font-mono text-[11px] font-semibold text-muted-foreground">Target HTML in preview:</span>
              <pre
                tabIndex={0}
                className="overflow-x-auto rounded-xl border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <code>{problem.targetHtml}</code>
              </pre>
            </div>

            <div className="space-y-2 border-t border-border pt-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-foreground">Verification criteria</h2>
                {hasEvaluated && (
                  <span className="font-mono text-xs font-bold text-muted-foreground">{passedCount}/{problem.testCases.length} passed</span>
                )}
              </div>
              <ul className="space-y-1.5">
                {problem.testCases.map((test) => {
                  const passed = testResults[test.id];
                  return (
                    <li
                      key={test.id}
                      className={clsx(
                        'flex items-center gap-2 rounded-xl border p-2.5 font-mono text-xs transition-colors',
                        hasEvaluated
                          ? passed
                            ? 'border-emerald-600/30 bg-emerald-500/10 font-semibold text-emerald-800 dark:text-emerald-300'
                            : 'border-red-600/30 bg-red-500/10 text-red-800 dark:text-red-300'
                          : 'border-border bg-muted/30 text-muted-foreground',
                      )}
                    >
                      {hasEvaluated ? (
                        passed ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
                        )
                      ) : (
                        <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-muted-foreground/50" aria-hidden="true" />
                      )}
                      <span>{test.description}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {hasEvaluated && (
              <div
                role="status"
                aria-live="polite"
                className={clsx(
                  'flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm',
                  isSuccess
                    ? 'border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                    : 'border-amber-600/30 bg-amber-500/10 text-amber-900 dark:text-amber-200',
                )}
              >
                <div className="flex items-start gap-2 font-semibold leading-relaxed">
                  {isSuccess ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isSuccess
                      ? 'Challenge complete — all criteria passed.'
                      : 'Not quite yet. Check which criteria failed, adjust your CSS, and run the tests again.'}
                  </span>
                </div>
                {isSuccess && nextProblem && (
                  <Link
                    href={`${BASE}/problems/${nextProblem.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Next challenge
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            )}
          </section>

          <div className="overflow-hidden rounded-2xl border border-slate-700 bg-[#1e1e1e] text-slate-100">
            <div className="flex h-10 items-center justify-between border-b border-slate-700 bg-[#18181b] px-4 text-xs font-mono">
              <span className="flex items-center gap-2 font-bold text-slate-200">
                <Code2 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                styles.css
              </span>
              <span className="text-slate-300">CSS editor</span>
            </div>
            <label htmlFor="css-challenge-editor" className="sr-only">
              CSS code for {problem.title}
            </label>
            <textarea
              id="css-challenge-editor"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              aria-describedby="css-challenge-editor-hint"
              className="block h-[280px] w-full resize-y border-0 bg-[#1e1e1e] p-4 font-mono text-[13px] leading-relaxed text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-300 sm:h-[320px]"
            />
            <p id="css-challenge-editor-hint" className="border-t border-slate-800 px-4 py-2 text-xs leading-relaxed text-slate-300">
              Press Run Tests to check your CSS. The preview on the right updates as you type.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setShowHint((open) => !open)}
                aria-expanded={showHint}
                aria-controls="challenge-hint"
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 font-mono font-semibold text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Lightbulb className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                <span>{showHint ? 'Hide Hint' : 'Need a Hint?'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSolution((open) => !open)}
                aria-expanded={showSolution}
                aria-controls="challenge-solution"
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 font-mono font-semibold text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Eye className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                <span>{showSolution ? 'Hide Solution' : 'Reveal Solution'}</span>
              </button>
            </div>

            {showHint && (
              <div id="challenge-hint" className="space-y-1 rounded-xl border border-amber-600/30 bg-amber-500/10 p-3.5 text-sm text-amber-900 dark:text-amber-200">
                <span className="block font-mono text-[10px] font-bold uppercase tracking-wider">Hint</span>
                <p className="leading-relaxed">{problem.hint}</p>
              </div>
            )}

            {showSolution && (
              <div id="challenge-solution" className="space-y-2 rounded-xl border border-border bg-card p-3.5 text-xs">
                <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Working solution</span>
                <pre
                  tabIndex={0}
                  className="overflow-x-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <code>{problem.solution}</code>
                </pre>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-6 lg:sticky lg:top-24">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex h-10 items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 text-xs">
              <span className="flex items-center gap-2 font-mono font-semibold text-foreground">
                <Eye className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Live preview
              </span>
              <span className="rounded-full border border-border bg-card px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                Sandboxed preview
              </span>
            </div>
            <div className="h-[420px] bg-white sm:h-[520px]">
              <iframe
                title="Live preview of your CSS challenge"
                srcDoc={previewHtml}
                className="h-full w-full border-0"
                sandbox="allow-scripts"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
