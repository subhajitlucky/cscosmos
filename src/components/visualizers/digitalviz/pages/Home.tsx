'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircuitBoard,
  Clock3,
  FlaskConical,
} from 'lucide-react';
import { digitalChapters } from '../data/curriculum';
import { digitalProblems } from '../data/problems';
import { useDigitalBasePath } from '../components/DigitalShell';
import { useDigitalProgress } from '../lib/progress';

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

function SquareWave() {
  const segments: string[] = [];
  const cycles = 10;
  const segW = 600 / (cycles * 2);
  let d = `M0 ${segments.length === 0 ? 28 : 28}`;
  for (let i = 0; i < cycles; i += 1) {
    const x1 = i * segW * 2;
    d += ` H${x1 + segW} V8 H${x1 + segW * 2} V28`;
  }
  return (
    <svg viewBox="0 0 600 40" preserveAspectRatio="none" className="h-10 w-full" aria-hidden="true">
      <path d={d} fill="none" stroke="var(--dl-primary)" strokeWidth="2" opacity="0.55" className="dl-wire-live" />
    </svg>
  );
}

export function Home() {
  const basePath = useDigitalBasePath();
  const { progress } = useDigitalProgress();
  const totalMinutes = digitalChapters.reduce((sum, c) => sum + c.estimatedMinutes, 0);
  const completed = progress.completedChapters.length;
  const percent = digitalChapters.length === 0 ? 0 : Math.round((completed / digitalChapters.length) * 100);
  const nextLesson =
    digitalChapters.find((c) => !progress.completedChapters.includes(c.id)) ?? digitalChapters[0];

  const lessonsCount = useCountUp(digitalChapters.length);
  const problemsCount = useCountUp(digitalProblems.length);
  const progressCount = useCountUp(percent);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="relative border-b pb-10 overflow-hidden" style={{ borderColor: 'var(--dl-border)' }}>
        <div className="dl-hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="dl-rise pointer-events-none absolute -right-3 top-2 hidden select-none font-mono text-[170px] font-black leading-none lg:block"
          style={{
            color: 'transparent',
            WebkitTextStroke: '1.5px var(--dl-primary)',
            opacity: 0.16,
            animationDelay: '250ms',
          }}
        >
          0110
        </div>

        <div className="relative space-y-5">
          <div
            className="dl-rise inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
            style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-primary)', backgroundColor: 'var(--dl-primary-soft)' }}
          >
            <CircuitBoard className="h-3.5 w-3.5" />
            Gates · Circuits · State Machines
          </div>
          <h1
            className="dl-rise text-5xl font-black leading-[0.98] tracking-tight sm:text-7xl"
            style={{ color: 'var(--dl-text)', animationDelay: '80ms' }}
          >
            Switches that think.
          </h1>
          <p
            className="dl-rise max-w-2xl text-base leading-relaxed sm:text-lg"
            style={{ color: 'var(--dl-muted)', animationDelay: '160ms' }}
          >
            Eight lessons from a single NAND gate to a working datapath: truth tables, Boolean algebra,
            adders, Karnaugh maps, flip-flops, counters, finite state machines, and the ALU that ties
            combinational logic to control. Every claim here is something you can poke in the lab.
          </p>
          <div className="dl-rise flex flex-wrap items-center gap-3" style={{ animationDelay: '240ms' }}>
            <Link
              href={`${basePath}/learn/${nextLesson.id}`}
              className="inline-flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-bold text-white dark:text-slate-950 shadow-lg transition-all hover:-translate-y-0.5 hover:opacity-90"
              style={{ backgroundColor: 'var(--dl-primary)', boxShadow: '0 10px 28px -10px var(--dl-primary)' }}
            >
              <BookOpen className="h-4 w-4" />
              {completed > 0 ? 'Continue studying' : 'Start studying'}
            </Link>
            <Link
              href={`${basePath}/lab`}
              className="inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold transition-all hover:-translate-y-0.5 hover:bg-[var(--dl-primary-soft)]"
              style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-text)' }}
            >
              <FlaskConical className="h-4 w-4" />
              Open the lab
            </Link>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs" style={{ color: 'var(--dl-muted)' }}>
              <Clock3 className="h-3.5 w-3.5" />
              {digitalChapters.length} topics · {totalMinutes} min
            </span>
          </div>
          <div className="dl-rise pt-2" style={{ animationDelay: '320ms' }} aria-hidden="true">
            <SquareWave />
          </div>
        </div>
      </section>

      <section className="grid gap-3 py-8 sm:grid-cols-4">
        {[
          { value: lessonsCount, label: 'Lessons' },
          { value: 4, label: 'Interactive labs' },
          { value: problemsCount, label: 'Practice drills' },
          { value: `${progressCount}%`, label: 'Your progress', suffix: true },
        ].map((m, i) => (
          <div
            key={m.label}
            className="dl-rise dl-lift rounded-xl border p-4"
            style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)', animationDelay: `${i * 70}ms` }}
          >
            <div className="font-mono text-3xl font-black tabular-nums" style={{ color: 'var(--dl-primary)' }}>
              {m.suffix ? m.value : m.value}
            </div>
            <div className="text-xs font-medium" style={{ color: 'var(--dl-muted)' }}>{m.label}</div>
          </div>
        ))}
      </section>

      <section className="space-y-4 border-t pt-8" style={{ borderColor: 'var(--dl-border)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-black tracking-tight" style={{ color: 'var(--dl-text)' }}>The curriculum spine</h2>
          <Link href={`${basePath}/learn`} className="digitalviz-link inline-flex items-center gap-1 text-xs font-bold">
            All lessons <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {digitalChapters.map((chapter, i) => {
            const done = progress.completedChapters.includes(chapter.id);
            return (
              <Link
                key={chapter.id}
                href={`${basePath}/learn/${chapter.id}`}
                className="dl-lift dl-rise group flex min-w-0 items-start gap-3 rounded-xl border p-4"
                style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)', animationDelay: `${Math.min(i, 7) * 60}ms` }}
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
                    {chapter.category} · {chapter.estimatedMinutes} min read
                  </span>
                </span>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: 'var(--dl-primary)' }} />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="space-y-4 border-t pt-8" style={{ borderColor: 'var(--dl-border)' }}>
        <h2 className="text-xl font-black tracking-tight" style={{ color: 'var(--dl-text)' }}>Four ways to poke the machine</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { tab: 'gates', title: 'Gate Playground', text: 'Flip inputs, watch lamps, and build XOR from NANDs alone.' },
            { tab: 'adder', title: 'Ripple-Carry Lab', text: 'Step the carry chain bit by bit; overflow flags included.' },
            { tab: 'karnaugh', title: 'K-Map Minimizer', text: 'Click minterms, get the minimal SOP from Quine–McCluskey.' },
            { tab: 'sequential', title: 'Flip-Flops & FSM', text: 'Clock edges, waveforms, and a traffic-light state machine.' },
          ].map((lab) => (
            <Link
              key={lab.tab}
              href={`${basePath}/lab?lab=${lab.tab}`}
              className="dl-lift rounded-xl border p-4"
              style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}
            >
              <div className="text-sm font-bold" style={{ color: 'var(--dl-text)' }}>{lab.title}</div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--dl-muted)' }}>{lab.text}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
