'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Database,
  Layers,
  Play,
  RotateCcw,
  Timer,
  Zap,
} from 'lucide-react';
import { REDIS_TOPICS, type RedisTopicCategory } from '../data/topics';
import { REDIS_PROBLEMS } from '../data/problems';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'redisviz_learn_progress';

const TRACKS: {
  id: string;
  label: string;
  summary: string;
  categories: RedisTopicCategory[];
}[] = [
  {
    id: 'core',
    label: 'Track 01 / Engine & core structures',
    summary: 'The single-threaded loop, expiry machinery, encodings, and the five core data structures.',
    categories: ['architecture', 'strings-ttl', 'hashes-lists', 'sets-sorted'],
  },
  {
    id: 'messaging',
    label: 'Track 02 / Messaging & durability',
    summary: 'Pub/Sub delivery, persistence options, and what survives a restart or replica failover.',
    categories: ['messaging'],
  },
  {
    id: 'resilience',
    label: 'Track 03 / Limits & production patterns',
    summary: 'Eviction sampling, cache-aside patterns, rate limiting, cluster slots, and when not to use Redis.',
    categories: ['caching'],
  },
];

const LABS = [
  { href: '/redisviz/structure-lab', title: 'Structure Anatomy', desc: 'Walk hash buckets, listpacks, intsets, and skiplist lanes.', icon: Layers },
  { href: '/redisviz/ttl-lab', title: 'TTL & Eviction', desc: 'Watch expiry sampling and maxmemory eviction policies tick.', icon: Timer },
  { href: '/redisviz/cache-lab', title: 'Cache Patterns', desc: 'Cache-aside hits, misses, stampedes, locks, and jitter.', icon: Database },
];

export default function Learn() {
  const { solved, hydrated, toggleSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);

  const tracks = useMemo(
    () =>
      TRACKS.map((track) => ({
        ...track,
        topics: REDIS_TOPICS.filter((topic) => track.categories.includes(topic.category)),
      })),
    [],
  );

  const nextTopic = REDIS_TOPICS.find((topic) => !solved[topic.id]);
  const percent = Math.round((solvedCount / Math.max(REDIS_TOPICS.length, 1)) * 100);

  return (
    <div className="redis-signal-grid min-h-screen">
      <div className="mx-auto max-w-7xl space-y-10 px-4 pb-20 pt-10 sm:px-6">
        <section className="redis-signal-panel relative overflow-hidden rounded-3xl p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="redis-red-chip inline-flex items-center gap-2 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em]">
                  <Activity className="h-3.5 w-3.5" /> Signal engine operator path
                </span>
                <span className="redis-amber-chip inline-flex items-center gap-2 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em]">
                  15 lessons · 3 tracks
                </span>
              </div>
              <h1 className="text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">
                Tune the in-memory signal path.
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Three tracks sequence the fifteen Redis lessons from the single-threaded command loop
                through data-structure encodings, TTL sampling, eviction, cache patterns, and cluster
                hash slots. Log each lesson, then drive real commands in the labs and challenges.
              </p>
              <div className="flex flex-wrap gap-3">
                {nextTopic && (
                  <Link
                    href={`/redisviz/concepts/${nextTopic.id}`}
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--signal-red-fill)] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    {solvedCount > 0 ? 'Resume signal path' : 'Open lesson 01'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  href="/redisviz/problems"
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-[var(--signal-red)]"
                >
                  <CheckCircle2 className="h-4 w-4 text-[var(--signal-red)]" />
                  {REDIS_PROBLEMS.length} command challenges
                </Link>
                <Link
                  href="/redisviz/playground"
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-[var(--signal-red)]"
                >
                  <Play className="h-4 w-4 text-[var(--signal-red)]" />
                  Playground
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-background/70 p-4">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Signal lock</span>
                <span className="font-mono text-foreground">
                  {hydrated ? `${solvedCount}/${REDIS_TOPICS.length}` : '—'}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-[var(--signal-red)] transition-all duration-300"
                  style={{ width: `${hydrated ? percent : 0}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>Local browser state</span>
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

        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
          <div className="space-y-6">
            {tracks.map((track, trackIndex) => {
              const done = track.topics.filter((topic) => solved[topic.id]).length;
              return (
                <section key={track.id} className="redis-signal-panel rounded-3xl p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--signal-red)]">
                        {track.label}
                      </p>
                      <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                        {track.summary}
                      </p>
                    </div>
                    <span className="redis-amber-chip rounded-full px-2.5 py-1 text-[10px] font-bold">
                      {done}/{track.topics.length} logged
                    </span>
                  </div>

                  <ol className="mt-4 space-y-2.5">
                    {track.topics.map((topic, index) => {
                      const isDone = Boolean(solved[topic.id]);
                      return (
                        <li
                          key={topic.id}
                          className={`flex items-start gap-3 rounded-2xl border p-3.5 transition-colors ${
                            isDone
                              ? 'border-[var(--signal-red-line)] bg-[var(--signal-red-soft)]'
                              : 'border-border bg-background/50'
                          }`}
                        >
                          <span className="mt-0.5 font-mono text-[11px] font-bold text-[var(--signal-red)]">
                            {String(trackIndex * 10 + index + 1).padStart(2, '0')}
                          </span>
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/redisviz/concepts/${topic.id}`}
                              className="text-sm font-semibold leading-snug text-foreground underline-offset-4 hover:underline"
                            >
                              {topic.title}
                            </Link>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {topic.difficulty} · {topic.category}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleSolved(topic.id)}
                            aria-pressed={isDone}
                            aria-label={`${isDone ? 'Clear lesson log' : 'Log lesson complete'}: ${topic.title}`}
                            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isDone
                                ? 'border-[var(--signal-red-fill)] bg-[var(--signal-red-fill)] text-white'
                                : 'border-border text-muted-foreground hover:border-[var(--signal-red)] hover:text-foreground'
                            }`}
                          >
                            {isDone ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              );
            })}
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24">
            <section className="redis-signal-panel rounded-3xl p-5">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-[var(--signal-red)]" />
                <h2 className="text-lg font-bold">Signal laboratories</h2>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Inspect the live store, expiry sampler, and cache-aside traffic instead of reading static diagrams.
              </p>
              <div className="mt-4 space-y-2.5">
                {LABS.map((lab) => {
                  const Icon = lab.icon;
                  return (
                    <Link
                      key={lab.href}
                      href={lab.href}
                      className="group flex items-start gap-3 rounded-2xl border border-border bg-background/50 p-3.5 transition-colors hover:border-[var(--signal-red)]"
                    >
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--signal-red-soft)] text-[var(--signal-red)]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2 text-sm font-bold text-foreground">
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

            <section className="redis-signal-panel rounded-3xl p-5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[var(--signal-red)]" />
                <h2 className="text-lg font-bold">Command challenges</h2>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {REDIS_PROBLEMS.length} hands-on Redis challenges validated against the live store
                state, each with a standalone page and permalink.
              </p>
              <Link
                href="/redisviz/problems"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--signal-red-fill)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90"
              >
                Open challenges <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
