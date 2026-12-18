'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Database,
  GitMerge,
  Play,
  RotateCcw,
  Table2,
  Terminal,
} from 'lucide-react';
import { SQL_TOPICS } from '../data/topics';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'sqlcosmos_learn_progress';

const CHAPTERS = [
  {
    id: 'foundations',
    number: '01',
    title: 'Relational foundations',
    summary: 'Model tables, keys, constraints, expressions, and aggregation from first principles.',
    category: 'foundations',
  },
  {
    id: 'indexing',
    number: '02',
    title: 'Indexes & storage pages',
    summary: 'B+ trees, composite column order, covering indexes, and page-level traversal.',
    category: 'indexing',
  },
  {
    id: 'query-execution',
    number: '03',
    title: 'Query execution & optimizer',
    summary: 'Joins, EXPLAIN plans, cost estimates, window functions, and distributed execution.',
    category: 'query-execution',
  },
  {
    id: 'transactions',
    number: '04',
    title: 'Transactions & concurrency',
    summary: 'ACID, isolation anomalies, MVCC, locks, write skew, and recovery.',
    category: 'transactions',
  },
  {
    id: 'architecture',
    number: '05',
    title: 'Storage architecture',
    summary: 'Schemas, replication, partitioning, materialized views, and operational trade-offs.',
    category: 'architecture',
  },
];

const LABS = [
  { href: '/sqlcosmos/index-lab', title: 'B+ Tree Index Lab', desc: 'Step branch and leaf pages for a point lookup.', icon: Table2 },
  { href: '/sqlcosmos/explain-lab', title: 'EXPLAIN Plan Lab', desc: 'Compare sequential scans against index-only scans.', icon: Play },
  { href: '/sqlcosmos/joins-lab', title: 'Physical Joins Lab', desc: 'Nested loop, hash build/probe, and merge join lockstep.', icon: GitMerge },
  { href: '/sqlcosmos/playground', title: 'SQL Playground', desc: 'Run queries against in-memory tables in the browser.', icon: Terminal },
];

export default function Learn() {
  const { solved, hydrated, toggleSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);

  const chapters = useMemo(
    () =>
      CHAPTERS.map((chapter) => ({
        ...chapter,
        topics: SQL_TOPICS.filter((topic) => topic.category === chapter.category),
      })),
    [],
  );

  const nextTopic = SQL_TOPICS.find((topic) => !solved[topic.id]);
  const percent = Math.round((solvedCount / Math.max(SQL_TOPICS.length, 1)) * 100);

  return (
    <div className="sql-ledger-ruled min-h-screen">
      <div className="mx-auto max-w-7xl space-y-10 px-4 pb-20 pt-10 sm:px-6">
        <section className="sql-ledger-shell rounded-2xl p-6 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="sql-stamp-chip rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em]">
                  <Database className="mr-1.5 inline h-3.5 w-3.5" />
                  Relational ledger · 50 entries
                </span>
                <span className="sql-brass-chip rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em]">
                  Archived curriculum
                </span>
              </div>
              <h1 className="text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">
                The relational ledger, chapter by chapter.
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Five archival chapters take you from relational modeling and SQL predicates through
                B+ tree pages, optimizer cost decisions, MVCC concurrency, and storage architecture.
                Mark entries as read, then verify the mechanics in the labs and query arena.
              </p>
              <div className="flex flex-wrap gap-3">
                {nextTopic && (
                  <Link
                    href={`/sqlcosmos/concepts/${nextTopic.id}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
                  >
                    {solvedCount > 0 ? 'Continue ledger' : 'Open entry 01'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  href="/sqlcosmos/problems"
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary"
                >
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  Practice arena (100)
                </Link>
                <Link
                  href="/sqlcosmos/concepts"
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary"
                >
                  <BookOpen className="h-4 w-4 text-primary" />
                  Concept catalog
                </Link>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-background/70 p-4">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Reading register</span>
                <span className="font-mono text-foreground">
                  {hydrated ? `${solvedCount}/${SQL_TOPICS.length}` : '—'}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-[var(--sql-stamp)] transition-all duration-300"
                  style={{ width: `${hydrated ? percent : 0}%` }}
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>Local browser register</span>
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

        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-start">
          <div className="space-y-6">
            {chapters.map((chapter) => {
              const done = chapter.topics.filter((topic) => solved[topic.id]).length;
              return (
                <section key={chapter.id} className="sql-ledger-shell rounded-2xl p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                    <div className="flex items-start gap-4">
                      <span className="sql-stamp-chip inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold">
                        {chapter.number}
                      </span>
                      <div>
                        <h2 className="text-xl font-bold">{chapter.title}</h2>
                        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                          {chapter.summary}
                        </p>
                      </div>
                    </div>
                    <span className="sql-brass-chip rounded-md px-2.5 py-1 text-[10px] font-bold">
                      {done}/{chapter.topics.length} read
                    </span>
                  </div>

                  <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                    {chapter.topics.map((topic) => {
                      const isDone = Boolean(solved[topic.id]);
                      return (
                        <li
                          key={topic.id}
                          className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                            isDone
                              ? 'border-[var(--sql-stamp-line)] bg-[var(--sql-stamp-soft)]'
                              : 'border-border bg-background/50'
                          }`}
                        >
                          <span className="mt-0.5 font-mono text-[11px] font-bold text-[var(--sql-stamp)]">
                            {String(topic.topicNumber).padStart(2, '0')}
                          </span>
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/sqlcosmos/concepts/${topic.id}`}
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
                            aria-label={`${isDone ? 'Mark entry unread' : 'Mark entry read'}: ${topic.title}`}
                            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors ${
                              isDone
                                ? 'border-[var(--sql-stamp)] bg-[var(--sql-stamp)] text-white'
                                : 'border-border text-muted-foreground hover:border-[var(--sql-stamp)] hover:text-foreground'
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
            <section className="sql-ledger-shell rounded-2xl p-5">
              <div className="flex items-center gap-2">
                <Play className="h-4 w-4 text-[var(--sql-stamp)]" />
                <h2 className="text-lg font-bold">Query laboratories</h2>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Inspect the physical structures behind each chapter instead of memorizing diagrams.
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
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--sql-stamp-soft)] text-[var(--sql-stamp)]">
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

            <section className="sql-ledger-shell rounded-2xl p-5">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[var(--sql-stamp)]" />
                <h2 className="text-lg font-bold">Practice ledger</h2>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                100 SQL challenges with live in-memory evaluation, hints, and per-problem pages for
                sharing or review.
              </p>
              <Link
                href="/sqlcosmos/problems"
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                Open SQL practice <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
