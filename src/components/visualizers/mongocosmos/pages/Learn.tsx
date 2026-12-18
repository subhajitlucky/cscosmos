'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Compass,
  Cpu,
  GitMerge,
  Layers,
  Network,
  RotateCcw,
  Server,
} from 'lucide-react';
import { MONGO_TOPICS } from '../data/topics';
import { MONGO_PROBLEMS } from '../data/problems';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'mongocosmos_learn_progress';

const ATLAS_SECTIONS = [
  {
    id: 'bson-storage',
    index: 'A1',
    title: 'Documents & BSON',
    summary: 'Wire format, 16MB limits, field-name overhead, ObjectIds, embedding vs referencing.',
    category: 'bson-storage',
  },
  {
    id: 'wiredtiger',
    index: 'A2',
    title: 'WiredTiger architecture',
    summary: 'B-tree pages, cache eviction, checkpoints, journaling, and MVCC snapshots.',
    category: 'wiredtiger',
  },
  {
    id: 'indexing',
    index: 'A3',
    title: 'Indexes & query planner',
    summary: 'B-tree index bounds, ESR rules, covered queries, and explain plans.',
    category: 'indexing',
  },
  {
    id: 'aggregation',
    index: 'A4',
    title: 'Aggregation pipelines',
    summary: 'Stage order, $lookup, $group accumulators, $unwind, and memory limits.',
    category: 'aggregation',
  },
  {
    id: 'distributed',
    index: 'A5',
    title: 'Replication & sharding',
    summary: 'Raft elections, replica sets, write concern, mongos routing, and chunk migrations.',
    category: 'distributed',
  },
];

const LABS = [
  { href: '/mongocosmos/wiredtiger-lab', title: 'WiredTiger Cache Lab', desc: 'Evict dirty pages, checkpoint, and inspect journal LSN.', icon: Cpu },
  { href: '/mongocosmos/agg-lab', title: 'Aggregation Pipeline Lab', desc: 'Stream documents through $match, $group, and $lookup stages.', icon: Layers },
  { href: '/mongocosmos/replica-lab', title: 'Raft Replica Lab', desc: 'Crash the primary and watch term-based elections complete.', icon: Server },
  { href: '/mongocosmos/sharding-lab', title: 'Sharding Router Lab', desc: 'Route targeted queries versus scatter-gather across shards.', icon: Network },
];

export default function Learn() {
  const { solved, hydrated, toggleSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);

  const sections = useMemo(
    () =>
      ATLAS_SECTIONS.map((section) => ({
        ...section,
        topics: MONGO_TOPICS.filter((topic) => topic.category === section.category),
      })),
    [],
  );

  const nextTopic = MONGO_TOPICS.find((topic) => !solved[topic.id]);
  const percent = Math.round((solvedCount / Math.max(MONGO_TOPICS.length, 1)) * 100);

  return (
    <div className="atlas-grid-paper min-h-screen">
      <div className="mx-auto max-w-7xl space-y-10 px-4 pb-20 pt-10 sm:px-6">
        <section className="atlas-sheet relative overflow-hidden rounded-2xl p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="atlas-leaf-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em]">
                  <Compass className="h-3.5 w-3.5" /> Document atlas · 50 fields
                </span>
                <span className="rounded-full border border-border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Five collection sections
                </span>
              </div>
              <h1 className="text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">
                Map the document engine from BSON bytes to Raft quorum.
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Five sections trace how a MongoDB cluster stores and serves a document: binary
                encoding, WiredTiger cache and checkpoints, index bounds, aggregation pipelines, and
                distributed replica/shard topology. Log each field note as you go.
              </p>
              <div className="flex flex-wrap gap-3">
                {nextTopic && (
                  <Link
                    href={`/mongocosmos/concepts/${nextTopic.id}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                  >
                    {solvedCount > 0 ? 'Resume atlas' : 'Open note 01'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  href="/mongocosmos/problems"
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary"
                >
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  Practice {MONGO_PROBLEMS.length}
                </Link>
                <Link
                  href="/mongocosmos/concepts"
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary"
                >
                  <BookOpen className="h-4 w-4 text-primary" />
                  Full catalog
                </Link>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-background/70 p-4">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Atlas field log</span>
                <span className="font-mono text-foreground">
                  {hydrated ? `${solvedCount}/${MONGO_TOPICS.length}` : '—'}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-[var(--atlas-leaf)] transition-all duration-300"
                  style={{ width: `${hydrated ? percent : 0}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>Saved locally</span>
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
          <div className="space-y-5">
            {sections.map((section) => {
              const done = section.topics.filter((topic) => solved[topic.id]).length;
              return (
                <section key={section.id} className="atlas-sheet rounded-2xl p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                    <div className="flex items-start gap-4">
                      <span className="atlas-leaf-chip inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold">
                        {section.index}
                      </span>
                      <div>
                        <h2 className="text-xl font-bold">{section.title}</h2>
                        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                          {section.summary}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[10px] text-muted-foreground">
                      {done}/{section.topics.length} logged
                    </span>
                  </div>

                  <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                    {section.topics.map((topic) => {
                      const isDone = Boolean(solved[topic.id]);
                      return (
                        <li
                          key={topic.id}
                          className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                            isDone
                              ? 'border-[var(--atlas-leaf-line)] bg-[var(--atlas-leaf-tint)]'
                              : 'border-border bg-background/50'
                          }`}
                        >
                          <span className="mt-0.5 font-mono text-[11px] font-bold text-primary">
                            {String(topic.topicNumber).padStart(2, '0')}
                          </span>
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/mongocosmos/concepts/${topic.id}`}
                              className="text-sm font-semibold leading-snug text-foreground underline-offset-4 hover:underline"
                            >
                              {topic.title}
                            </Link>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {topic.difficulty}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleSolved(topic.id)}
                            aria-pressed={isDone}
                            aria-label={`${isDone ? 'Remove field log' : 'Log field note'}: ${topic.title}`}
                            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isDone
                                ? 'border-[var(--atlas-leaf)] bg-[var(--atlas-leaf)] text-[#07130d]'
                                : 'border-border text-muted-foreground hover:border-primary hover:text-foreground'
                            }`}
                          >
                            {isDone ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24">
            <section className="atlas-sheet rounded-2xl p-5">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" />
                <h2 className="text-lg font-bold">Engine laboratories</h2>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Pair each atlas section with a live simulation of the underlying storage or cluster.
              </p>
              <div className="mt-4 space-y-2.5">
                {LABS.map((lab) => {
                  const Icon = lab.icon;
                  return (
                    <Link
                      key={lab.href}
                      href={lab.href}
                      className="group flex items-start gap-3 rounded-xl border border-border bg-background/50 p-3.5 transition-colors hover:border-primary"
                    >
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--atlas-leaf-tint)] text-primary">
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

            <section className="atlas-sheet rounded-2xl p-5">
              <div className="flex items-center gap-2">
                <GitMerge className="h-4 w-4 text-primary" />
                <h2 className="text-lg font-bold">MQL field practice</h2>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {MONGO_PROBLEMS.length} hands-on find and aggregation challenges evaluated against
                in-memory collections, each with a standalone page.
              </p>
              <Link
                href="/mongocosmos/problems"
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                Open MQL problems <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
