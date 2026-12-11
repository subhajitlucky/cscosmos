'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, Play, Search } from 'lucide-react';
import { memCategories, memChapters, type MemCategory } from '../data/curriculum';
import { useMemProgress } from '../lib/progress';
import { useMemBasePath } from '../components/MemShell';

export function Learn() {
  const basePath = useMemBasePath();
  const { progress } = useMemProgress();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<MemCategory | 'All'>('All');

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return memChapters.filter((chapter) => {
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
  const percent = memChapters.length === 0 ? 0 : Math.round((completed / memChapters.length) * 100);
  const nextLesson =
    memChapters.find((chapter) => !progress.completedChapters.includes(chapter.id)) ??
    memChapters[0];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 flex flex-col gap-5 border-b pb-6 md:flex-row md:items-end md:justify-between" style={{ borderColor: 'var(--mem-border)' }}>
        <div className="space-y-3">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
            style={{ borderColor: 'var(--mem-border)', color: 'var(--mem-primary)', backgroundColor: 'var(--mem-primary-soft)' }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Memory allocators curriculum
          </div>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl" style={{ color: 'var(--mem-text)' }}>
            Inside the allocator
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--mem-muted)' }}>
            Six short lessons from heap anatomy to per-thread arenas — each one anchored to a live
            simulation of the mechanism it describes.
          </p>
        </div>

        <div className="w-full max-w-sm space-y-2">
          <div className="flex items-center justify-between font-mono text-[10px]" style={{ color: 'var(--mem-muted)' }}>
            <span>Curriculum progress</span>
            <span className="font-bold" style={{ color: 'var(--mem-primary)' }}>
              {completed} / {memChapters.length} · {percent}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full border" style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-surface-2)' }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, backgroundColor: 'var(--mem-primary)' }} />
          </div>
          <Link
            href={`${basePath}/learn/${nextLesson.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--mem-primary)' }}
          >
            <Play className="h-3.5 w-3.5" />
            {completed > 0 ? 'Continue studying' : 'Start studying'}
          </Link>
        </div>
      </div>

      <div className="mb-6 space-y-3">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--mem-muted)' }} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search lessons or concepts..."
            className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[var(--mem-primary)]"
            style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-surface)', color: 'var(--mem-text)' }}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {memCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className="rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={
                category === cat
                  ? { borderColor: 'var(--mem-primary)', backgroundColor: 'var(--mem-primary-soft)', color: 'var(--mem-primary)' }
                  : { borderColor: 'var(--mem-border)', color: 'var(--mem-muted)' }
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
              className="mem-lift group flex items-start gap-3 rounded-xl border p-4"
              style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-surface)' }}
            >
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-black"
                style={{ borderColor: 'var(--mem-primary)', color: 'var(--mem-primary)', backgroundColor: 'var(--mem-primary-soft)' }}
              >
                {chapter.number.toString().padStart(2, '0')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--mem-text)' }}>
                  {chapter.title}
                  {done && <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--mem-ok)' }} />}
                </span>
                <span className="mt-1 line-clamp-2 block text-xs leading-relaxed" style={{ color: 'var(--mem-muted)' }}>
                  {chapter.summary}
                </span>
                <span className="mt-1 block font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--mem-muted)' }}>
                  {chapter.category} · {chapter.difficulty} · {chapter.estimatedMinutes} min
                </span>
              </span>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--mem-primary)' }} />
            </Link>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <p className="py-16 text-center text-sm" style={{ color: 'var(--mem-muted)' }}>
          No lessons match that search. Try a concept name or a category.
        </p>
      )}
    </div>
  );
}
