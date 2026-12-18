'use client';

import React, { useEffect, useState } from 'react';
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

const STAGE_CHIPS = [
  { label: 'IF', color: '#7c3aed' },
  { label: 'ID', color: '#2563eb' },
  { label: 'EX', color: '#047857' },
  { label: 'MEM', color: '#b45309' },
  { label: 'WB', color: '#db2777' },
];

export function Home() {
  const basePath = useArchBasePath();
  const { progress } = useArchProgress();
  const totalMinutes = archChapters.reduce((sum, c) => sum + c.estimatedMinutes, 0);
  const completed = progress.completedChapters.length;
  const percent = archChapters.length === 0 ? 0 : Math.round((completed / archChapters.length) * 100);
  const nextLesson =
    archChapters.find((c) => !progress.completedChapters.includes(c.id)) ?? archChapters[0];

  const lessonsCount = useCountUp(archChapters.length);
  const problemsCount = useCountUp(archProblems.length);
  const progressCount = useCountUp(percent);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="relative border-b pb-10 overflow-hidden" style={{ borderColor: 'var(--arch-border)' }}>
        <div className="arch-hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="arch-rise pointer-events-none absolute -right-2 top-0 hidden select-none font-mono text-[150px] font-black leading-none lg:block"
          style={{
            color: 'transparent',
            WebkitTextStroke: '1.5px var(--arch-primary)',
            opacity: 0.16,
            animationDelay: '250ms',
          }}
        >
          5-STG
        </div>

        <div className="relative space-y-5">
          <div
            className="arch-rise inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
            style={{ borderColor: 'var(--arch-border)', color: 'var(--arch-primary)', backgroundColor: 'var(--arch-primary-soft)' }}
          >
            <Cpu className="h-3.5 w-3.5" />
            Pipelines · Caches · Coherence · RISC-V
          </div>
          <h1
            className="arch-rise text-5xl font-black leading-[0.98] tracking-tight sm:text-7xl"
            style={{ color: 'var(--arch-text)', animationDelay: '80ms' }}
          >
            Five stages. One million guesses.
          </h1>
          <p
            className="arch-rise max-w-2xl text-base leading-relaxed sm:text-lg"
            style={{ color: 'var(--arch-muted)', animationDelay: '160ms' }}
          >
            Eight lessons inside the machine: how a five-stage pipeline overlaps fetch with execution,
            why hazards stall it, how caches fake infinite fast memory, how cores agree on one line of data
            through MESI — and how RISC-V makes the whole thing teachable. Every mechanism here runs in the lab.
          </p>
          <div className="arch-rise flex flex-wrap items-center gap-3" style={{ animationDelay: '240ms' }}>
            <Link
              href={`${basePath}/learn/${nextLesson.id}`}
              className="inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-bold text-white dark:text-slate-950 shadow-lg transition-all hover:-translate-y-0.5 hover:opacity-90"
              style={{ backgroundColor: 'var(--arch-primary)', boxShadow: '0 10px 28px -10px var(--arch-primary)' }}
            >
              <BookOpen className="h-4 w-4" />
              {completed > 0 ? 'Continue studying' : 'Start studying'}
            </Link>
            <Link
              href={`${basePath}/lab`}
              className="inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold transition-all hover:-translate-y-0.5 hover:bg-[var(--arch-primary-soft)]"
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

          <div className="arch-rise flex flex-wrap items-center gap-1.5 pt-2" style={{ animationDelay: '320ms' }} aria-hidden="true">
            {STAGE_CHIPS.map((chip, i) => (
              <React.Fragment key={chip.label}>
                <span
                  className="arch-pulse inline-flex h-9 min-w-12 items-center justify-center rounded-lg px-2 font-mono text-xs font-black text-white"
                  style={{ backgroundColor: chip.color, animationDelay: `${i * 220}ms` }}
                >
                  {chip.label}
                </span>
                {i < STAGE_CHIPS.length - 1 && (
                  <ArrowRight className="h-3.5 w-3.5" style={{ color: 'var(--arch-muted)' }} />
                )}
              </React.Fragment>
            ))}
            <span className="ml-2 font-mono text-[10px] uppercase tracking-widest" style={{ color: 'var(--arch-muted)' }}>
              one instruction per cycle, in theory
            </span>
          </div>
        </div>
      </section>

      <section className="grid gap-3 py-8 sm:grid-cols-4">
        {[
          { value: lessonsCount, label: 'Lessons' },
          { value: 5, label: 'Interactive labs' },
          { value: problemsCount, label: 'Practice drills' },
          { value: `${progressCount}%`, label: 'Your progress' },
        ].map((m, i) => (
          <div
            key={m.label}
            className="arch-rise arch-lift rounded-xl border p-4"
            style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)', animationDelay: `${i * 70}ms` }}
          >
            <div className="font-mono text-3xl font-black tabular-nums" style={{ color: 'var(--arch-primary)' }}>
              {m.value}
            </div>
            <div className="text-xs font-medium" style={{ color: 'var(--arch-muted)' }}>{m.label}</div>
          </div>
        ))}
      </section>

      <section className="space-y-4 border-t pt-8" style={{ borderColor: 'var(--arch-border)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-black tracking-tight" style={{ color: 'var(--arch-text)' }}>The microarchitecture spine</h2>
          <Link href={`${basePath}/learn`} className="archviz-link inline-flex items-center gap-1 text-xs font-bold">
            All lessons <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {archChapters.map((chapter, i) => {
            const done = progress.completedChapters.includes(chapter.id);
            return (
              <Link
                key={chapter.id}
                href={`${basePath}/learn/${chapter.id}`}
                className="arch-lift arch-rise group flex min-w-0 items-start gap-3 rounded-xl border p-4"
                style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)', animationDelay: `${Math.min(i, 7) * 60}ms` }}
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
            { tab: 'pipeline', title: 'Pipeline Simulator', text: 'Step IF→WB with forwarding on/off and count the bubbles you bought.' },
            { tab: 'cache', title: 'Cache Simulator', text: 'Sets, ways, tags: run traces and watch hit rates and AMAT move.' },
            { tab: 'branch', title: 'Branch Predictor', text: 'Drive a 2-bit saturating counter through loop and alternating patterns.' },
            { tab: 'coherence', title: 'MESI Coherence Lab', text: 'Two cores, one line: BusRd, BusUpgr, BusRdX as you read and write.' },
            { tab: 'riscv', title: 'RISC-V Codec', text: 'Encode and decode RV32I instructions field by field, bit by bit.' },
          ].map((lab) => (
            <Link
              key={lab.tab}
              href={`${basePath}/lab?lab=${lab.tab}`}
              className="arch-lift rounded-xl border p-4"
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
