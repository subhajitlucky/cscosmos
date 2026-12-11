'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Search, Target } from 'lucide-react';
import { archProblems, type ArchProblemDifficulty } from '../data/problems';
import { getArchChapter } from '../data/curriculum';
import { useArchProgress } from '../lib/progress';
import { useArchBasePath } from '../components/ArchShell';

const DIFFICULTIES: (ArchProblemDifficulty | 'All')[] = ['All', 'Easy', 'Medium', 'Hard'];

export function Problems() {
  const basePath = useArchBasePath();
  const { progress } = useArchProgress();
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<ArchProblemDifficulty | 'All'>('All');

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return archProblems.filter((problem) => {
      const matchesDifficulty = difficulty === 'All' || problem.difficulty === difficulty;
      const chapter = getArchChapter(problem.chapterId);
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
        style={{ borderColor: 'var(--arch-border)' }}
      >
        <div className="space-y-3">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
            style={{ borderColor: 'var(--arch-border)', color: 'var(--arch-accent)', backgroundColor: 'var(--arch-accent-soft)' }}
          >
            <Target className="h-3.5 w-3.5" />
            Practice arena
          </div>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl" style={{ color: 'var(--arch-text)' }}>
            Reason about the machine
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--arch-muted)' }}>
            Pipeline cycles, cache splits, predictor traces, MESI sequences, RISC-V fields.
            Read the scenario, commit to an answer, then check the explanation.
          </p>
        </div>

        <div className="rounded-xl border p-3 text-center" style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)' }}>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em]" style={{ color: 'var(--arch-muted)' }}>
            solved
          </div>
          <div className="font-mono text-2xl font-black" style={{ color: 'var(--arch-primary)' }}>
            {solved} / {archProblems.length}
          </div>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--arch-muted)' }} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search drills or lessons..."
            className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[var(--arch-primary)]"
            style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)', color: 'var(--arch-text)' }}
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
                  ? { borderColor: 'var(--arch-primary)', backgroundColor: 'var(--arch-primary-soft)', color: 'var(--arch-primary)' }
                  : { borderColor: 'var(--arch-border)', color: 'var(--arch-muted)' }
              }
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {filtered.map((problem) => {
          const chapter = getArchChapter(problem.chapterId);
          const isSolved = progress.solvedProblems.includes(problem.id);
          return (
            <Link
              key={problem.id}
              href={`${basePath}/problems/${problem.id}`}
              className="group flex items-center gap-3 rounded-xl border p-3.5 transition-colors hover:bg-[var(--arch-primary-soft)]"
              style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)' }}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-black"
                style={{ borderColor: 'var(--arch-primary)', color: 'var(--arch-primary)', backgroundColor: 'var(--arch-primary-soft)' }}
              >
                {problem.number.toString().padStart(2, '0')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--arch-text)' }}>
                  {problem.title}
                  {isSolved && <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--arch-ok)' }} />}
                </span>
                <span className="mt-0.5 line-clamp-1 block text-xs" style={{ color: 'var(--arch-muted)' }}>
                  {problem.prompt}
                </span>
                <span className="mt-1 block font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--arch-muted)' }}>
                  {chapter?.title} · {problem.difficulty} · {problem.type}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--arch-primary)' }} />
            </Link>
          );
        })}
        {filtered.length === 0 && (
          <p className="py-16 text-center text-sm" style={{ color: 'var(--arch-muted)' }}>
            No drills match that filter.
          </p>
        )}
      </div>
    </div>
  );
}
