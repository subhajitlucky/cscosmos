'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  FlaskConical,
  Layers,
} from 'lucide-react';
import { memChapters } from '../data/curriculum';
import { memProblems } from '../data/problems';
import { useMemBasePath } from '../components/MemShell';
import { useMemProgress } from '../lib/progress';

function useCountUp(target: number, durationMs = 900): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return value;
}

const HEAP_STRIP = [
  { label: 'A', w: 6, color: '#059669' },
  { label: 'tcache', w: 4, color: '#0ea5e9' },
  { label: 'C', w: 10, color: '#059669' },
  { label: 'free', w: 16, color: '#94a3b8' },
  { label: 'F', w: 20, color: '#059669' },
  { label: 'TOP', w: 8, color: '#f59e0b' },
];

export function Home() {
  const basePath = useMemBasePath();
  const { progress } = useMemProgress();
  const totalMinutes = memChapters.reduce((sum, c) => sum + c.estimatedMinutes, 0);
  const completed = progress.completedChapters.length;
  const percent = memChapters.length === 0 ? 0 : Math.round((completed / memChapters.length) * 100);
  const nextLesson =
    memChapters.find((c) => !progress.completedChapters.includes(c.id)) ?? memChapters[0];

  const lessonsCount = useCountUp(memChapters.length);
  const problemsCount = useCountUp(memProblems.length);
  const progressCount = useCountUp(percent);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="relative border-b pb-10 overflow-hidden" style={{ borderColor: 'var(--mem-border)' }}>
        <div className="mem-hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="mem-rise pointer-events-none absolute -right-3 top-2 hidden select-none font-mono text-[150px] font-black leading-none lg:block"
          style={{
            color: 'transparent',
            WebkitTextStroke: '1.5px var(--mem-primary)',
            opacity: 0.16,
            animationDelay: '250ms',
          }}
        >
          HEAP
        </div>

        <div className="relative space-y-5">
          <div
            className="mem-rise inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
            style={{ borderColor: 'var(--mem-border)', color: 'var(--mem-primary)', backgroundColor: 'var(--mem-primary-soft)' }}
          >
            <Layers className="h-3.5 w-3.5" />
            Bins · Fragmentation · Arenas
          </div>
          <h1
            className="mem-rise text-5xl font-black leading-[0.98] tracking-tight sm:text-7xl"
            style={{ color: 'var(--mem-text)', animationDelay: '80ms' }}
          >
            The heap, opened up.
          </h1>
          <p
            className="mem-rise max-w-2xl text-base leading-relaxed sm:text-lg"
            style={{ color: 'var(--mem-muted)', animationDelay: '160ms' }}
          >
            Six lessons inside malloc: address-space maps, the bin ladder from tcache to mmap,
            fragmentation you can chart, split/coalesce surgery, the mmap threshold, and per-thread arenas.
            Watch the heap frontier move — then break it yourself in the lab.
          </p>
          <div className="mem-rise flex flex-wrap items-center gap-3" style={{ animationDelay: '240ms' }}>
            <Link
              href={`${basePath}/learn/${nextLesson.id}`}
              className="inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-bold text-white dark:text-emerald-950 shadow-lg transition-all hover:-translate-y-0.5 hover:opacity-90"
              style={{ backgroundColor: 'var(--mem-primary)', boxShadow: '0 10px 28px -10px var(--mem-primary)' }}
            >
              <BookOpen className="h-4 w-4" />
              {completed > 0 ? 'Continue studying' : 'Start studying'}
            </Link>
            <Link
              href={`${basePath}/lab`}
              className="inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold transition-all hover:-translate-y-0.5 hover:bg-[var(--mem-primary-soft)]"
              style={{ borderColor: 'var(--mem-border)', color: 'var(--mem-text)' }}
            >
              <FlaskConical className="h-4 w-4" />
              Open the lab
            </Link>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs" style={{ color: 'var(--mem-muted)' }}>
              <Clock3 className="h-3.5 w-3.5" />
              {memChapters.length} topics · {totalMinutes} min
            </span>
          </div>

          <div className="mem-rise pt-3" style={{ animationDelay: '320ms' }} aria-hidden="true">
            <div className="flex w-full max-w-xl gap-1">
              {HEAP_STRIP.map((b, i) => (
                <div
                  key={i}
                  className="mem-pop flex h-10 items-center justify-center rounded-md border font-mono text-[10px] font-black text-white"
                  style={{ flexGrow: b.w, flexBasis: 0, backgroundColor: b.color, opacity: 0.9, animationDelay: `${i * 120}ms` }}
                >
                  {b.label}
                </div>
              ))}
            </div>
            <div className="mt-1.5 flex max-w-xl justify-between font-mono text-[9px] uppercase tracking-widest" style={{ color: 'var(--mem-muted)' }}>
              <span>heap start (sbrk)</span>
              <span>top chunk →</span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-3 py-8 sm:grid-cols-4">
        {[
          { value: lessonsCount, label: 'Lessons' },
          { value: 3, label: 'Interactive labs' },
          { value: problemsCount, label: 'Practice drills' },
          { value: `${progressCount}%`, label: 'Your progress' },
        ].map((m, i) => (
          <div
            key={m.label}
            className="mem-rise mem-lift min-w-0 rounded-xl border p-4"
            style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-surface)', animationDelay: `${i * 70}ms` }}
          >
            <div className="font-mono text-3xl font-black tabular-nums" style={{ color: 'var(--mem-primary)' }}>
              {m.value}
            </div>
            <div className="text-xs font-medium" style={{ color: 'var(--mem-muted)' }}>{m.label}</div>
          </div>
        ))}
      </section>

      <section className="space-y-4 border-t pt-8" style={{ borderColor: 'var(--mem-border)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-black tracking-tight" style={{ color: 'var(--mem-text)' }}>Inside the allocator</h2>
          <Link href={`${basePath}/learn`} className="memviz-link inline-flex items-center gap-1 text-xs font-bold">
            All lessons <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {memChapters.map((chapter, i) => {
            const done = progress.completedChapters.includes(chapter.id);
            return (
              <Link
                key={chapter.id}
                href={`${basePath}/learn/${chapter.id}`}
                className="mem-lift mem-rise group flex min-w-0 items-start gap-3 rounded-xl border p-4"
                style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-surface)', animationDelay: `${Math.min(i, 5) * 60}ms` }}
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
                    {chapter.category} · {chapter.estimatedMinutes} min read
                  </span>
                </span>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--mem-primary)' }} />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="space-y-4 border-t pt-8" style={{ borderColor: 'var(--mem-border)' }}>
        <h2 className="text-xl font-black tracking-tight" style={{ color: 'var(--mem-text)' }}>Watch the heap breathe</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { tab: 'heapmap', title: 'Heap Map', text: 'Allocate and free against a living heap grid; fragmentation chart updates per operation.' },
            { tab: 'path', title: 'Allocator Path', text: 'Drag the request size and trace the bin ladder with a latency chart.' },
            { tab: 'threshold', title: 'Threshold & Arenas', text: 'The mmap cliff, logarithmic costs, and per-thread arena contention.' },
          ].map((lab) => (
            <Link
              key={lab.tab}
              href={`${basePath}/lab?lab=${lab.tab}`}
              className="mem-lift min-w-0 rounded-xl border p-4"
              style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-surface)' }}
            >
              <div className="text-sm font-bold" style={{ color: 'var(--mem-text)' }}>{lab.title}</div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--mem-muted)' }}>{lab.text}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
