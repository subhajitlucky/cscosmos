'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Cpu,
  FlaskConical,
  Layers,
  RotateCcw,
  Terminal,
  Waves,
} from 'lucide-react';
import { NODE_TOPICS } from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'nodecosmos_learn_progress';

const STAGES = [
  {
    id: 'foundations',
    label: '01 / Reactor foundations',
    summary: 'How V8 and libuv share the process, why Node differs from the browser, and how the runtime boots.',
    lessons: [1, 2, 3, 4],
  },
  {
    id: 'engine',
    label: '02 / Engine internals',
    summary: 'V8 tiers, libuv, the execution model, and the event-driven architecture at the center of Node.',
    lessons: [5, 6, 7, 8],
  },
  {
    id: 'io',
    label: '03 / I/O & async behavior',
    summary: 'Blocking versus non-blocking calls and the exact synchronous-to-asynchronous execution handoff.',
    lessons: [9, 10],
  },
  {
    id: 'tooling',
    label: '04 / Runtime toolchain',
    summary: 'Install runtimes cleanly and manage multiple Node versions without breaking global packages.',
    lessons: [11, 12],
  },
];

const LABS = [
  {
    href: '/nodecosmos/event-loop',
    title: '6-phase Event Loop',
    desc: 'Step timers, poll, check, close, and microtask drains tick by tick.',
    icon: Activity,
  },
  {
    href: '/nodecosmos/streams-lab',
    title: 'Streams & backpressure',
    desc: 'Watch highWaterMark fill and drain across readable and writable buffers.',
    icon: Waves,
  },
  {
    href: '/nodecosmos/thread-pool',
    title: 'Thread pool queue',
    desc: 'Saturate the four libuv workers and observe queued fs/crypto work.',
    icon: Cpu,
  },
  {
    href: '/nodecosmos/memory-lab',
    title: 'V8 memory & GC',
    desc: 'Inspect new space, old space, and allocation pressure interactively.',
    icon: Layers,
  },
];

export default function LearnPage() {
  const { solved, hydrated, toggleSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);

  const lessonMap = useMemo(() => {
    const map = new Map<number, (typeof NODE_TOPICS)[number]>();
    NODE_TOPICS.filter((topic) => topic.number <= 12).forEach((topic) => {
      map.set(topic.number, topic);
    });
    return map;
  }, []);

  const allLessonIds = STAGES.flatMap((stage) => stage.lessons);
  const nextLesson = allLessonIds
    .map((number) => lessonMap.get(number))
    .find((topic) => topic && !solved[topic.id]);
  const percent = Math.round((solvedCount / Math.max(allLessonIds.length, 1)) * 100);

  return (
    <div className="node-reactor-grid min-h-screen">
      <div className="mx-auto max-w-7xl space-y-10 px-4 pb-20 pt-10 sm:px-6">
        <section className="node-reactor-shell relative overflow-hidden rounded-3xl p-6 sm:p-10">
          <div className="pointer-events-none absolute -right-14 -top-14 hidden h-56 w-56 rounded-full border border-[var(--node-jade-line)] sm:block" aria-hidden />
          <div className="pointer-events-none absolute -right-5 -top-5 hidden h-36 w-36 rounded-full border border-[var(--node-jade-line)] sm:block" aria-hidden />
          <div className="relative grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="node-jade-chip inline-flex items-center gap-2 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em]">
                  <Terminal className="h-3.5 w-3.5" /> Libuv reactor room
                </span>
                <span className="node-amber-chip inline-flex items-center gap-2 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em]">
                  Curated operator path
                </span>
              </div>
              <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl md:text-5xl">
                Follow a request through the Node &amp; libuv reactor.
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Four short stages combine the twelve fully authored runtime lessons with the phase
                dial, backpressure pipe, thread-pool queue, and memory control panels. Log each
                lesson, then validate the model in the problem arena.
              </p>
              <div className="flex flex-wrap gap-3">
                {nextLesson && (
                  <Link
                    href={`/nodecosmos/concepts/${nextLesson.id}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-800"
                  >
                    {solvedCount > 0 ? 'Resume operator path' : 'Start with lesson 1'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  href="/nodecosmos/problems"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-bold text-foreground transition-colors hover:border-emerald-600"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Open problem arena
                </Link>
                <Link
                  href="/nodecosmos/lab"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-bold text-foreground transition-colors hover:border-emerald-600"
                >
                  <FlaskConical className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Runtime lab
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-background/80 p-4">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Operator log</span>
                <span className="font-mono text-foreground">
                  {hydrated ? `${solvedCount}/${allLessonIds.length}` : '—'}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${hydrated ? percent : 0}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>Stored in this browser</span>
                {solvedCount > 0 && (
                  <button
                    type="button"
                    onClick={resetProgress}
                    className="inline-flex items-center gap-1 font-semibold hover:text-foreground"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-5">
            {STAGES.map((stage) => {
              const stageDone = stage.lessons.filter((number) => {
                const topic = lessonMap.get(number);
                return topic ? solved[topic.id] : false;
              }).length;
              return (
                <section key={stage.id} className="node-reactor-shell rounded-3xl p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-emerald-700 dark:text-emerald-400">
                        {stage.label}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {stage.summary}
                      </p>
                    </div>
                    <span className="node-jade-chip rounded-full px-2.5 py-1 text-[10px] font-bold">
                      {stageDone}/{stage.lessons.length} logged
                    </span>
                  </div>

                  <ul className="mt-4 space-y-2.5">
                    {stage.lessons.map((number) => {
                      const topic = lessonMap.get(number);
                      if (!topic) return null;
                      const done = Boolean(solved[topic.id]);
                      return (
                        <li
                          key={topic.id}
                          className={`flex items-start gap-3 rounded-2xl border p-3.5 transition-colors ${
                            done
                              ? 'border-emerald-500/40 bg-emerald-500/5'
                              : 'border-border bg-background/60'
                          }`}
                        >
                          <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-card font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                            {String(topic.number).padStart(2, '0')}
                          </span>
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/nodecosmos/concepts/${topic.id}`}
                              className="text-sm font-bold text-foreground underline-offset-4 hover:underline"
                            >
                              {topic.title.replace(/^\d+\.\s*/, '')}
                            </Link>
                            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                              {topic.moduleName} · {topic.level}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleSolved(topic.id)}
                            aria-pressed={done}
                            aria-label={`${done ? 'Mark lesson unlogged' : 'Log lesson complete'}: ${topic.title}`}
                            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                              done
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-border text-muted-foreground hover:border-emerald-600 hover:text-foreground'
                            }`}
                          >
                            {done ? <Check className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>

          <aside className="space-y-5">
            <section className="node-reactor-shell rounded-3xl p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-lg font-bold">Simulation control panels</h2>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Pair each stage with a live runtime instrument instead of reading static diagrams.
              </p>
              <div className="mt-4 space-y-2.5">
                {LABS.map((lab) => {
                  const Icon = lab.icon;
                  return (
                    <Link
                      key={lab.href}
                      href={lab.href}
                      className="group flex items-start gap-3 rounded-2xl border border-border bg-background/60 p-3.5 transition-colors hover:border-emerald-600"
                    >
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2 text-sm font-bold text-foreground group-hover:text-emerald-700 dark:group-hover:text-emerald-300">
                          {lab.title}
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                          {lab.desc}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>

            <section className="node-reactor-shell rounded-3xl p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-lg font-bold">Prove the mental model</h2>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                15 multiple-choice incident questions cover microtask priority, thread-pool
                exhaustion, stream backpressure, slab allocation, AsyncLocalStorage, and graceful
                teardown. Each problem also has a standalone page for sharing or reviewing.
              </p>
              <Link
                href="/nodecosmos/problems"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
              >
                Practice all 15 problems <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
