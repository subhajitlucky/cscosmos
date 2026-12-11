'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Search, Target } from 'lucide-react';
import { digitalProblems, type DigitalProblemDifficulty } from '../data/problems';
import { getDigitalChapter } from '../data/curriculum';
import { useDigitalProgress } from '../lib/progress';
import { useDigitalBasePath } from '../components/DigitalShell';

const DIFFICULTIES: (DigitalProblemDifficulty | 'All')[] = ['All', 'Easy', 'Medium', 'Hard'];

export function Problems() {
  const basePath = useDigitalBasePath();
  const { progress } = useDigitalProgress();
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<DigitalProblemDifficulty | 'All'>('All');

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return digitalProblems.filter((problem) => {
      const matchesDifficulty = difficulty === 'All' || problem.difficulty === difficulty;
      const chapter = getDigitalChapter(problem.chapterId);
      const matchesTerm =
        term.length === 0 ||
        problem.title.toLowerCase().includes(term) ||
        problem.prompt.toLowerCase().includes(term) ||
        (chapter?.title.toLowerCase().includes(term) ?? false);
      return matchesDifficulty && matchesTerm;
    });
  }, [difficulty, query]);

  const solved = progress.solvedProblems.length;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div
        className="mb-8 flex flex-col gap-4 border-b pb-6 md:flex-row md:items-end md:justify-between"
        style={{ borderColor: 'var(--dl-border)' }}
      >
        <div className="space-y-3">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
            style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-accent)', backgroundColor: 'var(--dl-accent-soft)' }}
          >
            <Target className="h-3.5 w-3.5" />
            Practice arena
          </div>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl" style={{ color: 'var(--dl-text)' }}>
            Reason about the circuit
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--dl-muted)' }}>
            Gate outputs, carry chains, map groupings, clock edges. Read the scenario, commit to an
            answer, then check the explanation — every drill is hand-verified against the lab primitives.
          </p>
        </div>

        <div className="rounded-xl border p-3 text-center" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em]" style={{ color: 'var(--dl-muted)' }}>
            solved
          </div>
          <div className="font-mono text-2xl font-black" style={{ color: 'var(--dl-primary)' }}>
            {solved} / {digitalProblems.length}
          </div>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--dl-muted)' }} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search drills or lessons..."
            className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[var(--dl-primary)]"
            style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)', color: 'var(--dl-text)' }}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDifficulty(d)}
              className="rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={
                difficulty === d
                  ? { borderColor: 'var(--dl-primary)', backgroundColor: 'var(--dl-primary-soft)', color: 'var(--dl-primary)' }
                  : { borderColor: 'var(--dl-border)', color: 'var(--dl-muted)' }
              }
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {filtered.map((problem) => {
          const chapter = getDigitalChapter(problem.chapterId);
          const isSolved = progress.solvedProblems.includes(problem.id);
          return (
            <Link
              key={problem.id}
              href={`${basePath}/problems/${problem.id}`}
              className="group flex items-center gap-3 rounded-xl border p-3.5 transition-colors hover:bg-[var(--dl-primary-soft)]"
              style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-black"
                style={{ borderColor: 'var(--dl-primary)', color: 'var(--dl-primary)', backgroundColor: 'var(--dl-primary-soft)' }}
              >
                {problem.number.toString().padStart(2, '0')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--dl-text)' }}>
                  {problem.title}
                  {isSolved && <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--dl-ok)' }} />}
                </span>
                <span className="mt-0.5 line-clamp-1 block text-xs" style={{ color: 'var(--dl-muted)' }}>
                  {problem.prompt}
                </span>
                <span className="mt-1 block font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--dl-muted)' }}>
                  {chapter?.title} · {problem.difficulty} · {problem.type}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--dl-primary)' }} />
            </Link>
          );
        })}
        {filtered.length === 0 && (
          <p className="py-16 text-center text-sm" style={{ color: 'var(--dl-muted)' }}>
            No drills match that filter.
          </p>
        )}
      </div>
    </div>
  );
}
