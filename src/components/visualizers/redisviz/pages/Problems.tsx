'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  CheckSquare,
  HelpCircle,
  Lightbulb,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { REDIS_PROBLEMS } from '../data/problems';
import type { RedisStoreState } from '../lib/redisStore';
import { CommandConsole } from '../components/CommandConsole';

const DIFFICULTIES = ['All', 'Easy', 'Intermediate', 'Advanced', 'Expert'] as const;

export default function Problems() {
  const [selectedId, setSelectedId] = useState<string>(REDIS_PROBLEMS[0].id);
  const [filter, setFilter] = useState<(typeof DIFFICULTIES)[number]>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [solvedIds, setSolvedIds] = useState<Set<string>>(new Set());
  const [showHint, setShowHint] = useState(false);
  const [evalStatus, setEvalStatus] = useState<'idle' | 'passed' | 'failed'>('idle');
  const [evalFeedback, setEvalFeedback] = useState('');
  const [resetSignal, setResetSignal] = useState(0);
  const [snapshot, setSnapshot] = useState<{ state: RedisStoreState; now: number } | null>(null);
  const solverSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('redisviz_solved_problems');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) setSolvedIds(new Set(parsed));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persistSolved = (next: Set<string>) => {
    setSolvedIds(next);
    try {
      localStorage.setItem('redisviz_solved_problems', JSON.stringify([...next]));
    } catch {
      // Ignore storage errors
    }
  };

  const activeProblem = useMemo(
    () => REDIS_PROBLEMS.find((p) => p.id === selectedId) ?? REDIS_PROBLEMS[0],
    [selectedId],
  );

  const filteredProblems = REDIS_PROBLEMS.filter((p) => {
    const matchesDiff = filter === 'All' || p.difficulty === filter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    return matchesDiff && matchesSearch;
  });

  const selectProblem = (id: string) => {
    setSelectedId(id);
    setEvalStatus('idle');
    setEvalFeedback('');
    setShowHint(false);
    setResetSignal((v) => v + 1);
    solverSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCheck = () => {
    if (!snapshot) {
      setEvalStatus('failed');
      setEvalFeedback('Run at least one command in the console first, then check.');
      return;
    }
    const result = activeProblem.validate(snapshot.state, snapshot.now);
    if (result.valid) {
      setEvalStatus('passed');
      setEvalFeedback('Store state matches the goal. Nicely done.');
      if (!solvedIds.has(activeProblem.id)) {
        persistSolved(new Set([...solvedIds, activeProblem.id]));
        confetti({ particleCount: 120, spread: 75, origin: { y: 0.7 } });
      }
    } else {
      setEvalStatus('failed');
      setEvalFeedback(result.message ?? 'The final store state does not match the goal yet.');
    }
  };

  return (
    <div className="space-y-8 pb-24 max-w-7xl mx-auto px-4 sm:px-6 pt-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-border/80 bg-muted/30 text-muted-foreground font-mono text-xs">
          <CheckSquare className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" />
          <span>Hands-on command challenges · validated against live store state</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Redis Command Challenges
        </h1>
        <p className="text-sm text-muted-foreground max-w-3xl leading-relaxed">
          Each problem preloads a store setup in the console. Reach the goal state with real commands,
          then check — validation inspects the resulting keyspace, types, fields, scores, and TTLs.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-56">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search challenges..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-1 focus:ring-foreground transition-colors shadow-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setFilter(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === d
                  ? 'bg-foreground text-background font-semibold shadow-xs'
                  : 'border border-border bg-card hover:bg-muted/40 text-muted-foreground'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
        <span className="text-xs font-mono text-muted-foreground ml-auto">
          {solvedIds.size}/{REDIS_PROBLEMS.length} solved
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="space-y-2 max-h-[720px] overflow-y-auto pr-1">
          {filteredProblems.map((p) => {
            const isActive = p.id === selectedId;
            const isSolved = solvedIds.has(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectProblem(p.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors space-y-1.5 ${
                  isActive
                    ? 'border-rose-500/60 bg-rose-500/5'
                    : 'border-border bg-card hover:bg-muted/40'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-bold text-rose-700 dark:text-rose-400 uppercase">
                    {p.id}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-muted text-muted-foreground">
                    {p.difficulty}
                  </span>
                  {isSolved && <CheckCircle2 className="w-4 h-4 text-emerald-500 ml-auto shrink-0" />}
                </div>
                <div className="text-sm font-bold text-foreground leading-snug">{p.title}</div>
                <div className="text-[11px] text-muted-foreground">{p.category}</div>
              </button>
            );
          })}
          {filteredProblems.length === 0 && (
            <p className="text-sm text-muted-foreground py-8 text-center">No challenges match that filter.</p>
          )}
        </div>

        <div ref={solverSectionRef} className="space-y-4 min-w-0 scroll-mt-24">
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-foreground">{activeProblem.title}</h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-muted text-muted-foreground">
                {activeProblem.difficulty}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-muted/60 text-muted-foreground">
                {activeProblem.category}
              </span>
              <Link
                href={`/redisviz/problems/${activeProblem.id}`}
                className="ml-auto text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Standalone page ↗
              </Link>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">{activeProblem.description}</p>
            <div className="text-xs font-mono text-foreground bg-muted/30 border border-border rounded-lg px-3 py-2">
              Goal: {activeProblem.expectedOutput}
            </div>
            {activeProblem.setup.length > 0 && (
              <div className="text-xs text-muted-foreground">
                <span className="font-bold text-foreground">Preloaded setup:</span>{' '}
                <span className="font-mono">{activeProblem.setup.join('  ·  ')}</span>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              >
                <Lightbulb className="w-3.5 h-3.5" /> {showHint ? 'Hide hint' : 'Show hint'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEvalStatus('idle');
                  setEvalFeedback('');
                  setResetSignal((v) => v + 1);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset store
              </button>
              <button
                type="button"
                onClick={handleCheck}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors ml-auto"
              >
                <Play className="w-3.5 h-3.5" /> Check solution
              </button>
            </div>
            {showHint && (
              <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
                <HelpCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{activeProblem.hint}</span>
              </div>
            )}
            {evalStatus === 'passed' && (
              <div className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-500/5 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span><span className="font-bold">Passed. </span>{evalFeedback}</span>
              </div>
            )}
            {evalStatus === 'failed' && (
              <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span><span className="font-bold">Not yet. </span>{evalFeedback}</span>
              </div>
            )}
          </div>

          <CommandConsole
            initialCommands={activeProblem.setup}
            resetSignal={resetSignal}
            onStateChange={(state, now) => setSnapshot({ state, now })}
            placeholder="Type the command(s) to reach the goal, then Check solution"
          />

          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <Sparkles className="w-3.5 h-3.5 text-rose-500" />
            <AlertCircle className="w-3.5 h-3.5 hidden" />
            <span>
              Stuck? Hint first — validation only inspects final store state, TTLs, and scores, never your command history.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
