'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  GitMerge,
  HelpCircle,
  Play,
  Sparkles,
  Table2,
  Terminal,
} from 'lucide-react';
import { SQL_TOPICS } from '../data/topics';
import { SQL_FLASHCARDS } from '../data/flashcards';
import { SQL_PROBLEMS } from '../data/problems';

const CHAPTERS = [
  { number: '01', title: 'Foundations', body: 'Relational modeling, constraints, expressions, joins, and aggregation.', count: 10 },
  { number: '02', title: 'Indexes & pages', body: 'B+ tree traversal, composite key order, covering indexes, and selectivity.', count: 10 },
  { number: '03', title: 'Optimizer & joins', body: 'EXPLAIN plans, cost estimates, nested loop, hash, and merge joins.', count: 10 },
  { number: '04', title: 'Transactions', body: 'ACID, isolation levels, MVCC visibility, locks, and write skew.', count: 10 },
  { number: '05', title: 'Architecture', body: 'Schemas, replication, partitioning, materialized views, and operations.', count: 10 },
];

export default function Home() {
  return (
    <div className="space-y-16 pb-24 max-w-7xl mx-auto px-4 sm:px-6 pt-10">
      {/* Hero Section */}
      <section className="space-y-6 max-w-4xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-border/80 bg-muted/30 text-muted-foreground font-mono text-xs">
          <Database className="w-3.5 h-3.5 text-foreground" />
          <span>Relational engine architecture &amp; visualizers</span>
        </div>

        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground leading-tight">
          Master the SQL &amp; Database Engine
        </h1>

        <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-3xl mx-auto">
          Interactive visualizers for B+ Tree disk page traversal, composite index selectivity,
          cost-based EXPLAIN plans, physical join algorithms, MVCC tuple versions, and ACID
          transaction anomalies. Work through fifty ledger chapters, run the execution labs, then
          solve {SQL_PROBLEMS.length} evaluated query challenges.
        </p>

        {/* Hero Actions (One Primary, One Secondary) */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/sqlcosmos/concepts"
            className="px-5 py-2.5 rounded-lg bg-foreground hover:bg-foreground/90 text-background font-semibold text-xs transition-colors shadow-xs flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4" />
            <span>Explore {SQL_TOPICS.length} Concepts</span>
          </Link>

          <Link
            href="/sqlcosmos/learn"
            className="px-5 py-2.5 rounded-lg border border-border bg-card hover:bg-muted/40 text-foreground font-semibold text-xs transition-colors shadow-xs flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-[var(--sql-stamp)]" />
            <span>Learning Ledger</span>
          </Link>

          <Link
            href="/sqlcosmos/playground"
            className="px-5 py-2.5 rounded-lg border border-border bg-card hover:bg-muted/40 text-foreground font-semibold text-xs transition-colors shadow-xs flex items-center gap-2"
          >
            <Terminal className="w-4 h-4" />
            <span>SQL Playground</span>
          </Link>
        </div>

        {/* Engine Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-border/60">
          <div className="p-3.5 rounded-xl border border-border bg-card text-left">
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground">{SQL_TOPICS.length}</div>
            <div className="text-xs text-muted-foreground font-medium">Ledger chapters</div>
          </div>
          <div className="p-3.5 rounded-xl border border-border bg-card text-left">
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground">4</div>
            <div className="text-xs text-muted-foreground font-medium">Interactive labs</div>
          </div>
          <div className="p-3.5 rounded-xl border border-border bg-card text-left">
            <div className="text-xl sm:text-2xl font-bold font-mono text-foreground">O(log N)</div>
            <div className="text-xs text-muted-foreground font-medium">B+ Tree stepper</div>
          </div>
          <div className="p-3.5 rounded-xl border border-border bg-card text-left">
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground">{SQL_FLASHCARDS.length}</div>
            <div className="text-xs text-muted-foreground font-medium">Senior flashcards</div>
          </div>
        </div>
      </section>

      {/* Navigation Cards */}
      <section className="grid sm:grid-cols-3 gap-6 pt-4">
        <Link
          href="/sqlcosmos/concepts"
          className="p-6 rounded-xl bg-card border border-border hover:border-foreground/40 shadow-xs transition-colors space-y-3 group"
        >
          <div className="w-9 h-9 rounded-lg border border-border bg-muted/50 text-foreground flex items-center justify-center font-bold">
            <BookOpen className="w-4 h-4" />
          </div>
          <h2 className="text-base font-bold text-foreground group-hover:underline">
            {SQL_TOPICS.length} Core Concepts
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Relational algebra, physical page layout, B+ Tree split mechanics, Cost-Based Optimizer
            selectivity, and WAL ARIES recovery.
          </p>
        </Link>

        <Link
          href="/sqlcosmos/problems"
          className="p-6 rounded-xl bg-card border border-border hover:border-foreground/40 shadow-xs transition-colors space-y-3 group"
        >
          <div className="w-9 h-9 rounded-lg border border-border bg-muted/50 text-foreground flex items-center justify-center font-bold">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <h2 className="text-base font-bold text-foreground group-hover:underline">
            {SQL_PROBLEMS.length} Practice Challenges
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Solve structured query challenges with automated in-memory AST execution, timing
            measurements, and standalone per-problem pages.
          </p>
        </Link>

        <Link
          href="/sqlcosmos/flashcards"
          className="p-6 rounded-xl bg-card border border-border hover:border-foreground/40 shadow-xs transition-colors space-y-3 group"
        >
          <div className="w-9 h-9 rounded-lg border border-border bg-muted/50 text-foreground flex items-center justify-center font-bold">
            <HelpCircle className="w-4 h-4" />
          </div>
          <h2 className="text-base font-bold text-foreground group-hover:underline">
            Senior Engineering Flashcards
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {SQL_FLASHCARDS.length} high-yield database interview questions on Write Skew,
            Serializable Snapshot Isolation, and deadlocks.
          </p>
        </Link>
      </section>

      {/* Ledger learning path */}
      <section className="space-y-5 border-t border-border/60 pt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--sql-stamp)]">
              Ordered curriculum
            </p>
            <h2 className="mt-1 text-2xl font-bold text-foreground">Five ledger chapters</h2>
          </div>
          <Link
            href="/sqlcosmos/learn"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sql-stamp)] underline-offset-4 hover:underline"
          >
            Open learning ledger <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {CHAPTERS.map((chapter) => (
            <Link
              key={chapter.number}
              href="/sqlcosmos/learn"
              className="sql-ledger-shell rounded-xl p-4 transition-colors hover:border-primary"
            >
              <div className="flex items-center justify-between">
                <span className="sql-stamp-chip rounded-md px-2 py-0.5 text-[10px] font-bold">
                  {chapter.number}
                </span>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {chapter.count} entries
                </span>
              </div>
              <h3 className="mt-3 text-base font-bold text-foreground">{chapter.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{chapter.body}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Labs */}
      <section className="space-y-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--sql-stamp)]">
            Interactive laboratories
          </p>
          <h2 className="mt-1 text-2xl font-bold text-foreground">Inspect the engine, not just the syntax</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: '/sqlcosmos/index-lab',
              title: 'B+ Tree Index Lab',
              body: 'Walk branch and leaf pages, split nodes, and follow heap pointers for a point lookup.',
              icon: Table2,
            },
            {
              href: '/sqlcosmos/explain-lab',
              title: 'EXPLAIN Plan Lab',
              body: 'Compare sequential scans, index scans, bitmap scans, and index-only scans with cost weights.',
              icon: Play,
            },
            {
              href: '/sqlcosmos/joins-lab',
              title: 'Physical Joins Lab',
              body: 'Step nested loop, hash build/probe, and merge join lockstep over real tuple sets.',
              icon: GitMerge,
            },
            {
              href: '/sqlcosmos/playground',
              title: 'SQL Playground',
              body: 'Run queries against in-memory tables with instant result sets and execution feedback.',
              icon: Terminal,
            },
          ].map((lab) => {
            const Icon = lab.icon;
            return (
              <Link
                key={lab.href}
                href={lab.href}
                className="sql-ledger-shell group rounded-xl p-5 transition-colors hover:border-primary"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--sql-stamp-soft)] text-[var(--sql-stamp)]">
                  <Icon className="h-4 w-4" />
                </span>
                <h3 className="mt-3 text-base font-bold text-foreground group-hover:text-[var(--sql-stamp)]">
                  {lab.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{lab.body}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Practice CTA */}
      <section className="sql-ledger-shell flex flex-col items-start justify-between gap-5 rounded-2xl p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--sql-stamp)]">
            Query arena
          </p>
          <h2 className="mt-1 text-2xl font-bold text-foreground">
            Write it, execute it, validate every tuple.
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Every challenge runs against an in-memory relational engine and verifies the exact rows
            and columns expected. Progress is saved locally, and each problem has a standalone page.
          </p>
        </div>
        <Link
          href="/sqlcosmos/problems"
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          Start practicing <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}
