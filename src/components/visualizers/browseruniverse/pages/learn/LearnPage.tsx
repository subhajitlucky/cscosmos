'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Circle,
  Compass,
  Orbit,
  Play,
  RotateCcw,
  ShieldCheck,
  Swords,
} from 'lucide-react';
import { findTopic } from '../../data/topics';
import { usePracticeProgress } from '../../../shared/usePracticeProgress';
import type { TopicSlug } from '../../types/content';

const STORAGE_KEY = 'browseruniverse_learn_progress';

interface OrbitStage {
  id: string;
  orbit: string;
  title: string;
  summary: string;
  icon: typeof Compass;
  topics: { slug: TopicSlug; bridge: string }[];
}

const STAGES: OrbitStage[] = [
  {
    id: 'signal',
    orbit: 'ORBIT_01',
    title: 'Signal arrives',
    summary: 'Bytes become tokens, tokens become a tree, and stylesheets become a computed style map.',
    icon: Compass,
    topics: [
      { slug: 'parsing-tokenization', bridge: 'Watch the tokenizer recover from malformed markup.' },
      { slug: 'css-parsing-stylecalc', bridge: 'Follow selectors through specificity and the cascade.' },
      { slug: 'dom-construction', bridge: 'Assemble the live document tree from parsed nodes.' },
    ],
  },
  {
    id: 'geometry',
    orbit: 'ORBIT_02',
    title: 'Geometry takes shape',
    summary: 'Turn styled nodes into boxes, resolve layout constraints, then paint and composite pixels.',
    icon: Orbit,
    topics: [
      { slug: 'render-tree-layout', bridge: 'Build the render tree and solve box geometry.' },
      { slug: 'paint-composite-raster', bridge: 'Record paint commands and rasterize layers.' },
      { slug: 'gpu-pipeline', bridge: 'Upload textures and composite frames on the GPU.' },
    ],
  },
  {
    id: 'engine',
    orbit: 'ORBIT_03',
    title: 'The engine wakes up',
    summary: 'JavaScript enters the picture: compilation tiers, the event loop, memory, and bindings.',
    icon: Play,
    topics: [
      { slug: 'v8-architecture', bridge: 'Inspect parser, interpreter, and optimizing compiler tiers.' },
      { slug: 'event-loop-microtasks', bridge: 'Interleave tasks, microtasks, and rendering ticks.' },
      { slug: 'garbage-collection', bridge: 'Trace reachability and generational collection.' },
      { slug: 'webidl-bindings', bridge: 'Bridge JavaScript objects to native browser capabilities.' },
    ],
  },
  {
    id: 'platform',
    orbit: 'ORBIT_04',
    title: 'Platform boundaries',
    summary: 'Component encapsulation, protocol inspection, isolation, and the budget that keeps it fast.',
    icon: ShieldCheck,
    topics: [
      { slug: 'shadow-dom-web-components', bridge: 'Encapsulate DOM and styles inside shadow roots.' },
      { slug: 'devtools-protocol', bridge: 'Drive the browser from the protocol behind DevTools.' },
      { slug: 'security-sandboxing', bridge: 'Isolate origins, frames, and untrusted content.' },
      { slug: 'performance-optimizations', bridge: 'Measure main-thread work and protect frame budgets.' },
    ],
  },
];

export default function LearnPage() {
  const { solved, hydrated, toggleSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);

  const ordered = useMemo(() => {
    const list: {
      slug: TopicSlug;
      bridge: string;
      topic: NonNullable<ReturnType<typeof findTopic>>;
      stage: OrbitStage;
    }[] = [];
    for (const stage of STAGES) {
      for (const item of stage.topics) {
        const topic = findTopic(item.slug);
        if (topic) list.push({ ...item, topic, stage });
      }
    }
    return list;
  }, []);

  const nextTopic = ordered.find((item) => !solved[item.slug]) ?? ordered[0];
  const percent = ordered.length
    ? Math.round((solvedCount / ordered.length) * 100)
    : 0;

  return (
    <div className="space-y-12 pb-8">
      <section className="glass relative overflow-hidden rounded-3xl border border-[var(--bu-border)] p-6 sm:p-10">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border bu-border-blue-30" />
        <div className="pointer-events-none absolute -right-4 -top-4 h-36 w-36 rounded-full border bu-border-accent-30" />
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[var(--bu-accent-soft)]">
          Orbital curriculum // 14 beacons
        </p>
        <div className="mt-4 grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
          <div className="space-y-4">
            <h1 className="font-display text-3xl font-bold leading-tight text-[var(--bu-text)] sm:text-4xl md:text-5xl">
              Rendering observatory flight plan.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--bu-text-secondary)] sm:text-base">
              Four orbits connect the browser’s rendering pipeline to its JavaScript runtime and
              platform boundaries. Visit each beacon, witness the embedded visualizer, then log what
              changed in your mental model.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              {nextTopic && (
                <Link
                  href={`/fullstack/browseruniverse/topics/${nextTopic.slug}`}
                  className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-glow"
                >
                  {solvedCount > 0 ? 'Resume flight plan' : 'Launch first beacon'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <Link
                href="/fullstack/browseruniverse/problems"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--bu-border)] bg-[var(--bu-base-70)] px-5 py-2.5 text-sm font-semibold text-[var(--bu-text)] transition-colors hover:border-[var(--bu-accent-blue)]"
              >
                <Swords className="h-4 w-4 text-[var(--bu-accent-blue)]" />
                Pipeline forensics
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--bu-border)] bg-[var(--bu-base-70)] p-4">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--bu-text-muted)]">
              <span>Flight log</span>
              <span className="font-mono text-[var(--bu-text)]">
                {hydrated ? `${percent}%` : '—'}
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--bu-muted)]">
              <div
                className="h-full rounded-full bg-[var(--bu-accent-blue)] transition-all duration-300"
                style={{ width: `${hydrated ? percent : 0}%` }}
              />
            </div>
            <p className="mt-3 font-mono text-xs text-[var(--bu-text-muted)]">
              {solvedCount} / {ordered.length} beacons explored
            </p>
            {solvedCount > 0 && (
              <button
                type="button"
                onClick={resetProgress}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--bu-text-muted)] transition-colors hover:text-[var(--bu-text)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset flight log
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="space-y-8">
        {STAGES.map((stage, stageIndex) => {
          const StageIcon = stage.icon;
          const stageSolved = stage.topics.filter((item) => solved[item.slug]).length;
          return (
            <section
              key={stage.id}
              className="rounded-3xl border border-[var(--bu-border)] bg-[var(--bu-surface-card)] p-5 sm:p-7"
            >
              <div className="flex flex-col gap-3 border-b border-[var(--bu-border-subtle)] pb-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border bu-border-blue-40 bg-[var(--bu-base-70)] text-[var(--bu-accent-blue)]">
                    <StageIcon className="h-5 w-5" />
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--bu-accent)] font-mono text-[9px] font-bold text-white">
                      {stageIndex + 1}
                    </span>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--bu-accent-soft)]">
                      {stage.orbit}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold text-[var(--bu-text)]">
                      {stage.title}
                    </h2>
                    <p className="mt-1 max-w-2xl text-sm text-[var(--bu-text-secondary)]">
                      {stage.summary}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-[var(--bu-border)] bg-[var(--bu-base-70)] px-3 py-1 font-mono text-[11px] text-[var(--bu-text-muted)]">
                  {stageSolved}/{stage.topics.length} explored
                </span>
              </div>

              <div className="mt-5 grid gap-3 lg:grid-cols-2">
                {stage.topics.map((item, index) => {
                  const topic = findTopic(item.slug);
                  if (!topic) return null;
                  const isDone = Boolean(solved[item.slug]);
                  return (
                    <div
                      key={item.slug}
                      className={`flex items-start gap-3 rounded-2xl border p-4 transition-colors ${
                        isDone
                          ? 'bu-border-blue-50 bu-bg-blue-05'
                          : 'border-[var(--bu-border)] bg-[var(--bu-base-70)] hover:bu-border-accent-50'
                      }`}
                    >
                      <span className="mt-0.5 font-mono text-[11px] font-bold text-[var(--bu-accent-blue)]">
                        {String(stageIndex * 10 + index + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/fullstack/browseruniverse/topics/${item.slug}`}
                          className="text-sm font-semibold text-[var(--bu-text)] underline-offset-4 hover:underline sm:text-base"
                        >
                          {topic.title}
                        </Link>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--bu-text-muted)]">
                          {item.bridge}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleSolved(item.slug)}
                        aria-pressed={isDone}
                        aria-label={`${isDone ? 'Remove beacon log' : 'Log beacon explored'}: ${topic.title}`}
                        className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          isDone
                            ? 'border-[var(--bu-accent-blue)] bg-[var(--bu-accent-blue)] text-[#081226]'
                            : 'border-[var(--bu-border)] text-[var(--bu-text-muted)] hover:border-[var(--bu-accent-blue)] hover:text-[var(--bu-text)]'
                        }`}
                      >
                        {isDone ? <Check className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <section className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-[var(--bu-border)] bg-[var(--bu-base-70)] p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--bu-accent-soft)]">
            Next transmission
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[var(--bu-text)]">
            Ready to diagnose a broken pipeline?
          </h2>
          <p className="mt-1 text-sm text-[var(--bu-text-secondary)]">
            Twelve browser incident traces — from foster parenting to shadow DOM isolation.
          </p>
        </div>
        <Link
          href="/fullstack/browseruniverse/problems"
          className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white"
        >
          Open forensics lab
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}
