'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, Play, Search } from 'lucide-react';
import { digitalCategories, digitalChapters, type DigitalCategory } from '../data/curriculum';
import { useDigitalProgress } from '../lib/progress';
import { useDigitalBasePath } from '../components/DigitalShell';

export function Learn() {
  const basePath = useDigitalBasePath();
  const { progress } = useDigitalProgress();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<DigitalCategory | 'All'>('All');

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return digitalChapters.filter((chapter) => {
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
  const percent = digitalChapters.length === 0 ? 0 : Math.round((completed / digitalChapters.length) * 100);
  const nextLesson =
    digitalChapters.find((chapter) => !progress.completedChapters.includes(chapter.id)) ??
    digitalChapters[0];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-col gap-5 border-b pb-6 md:flex-row md:items-end md:justify-between" style={{ borderColor: 'var(--dl-border)' }}>
        <div className="space-y-3">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
            style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-primary)', backgroundColor: 'var(--dl-primary-soft)' }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Digital logic curriculum
          </div>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl" style={{ color: 'var(--dl-text)' }}>
            From gates to datapaths
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--dl-muted)' }}>
            Eight lessons from truth tables to the ALU. Each lesson carries worked examples,
            common traps, and a quick check — and every claim is wired to a lab you can poke.
          </p>
        </div>

        <div className="w-full max-w-sm space-y-2">
          <div className="flex items-center justify-between font-mono text-[10px]" style={{ color: 'var(--dl-muted)' }}>
            <span>Curriculum progress</span>
            <span className="font-bold" style={{ color: 'var(--dl-primary)' }}>
              {completed} / {digitalChapters.length} · {percent}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full border" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface-2)' }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, backgroundColor: 'var(--dl-primary)' }} />
          </div>
          <Link
            href={`${basePath}/learn/${nextLesson.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white dark:text-slate-950 transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--dl-primary)' }}
          >
            <Play className="h-3.5 w-3.5" />
            {completed > 0 ? 'Continue studying' : 'Start studying'}
          </Link>
        </div>
      </div>

      <div className="mb-6 space-y-3">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--dl-muted)' }} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search lessons or concepts..."
            className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[var(--dl-primary)]"
            style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)', color: 'var(--dl-text)' }}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {digitalCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className="rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={
                category === cat
                  ? { borderColor: 'var(--dl-primary)', backgroundColor: 'var(--dl-primary-soft)', color: 'var(--dl-primary)' }
                  : { borderColor: 'var(--dl-border)', color: 'var(--dl-muted)' }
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
              className="group flex items-start gap-3 rounded-xl border p-4 transition-colors hover:bg-[var(--dl-primary-soft)]"
              style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-black"
                style={{ borderColor: 'var(--dl-primary)', color: 'var(--dl-primary)', backgroundColor: 'var(--dl-primary-soft)' }}
              >
                {chapter.number.toString().padStart(2, '0')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--dl-text)' }}>
                  {chapter.title}
                  {done && <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--dl-ok)' }} />}
                </span>
                <span className="mt-1 line-clamp-2 block text-xs leading-relaxed" style={{ color: 'var(--dl-muted)' }}>
                  {chapter.summary}
                </span>
                <span className="mt-1 block font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--dl-muted)' }}>
                  {chapter.category} · {chapter.difficulty} · {chapter.estimatedMinutes} min
                </span>
              </span>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--dl-primary)' }} />
            </Link>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="py-16 text-center text-sm" style={{ color: 'var(--dl-muted)' }}>
          No lessons match that search. Try a gate name or a category.
        </p>
      )}
    </div>
  );
}
