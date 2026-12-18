'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { REDIS_PROBLEMS, type RedisProblem } from '../data/problems';
import type { RedisStoreState } from '../lib/redisStore';
import { CommandConsole } from '../components/CommandConsole';

const STORAGE_KEY = 'redisviz_solved_problems';

export default function ProblemDetail({ problemId }: { problemId: string }) {
  const problem = useMemo(
    () => REDIS_PROBLEMS.find((item) => item.id === problemId),
    [problemId],
  );
  if (!problem) {
    notFound();
  }
  const index = REDIS_PROBLEMS.findIndex((item) => item.id === problem.id);
  return (
    <ProblemDetailContent
      problem={problem}
      prev={index > 0 ? REDIS_PROBLEMS[index - 1] : null}
      next={index < REDIS_PROBLEMS.length - 1 ? REDIS_PROBLEMS[index + 1] : null}
    />
  );
}

function ProblemDetailContent({
  problem,
  prev,
  next,
}: {
  problem: RedisProblem;
  prev: RedisProblem | null;
  next: RedisProblem | null;
}) {
  const [snapshot, setSnapshot] = useState<{ state: RedisStoreState; now: number } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [status, setStatus] = useState<'idle' | 'passed' | 'failed'>('idle');
  const [feedback, setFeedback] = useState('');
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setSnapshot(null);
    setShowHint(false);
    setShowSolution(false);
    setStatus('idle');
    setFeedback('');
    setResetSignal((value) => value + 1);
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
  }, [problem.id]);

  const solved = solvedIds.includes(problem.id);

  const check = () => {
    if (!snapshot) {
      setStatus('failed');
      setFeedback('Run at least one command in the console first, then check.');
      return;
    }
    const result = problem.validate(snapshot.state, snapshot.now);
    if (result.valid) {
      setStatus('passed');
      setFeedback('Store state matches the challenge goal.');
      const nextIds = solvedIds.includes(problem.id) ? solvedIds : [...solvedIds, problem.id];
      setSolvedIds(nextIds);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextIds));
      } catch {
        // Ignore storage errors.
      }
    } else {
      setStatus('failed');
      setFeedback(result.message || 'The current keyspace does not match the goal yet.');
    }
  };

  const resetStore = () => {
    setStatus('idle');
    setFeedback('');
    setSnapshot(null);
    setResetSignal((value) => value + 1);
  };

  return (
    <div className="redis-signal-grid min-h-screen">
      <div className="mx-auto max-w-6xl space-y-6 px-4 pb-20 pt-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/redisviz/problems"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Redis challenges
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="redis-red-chip rounded-full px-2.5 py-1 text-[10px] font-bold">
              {problem.id}
            </span>
            <span className="redis-amber-chip rounded-full px-2.5 py-1 text-[10px] font-bold">
              {problem.difficulty}
            </span>
            <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[10px] text-muted-foreground">
              {problem.category}
            </span>
          </div>
        </div>

        <header className="redis-signal-panel rounded-3xl p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="redis-red-chip rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
              Redis command signal
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">
              {hydrated ? `${solvedIds.length}/${REDIS_PROBLEMS.length} solved locally` : 'Loading local progress...'}
            </span>
            {solved && (
              <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" /> Solved
              </span>
            )}
          </div>
          <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{problem.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{problem.description}</p>
          <div className="mt-3 rounded-xl border border-border bg-background/60 px-3 py-2 font-mono text-xs text-foreground">
            Goal: {problem.expectedOutput}
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <section className="min-w-0 space-y-4">
            <div className="redis-signal-panel rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((value) => !value)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  <Lightbulb className="h-3.5 w-3.5 text-[var(--signal-amber)]" />
                  {showHint ? 'Hide hint' : 'Show hint'}
                </button>
                <button
                  type="button"
                  onClick={resetStore}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset store
                </button>
                <button
                  type="button"
                  onClick={check}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-[var(--signal-red-fill)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Play className="h-3.5 w-3.5" /> Check solution
                </button>
              </div>

              {problem.setup.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground">Preloaded setup:</strong>{' '}
                  <span className="font-mono">{problem.setup.join('  ·  ')}</span>
                </p>
              )}
              {showHint && (
                <p className="rounded-xl border border-[var(--signal-amber-line)] bg-[var(--signal-amber-soft)] p-3 text-xs leading-relaxed text-foreground">
                  <strong className="text-[var(--signal-amber)]">Hint:</strong> {problem.hint}
                </p>
              )}
              {showSolution && (
                <div className="redis-signal-console overflow-x-auto rounded-xl p-4 text-xs leading-relaxed">
                  <div className="mb-2 font-sans text-[10px] font-bold uppercase tracking-widest opacity-70">
                    Reference commands
                  </div>
                  <code>{problem.solution}</code>
                </div>
              )}
              {status !== 'idle' && (
                <div
                  role="status"
                  className={`flex items-start gap-2 rounded-xl border p-3.5 text-sm ${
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
            </div>

            <CommandConsole
              initialCommands={problem.setup}
              resetSignal={resetSignal}
              onStateChange={(state, now) => setSnapshot({ state, now })}
              placeholder="Type the command(s) to reach the goal, then Check solution"
            />
          </section>

          <aside className="space-y-5">
            <section className="redis-signal-panel rounded-2xl p-5 space-y-3">
              <h2 className="text-base font-bold">Challenge details</h2>
              <dl className="space-y-2 text-xs">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Category
                  </dt>
                  <dd className="mt-0.5 text-foreground">{problem.category}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Difficulty
                  </dt>
                  <dd className="mt-0.5 text-foreground">{problem.difficulty}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Expected state
                  </dt>
                  <dd className="mt-0.5 leading-relaxed text-foreground">{problem.expectedOutput}</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => setShowSolution((value) => !value)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                {showSolution ? 'Hide reference commands' : 'Show reference commands'}
              </button>
            </section>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {prev ? (
                <Link
                  href={`/redisviz/problems/${prev.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:border-[var(--signal-red)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Previous
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link
                  href={`/redisviz/problems/${next.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:border-[var(--signal-red)]"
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
