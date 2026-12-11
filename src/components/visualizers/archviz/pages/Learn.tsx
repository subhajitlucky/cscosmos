'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, Play, Search } from 'lucide-react';
import { archCategories, archChapters, type ArchCategory } from '../data/curriculum';
import { useArchProgress } from '../lib/progress';
import { useArchBasePath } from '../components/ArchShell';

export function Learn() {
  const basePath = useArchBasePath();
  const { progress } = useArchProgress();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ArchCategory | 'All'>('All');

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return archChapters.filter((chapter) => {
      const matchesCategory = category === 'All' || chapter.category === category;
      const matchesTerm =
        term.length === 0 ||
        chapter.title.toLowerCase().includes(term) ||
        chapter.summary.toLowerCase().includes(term) ||
        chapter.concepts.some((concept) => concept.toLowerCase().includes(term));
      return matchesCategory && matchesTerm;
    });
  }, [category, query]);

  const completed = progress.completedChapters.length;
  const percent = archChapters.length === 0 ? 0 : Math.round((completed / archChapters.length) * 100);
  const nextLesson =
    archChapters.find((chapter) => !progress.completedChapters.includes(chapter.id)) ??
    archChapters[0];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-col gap-5 border-b pb-6 md:flex-row md:items-end md:justify-between" style={{ borderColor: 'var(--arch-border)' }}>
        <div className="space-y-3">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
            style={{ borderColor: 'var(--arch-border)', color: 'var(--arch-primary)', backgroundColor: 'var(--arch-primary-soft)' }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Computer architecture curriculum
          </div>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl" style={{ color: 'var(--arch-text)' }}>
            Inside the machine room
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--arch-muted)' }}>
            Eight lessons from pipeline stages to RISC-V encodings. Each lesson carries worked examples,
            common traps, and a quick check — with a lab bench for every mechanism.
          </p>
        </div>

        <div className="w-full max-w-sm space-y-2">
          <div className="flex items-center justify-between font-mono text-[10px]" style={{ color: 'var(--arch-muted)' }}>
            <span>Curriculum progress</span>
            <span className="font-bold" style={{ color: 'var(--arch-primary)' }}>
              {completed} / {archChapters.length} · {percent}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full border" style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface-2)' }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, backgroundColor: 'var(--arch-primary)' }} />
          </div>
          <Link
            href={`${basePath}/learn/${nextLesson.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--arch-primary)' }}
          >
            <Play className="h-3.5 w-3.5" />
            {completed > 0 ? 'Continue studying' : 'Start studying'}
          </Link>
        </div>
      </div>

      <div className="mb-6 space-y-3">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--arch-muted)' }} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search lessons or concepts..."
            className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[var(--arch-primary)]"
            style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)', color: 'var(--arch-text)' }}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {archCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className="rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={
                category === cat
                  ? { borderColor: 'var(--arch-primary)', backgroundColor: 'var(--arch-primary-soft)', color: 'var(--arch-primary)' }
                  : { borderColor: 'var(--arch-border)', color: 'var(--arch-muted)' }
              }
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {filtered.map((chapter) => {
          const done = progress.completedChapters.includes(chapter.id);
          return (
            <Link
              key={chapter.id}
              href={`${basePath}/learn/${chapter.id}`}
              className="group flex items-start gap-3 rounded-xl border p-4 transition-colors hover:bg-[var(--arch-primary-soft)]"
              style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)' }}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-black"
                style={{ borderColor: 'var(--arch-primary)', color: 'var(--arch-primary)', backgroundColor: 'var(--arch-primary-soft)' }}
              >
                {chapter.number.toString().padStart(2, '0')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--arch-text)' }}>
                  {chapter.title}
                  {done && <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--arch-ok)' }} />}
                </span>
                <span className="mt-1 line-clamp-2 block text-xs leading-relaxed" style={{ color: 'var(--arch-muted)' }}>
                  {chapter.summary}
                </span>
                <span className="mt-1 block font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--arch-muted)' }}>
                  {chapter.category} · {chapter.difficulty} · {chapter.estimatedMinutes} min
                </span>
              </span>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--arch-primary)' }} />
            </Link>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="py-16 text-center text-sm" style={{ color: 'var(--arch-muted)' }}>
          No lessons match that search. Try a concept name or a category.
        </p>
      )}
    </div>
  );
}
