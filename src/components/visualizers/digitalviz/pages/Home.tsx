'use client';

import React from 'react';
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

export function Home() {
  const basePath = useDigitalBasePath();
  const { progress } = useDigitalProgress();
  const totalMinutes = digitalChapters.reduce((sum, c) => sum + c.estimatedMinutes, 0);
  const completed = progress.completedChapters.length;
  const nextLesson =
    digitalChapters.find((c) => !progress.completedChapters.includes(c.id)) ?? digitalChapters[0];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <section className="space-y-5 border-b pb-10" style={{ borderColor: 'var(--dl-border)' }}>
        <div
          className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
          style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-primary)', backgroundColor: 'var(--dl-primary-soft)' }}
        >
          <CircuitBoard className="h-3.5 w-3.5" />
          Gates · circuits · state machines
        </div>
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl" style={{ color: 'var(--dl-text)' }}>
          Switches that think.
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed sm:text-base" style={{ color: 'var(--dl-muted)' }}>
          Eight lessons from a single NAND gate to a working datapath: truth tables, Boolean algebra,
          adders, Karnaugh maps, flip-flops, counters, finite state machines, and the ALU that ties
          combinational logic to control. Every claim in this curriculum is something you can poke in the lab.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`${basePath}/learn/${nextLesson.id}`}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--dl-primary)' }}
          >
            <BookOpen className="h-4 w-4" />
            {completed > 0 ? 'Continue studying' : 'Start studying'}
          </Link>
          <Link
            href={`${basePath}/lab`}
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-[var(--dl-primary-soft)]"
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
      </section>

      <section className="grid gap-3 py-8 sm:grid-cols-4">
        {[
          { value: String(digitalChapters.length), label: 'Lessons' },
          { value: '4', label: 'Interactive labs' },
          { value: String(digitalProblems.length), label: 'Practice drills' },
          { value: `${Math.round((completed / digitalChapters.length) * 100)}%`, label: 'Your progress' },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border p-4" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}>
            <div className="font-mono text-2xl font-black" style={{ color: 'var(--dl-primary)' }}>{m.value}</div>
            <div className="text-xs font-medium" style={{ color: 'var(--dl-muted)' }}>{m.label}</div>
          </div>
        ))}
      </section>

      <section className="space-y-4 border-t pt-8" style={{ borderColor: 'var(--dl-border)' }}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-black tracking-tight" style={{ color: 'var(--dl-text)' }}>The curriculum spine</h2>
          <Link href={`${basePath}/learn`} className="digitalviz-link inline-flex items-center gap-1 text-xs font-bold">
            All lessons <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {digitalChapters.map((chapter) => {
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
            { tab: 'gates', title: 'Gate Playground', text: 'Flip inputs, watch lamps, break XOR into NANDs.' },
            { tab: 'adder', title: 'Ripple-Carry Lab', text: 'Step the carry chain bit by bit; overflow flags included.' },
            { tab: 'karnaugh', title: 'K-Map Minimizer', text: 'Click minterms, get the minimal SOP from Quine–McCluskey.' },
            { tab: 'sequential', title: 'Flip-Flops & FSM', text: 'Clock edges, waveforms, and a traffic-light state machine.' },
          ].map((lab) => (
            <Link
              key={lab.tab}
              href={`${basePath}/lab?lab=${lab.tab}`}
              className="rounded-xl border p-4 transition-colors hover:bg-[var(--dl-primary-soft)]"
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
