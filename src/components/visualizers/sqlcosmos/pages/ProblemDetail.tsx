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
import { SQL_PROBLEMS, type SqlProblem } from '../data/problems';
import { evaluateSql, TABLES, type SqlResult } from '../lib/sqlSubsetEvaluator';

const STORAGE_KEY = 'sqlcosmos_solved_problems';

export default function ProblemDetail({ problemId }: { problemId: string }) {
  const problem = useMemo(
    () => SQL_PROBLEMS.find((item) => item.id === problemId),
    [problemId],
  );
  if (!problem) {
    notFound();
  }
  const index = SQL_PROBLEMS.findIndex((item) => item.id === problem.id);
  return (
    <ProblemDetailContent
      problem={problem}
      prev={index > 0 ? SQL_PROBLEMS[index - 1] : null}
      next={index < SQL_PROBLEMS.length - 1 ? SQL_PROBLEMS[index + 1] : null}
    />
  );
}

function ProblemDetailContent({
  problem,
  prev,
  next,
}: {
  problem: SqlProblem;
  prev: SqlProblem | null;
  next: SqlProblem | null;
}) {
  const [query, setQuery] = useState(problem.initialSql);
  const [result, setResult] = useState<SqlResult | null>(null);
  const [status, setStatus] = useState<'idle' | 'passed' | 'failed'>('idle');
  const [feedback, setFeedback] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setQuery(problem.initialSql);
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
  }, [problem.id, problem.initialSql]);

  const solved = solvedIds.includes(problem.id);

  const evaluate = () => {
    const res = evaluateSql(query);
    setResult(res);
    if (res.status === 'unsupported') {
      setStatus('failed');
      setFeedback(res.note || 'This query uses syntax outside the in-memory evaluator.');
      return;
    }
    if (problem.validate(res.rows, res.columns)) {
      setStatus('passed');
      setFeedback('All validation assertions passed for this challenge.');
      const nextIds = solvedIds.includes(problem.id) ? solvedIds : [...solvedIds, problem.id];
      setSolvedIds(nextIds);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextIds));
      } catch {
        // Ignore storage errors.
      }
    } else {
      setStatus('failed');
      setFeedback(
        `Returned ${res.rows.length} row(s), but the columns/rows do not satisfy the challenge yet. Re-check the WHERE clause, joins, grouping, or ordering.`,
      );
    }
  };

  const reset = () => {
    setQuery(problem.initialSql);
    setResult(null);
    setStatus('idle');
    setFeedback('');
  };

  const schemaTables = Object.entries(TABLES)
    .filter(([name]) => problem.tablesUsed.includes(name))
    .map(([name, table]) => ({ name, columns: table.columns }));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pb-20 pt-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/sqlcosmos/problems"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All SQL problems
        </Link>
        <div className="flex items-center gap-2">
          <span className="sql-stamp-chip rounded-md px-2.5 py-1 text-[10px] font-bold">
            {problem.id}
          </span>
          <span className="sql-brass-chip rounded-md px-2.5 py-1 text-[10px] font-bold">
            {problem.difficulty}
          </span>
          <span className="sql-archive-stamp rounded-md">
            {problem.category}
          </span>
        </div>
      </div>

      <header className="sql-ledger-shell rounded-2xl p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="sql-stamp-chip rounded-md px-2 py-0.5 text-[10px] font-bold">
            SQL practice ledger
          </span>
          <span className="font-mono text-[11px] text-muted-foreground">
            {hydrated ? `${solvedIds.length}/${SQL_PROBLEMS.length} solved locally` : 'Loading local progress...'}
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
          <strong className="text-foreground">Expected output:</strong> {problem.expectedOutputSummary}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="sql-ledger-shell min-w-0 space-y-4 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Write the query</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary"
              >
                <Lightbulb className="h-3.5 w-3.5 text-[var(--sql-brass)]" />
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
            <span className="sr-only">SQL query for {problem.title}</span>
            <textarea
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              spellCheck={false}
              rows={6}
              className="w-full resize-y rounded-xl border border-border bg-background p-4 font-mono text-sm leading-relaxed text-foreground focus:border-primary focus:outline-none"
            />
          </label>

          {showHint && (
            <p className="rounded-xl border border-[var(--sql-stamp-line)] bg-[var(--sql-stamp-soft)] p-3 text-xs leading-relaxed text-foreground">
              <strong className="text-[var(--sql-stamp)]">Hint:</strong> {problem.hint}
            </p>
          )}
          {showSolution && (
            <div className="sql-query-panel overflow-x-auto rounded-xl p-4 text-xs leading-relaxed text-foreground">
              <div className="mb-2 font-sans text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                Reference solution
              </div>
              <code>{problem.solutionSql}</code>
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

          {result && result.status !== 'unsupported' && (
            <div className="overflow-hidden rounded-xl border border-border">
              <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                <span>Result set</span>
                <span className="font-mono">{result.rows.length} row(s)</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border bg-background/60">
                      {result.columns.map((column) => (
                        <th key={column} className="px-3 py-2 font-mono font-bold text-foreground">
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row, rowIndex) => (
                      <tr key={rowIndex} className="border-b border-border/60 last:border-0">
                        {result.columns.map((column) => (
                          <td key={column} className="px-3 py-2 font-mono text-muted-foreground">
                            {String(row[column] ?? 'NULL')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        <aside className="space-y-5">
          <section className="sql-ledger-shell rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[var(--sql-stamp)]" />
              <h2 className="text-base font-bold">Tables in scope</h2>
            </div>
            <div className="mt-3 space-y-3">
              {schemaTables.map((table) => (
                <div key={table.name} className="rounded-xl border border-border bg-background/50 p-3">
                  <p className="font-mono text-xs font-bold text-foreground">{table.name}</p>
                  <p className="mt-1 font-mono text-[10px] leading-relaxed text-muted-foreground">
                    {table.columns.join(' · ')}
                  </p>
                </div>
              ))}
              {schemaTables.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  This challenge references: {problem.tablesUsed.join(', ')}
                </p>
              )}
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {prev ? (
              <Link
                href={`/sqlcosmos/problems/${prev.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:border-primary"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Previous
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link
                href={`/sqlcosmos/problems/${next.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:border-primary"
              >
                Next <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
