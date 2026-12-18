'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Database,
  Lightbulb,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { MONGO_PROBLEMS, type MongoProblem } from '../data/problems';
import {
  executeMqlQuery,
  MOCK_COLLECTIONS,
  type MongoExecutionResult,
} from '../lib/mongoSubsetEvaluator';

const STORAGE_KEY = 'mongocosmos_solved_problems';

export default function ProblemDetail({ problemId }: { problemId: string }) {
  const problem = useMemo(
    () => MONGO_PROBLEMS.find((item) => item.id === problemId),
    [problemId],
  );
  if (!problem) {
    notFound();
  }
  const index = MONGO_PROBLEMS.findIndex((item) => item.id === problem.id);
  return (
    <ProblemDetailContent
      problem={problem}
      prev={index > 0 ? MONGO_PROBLEMS[index - 1] : null}
      next={index < MONGO_PROBLEMS.length - 1 ? MONGO_PROBLEMS[index + 1] : null}
    />
  );
}

function ProblemDetailContent({
  problem,
  prev,
  next,
}: {
  problem: MongoProblem;
  prev: MongoProblem | null;
  next: MongoProblem | null;
}) {
  const [code, setCode] = useState(problem.initialCode);
  const [result, setResult] = useState<MongoExecutionResult | null>(null);
  const [status, setStatus] = useState<'idle' | 'passed' | 'failed'>('idle');
  const [feedback, setFeedback] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setCode(problem.initialCode);
    setResult(null);
    setStatus('idle');
    setFeedback('');
    setShowHint(false);
    setShowSolution(false);
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSolvedIds(parsed.filter((item): item is string => typeof item === 'string'));
        }
      }
    } catch {
      // Ignore storage errors.
    } finally {
      setHydrated(true);
    }
  }, [problem.id, problem.initialCode]);

  const solved = solvedIds.includes(problem.id);
  const collectionDocs = MOCK_COLLECTIONS[problem.targetCollection] || [];

  const evaluate = () => {
    try {
      const res = executeMqlQuery(code, MOCK_COLLECTIONS);
      setResult(res);
      const validation = problem.validate(res.documents, code);
      if (validation.valid) {
        setStatus('passed');
        setFeedback(`Validation passed — ${res.count} matching document(s) returned.`);
        const nextIds = solvedIds.includes(problem.id) ? solvedIds : [...solvedIds, problem.id];
        setSolvedIds(nextIds);
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextIds));
        } catch {
          // Ignore storage errors.
        }
      } else {
        setStatus('failed');
        setFeedback(validation.message || 'The returned documents do not satisfy the goal yet.');
      }
    } catch (error) {
      setResult(null);
      setStatus('failed');
      setFeedback(error instanceof Error ? error.message : 'Invalid MQL query syntax.');
    }
  };

  const reset = () => {
    setCode(problem.initialCode);
    setResult(null);
    setStatus('idle');
    setFeedback('');
  };

  return (
    <div className="atlas-grid-paper min-h-screen">
      <div className="mx-auto max-w-6xl space-y-6 px-4 pb-20 pt-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/mongocosmos/problems"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All MQL problems
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="atlas-leaf-chip rounded-full px-2.5 py-1 text-[10px] font-bold">
              {problem.id}
            </span>
            <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[10px] text-muted-foreground">
              {problem.difficulty} · {problem.category}
            </span>
          </div>
        </div>

        <header className="atlas-sheet rounded-2xl p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="atlas-leaf-chip rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
              Document atlas field drill
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">
              {hydrated ? `${solvedIds.length}/${MONGO_PROBLEMS.length} solved locally` : 'Loading local progress...'}
            </span>
            {solved && (
              <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" /> Solved
              </span>
            )}
          </div>
          <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{problem.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{problem.description}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            <strong className="text-foreground">Expected criteria:</strong> {problem.expectedOutput}
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <section className="atlas-sheet min-w-0 space-y-4 rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Write the MQL query</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary"
                >
                  <Lightbulb className="h-3.5 w-3.5 text-primary" />
                  {showHint ? 'Hide hint' : 'Show hint'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSolution((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary"
                >
                  {showSolution ? 'Hide solution' : 'Show solution'}
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="sr-only">MQL query for {problem.title}</span>
              <textarea
                value={code}
                onChange={(event) => setCode(event.target.value)}
                spellCheck={false}
                rows={5}
                className="w-full resize-y rounded-xl border border-border bg-background p-4 font-mono text-sm leading-relaxed text-foreground focus:border-primary focus:outline-none"
              />
            </label>

            {showHint && (
              <p className="rounded-xl border border-[var(--atlas-leaf-line)] bg-[var(--atlas-leaf-tint)] p-3 text-xs leading-relaxed text-foreground">
                <strong className="text-primary">Hint:</strong> {problem.hint}
              </p>
            )}
            {showSolution && (
              <div className="atlas-code overflow-x-auto rounded-xl p-4 text-xs leading-relaxed text-foreground">
                <div className="mb-2 font-sans text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Reference query
                </div>
                <code>{problem.solution}</code>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={evaluate}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <Play className="h-4 w-4" /> Evaluate challenge
              </button>
              {solved && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Progress saved in this browser
                </span>
              )}
            </div>

            {status !== 'idle' && (
              <div
                role="status"
                className={`flex items-start gap-2 rounded-xl border p-4 text-sm ${
                  status === 'passed'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-foreground'
                    : 'border-rose-500/40 bg-rose-500/10 text-foreground'
                }`}
              >
                {status === 'passed' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
                <span>{feedback}</span>
              </div>
            )}

            {result && result.documents.length > 0 && (
              <div className="overflow-hidden rounded-xl border border-border">
                <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  <span>Returned documents</span>
                  <span className="font-mono">{result.count} doc(s)</span>
                </div>
                <pre tabIndex={0} className="max-h-72 overflow-auto bg-background p-4 font-mono text-xs leading-relaxed text-foreground">
                  {JSON.stringify(result.documents, null, 2)}
                </pre>
              </div>
            )}
          </section>

          <aside className="space-y-5">
            <section className="atlas-sheet rounded-2xl p-5">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" />
                <h2 className="text-base font-bold">Target collection</h2>
              </div>
              <p className="mt-2 font-mono text-xs text-foreground">
                db.{problem.targetCollection}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {collectionDocs.length} in-memory documents
              </p>
              <pre tabIndex={0} className="atlas-code mt-3 max-h-56 overflow-auto rounded-xl p-3 text-[11px] leading-relaxed text-muted-foreground">
                {JSON.stringify(collectionDocs.slice(0, 2), null, 2)}
              </pre>
            </section>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {prev ? (
                <Link
                  href={`/mongocosmos/problems/${prev.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:border-primary"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Previous
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link
                  href={`/mongocosmos/problems/${next.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:border-primary"
                >
                  Next <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
