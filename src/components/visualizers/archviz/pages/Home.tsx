'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  Cpu,
  FlaskConical,
} from 'lucide-react';
import { archChapters } from '../data/curriculum';
import { archProblems } from '../data/problems';
import { useArchBasePath } from '../components/ArchShell';
import { useArchProgress } from '../lib/progress';

export function Home() {
  const basePath = useArchBasePath();
  const { progress } = useArchProgress();
  const totalMinutes = archChapters.reduce((sum, c) => sum + c.estimatedMinutes, 0);
  const completed = progress.completedChapters.length;
  const nextLesson =
    archChapters.find((c) => !progress.completedChapters.includes(c.id)) ?? archChapters[0];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="space-y-5 border-b pb-10" style={{ borderColor: 'var(--arch-border)' }}>
        <div
          className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
          style={{ borderColor: 'var(--arch-border)', color: 'var(--arch-primary)', backgroundColor: 'var(--arch-primary-soft)' }}
        >
          <Cpu className="h-3.5 w-3.5" />
          Pipelines · caches · coherence · RISC-V
        </div>
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl" style={{ color: 'var(--arch-text)' }}>
          Five stages. One million guesses.
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed sm:text-base" style={{ color: 'var(--arch-muted)' }}>
          Eight lessons inside the machine: how a five-stage pipeline overlaps fetch with execution,
          why hazards stall it, how caches fake infinite fast memory, how cores agree on one line of data
          through MESI — and how RISC-V makes the whole thing teachable. Every mechanism here runs in the lab.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`${basePath}/learn/${nextLesson.id}`}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--arch-primary)' }}
          >
            <BookOpen className="h-4 w-4" />
            {completed > 0 ? 'Continue studying' : 'Start studying'}
          </Link>
          <Link
            href={`${basePath}/lab`}
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-[var(--arch-primary-soft)]"
            style={{ borderColor: 'var(--arch-border)', color: 'var(--arch-text)' }}
          >
            <FlaskConical className="h-4 w-4" />
            Open the lab
          </Link>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs" style={{ color: 'var(--arch-muted)' }}>
            <Clock3 className="h-3.5 w-3.5" />
            {archChapters.length} topics · {totalMinutes} min
          </span>
        </div>
      </section>

      <section className="grid gap-3 py-8 sm:grid-cols-4">
        {[
          { value: String(archChapters.length), label: 'Lessons' },
          { value: '5', label: 'Interactive labs' },
          { value: String(archProblems.length), label: 'Practice drills' },
          { value: `${archChapters.length === 0 ? 0 : Math.round((completed / archChapters.length) * 100)}%`, label: 'Your progress' },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border p-4" style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)' }}>
            <div className="font-mono text-2xl font-black" style={{ color: 'var(--arch-primary)' }}>{m.value}</div>
            <div className="text-xs font-medium" style={{ color: 'var(--arch-muted)' }}>{m.label}</div>
          </div>
        ))}
      </section>

      <section className="space-y-4 border-t pt-8" style={{ borderColor: 'var(--arch-border)' }}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-black tracking-tight" style={{ color: 'var(--arch-text)' }}>The microarchitecture spine</h2>
          <Link href={`${basePath}/learn`} className="archviz-link inline-flex items-center gap-1 text-xs font-bold">
            All lessons <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {archChapters.map((chapter) => {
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
                    {chapter.category} · {chapter.estimatedMinutes} min read
                  </span>
                </span>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--arch-primary)' }} />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="space-y-4 border-t pt-8" style={{ borderColor: 'var(--arch-border)' }}>
        <h2 className="text-xl font-black tracking-tight" style={{ color: 'var(--arch-text)' }}>Five benches, hands on the hardware</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { tab: 'pipeline', title: 'Pipeline Simulator', text: 'Step IF→WB with forwarding on/off and count the bubbles.' },
            { tab: 'cache', title: 'Cache Simulator', text: 'Tag/index/offset, associativity, hit rates and AMAT — live.' },
            { tab: 'branch', title: 'Branch Predictor', text: '2-bit counters vs static: loops, alternation, hysteresis.' },
            { tab: 'coherence', title: 'MESI Coherence Lab', text: 'Two cores, one line: BusRd, BusUpgr, BusRdX in action.' },
            { tab: 'riscv', title: 'RISC-V Codec', text: 'Encode and decode RV32I fields bit by bit.' },
          ].map((lab) => (
            <Link
              key={lab.tab}
              href={`${basePath}/lab?lab=${lab.tab}`}
              className="rounded-xl border p-4 transition-colors hover:bg-[var(--arch-primary-soft)]"
              style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)' }}
            >
              <div className="text-sm font-bold" style={{ color: 'var(--arch-text)' }}>{lab.title}</div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--arch-muted)' }}>{lab.text}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
