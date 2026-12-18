'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Code2,
  Compass,
  FlaskConical,
  RotateCcw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { rustConcepts } from '../data/concepts';
import { rustProblems } from '../data/problems';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'rustviz_learn_progress';

const STAGES = [
  {
    index: '01',
    title: 'Syntax & error blueprint',
    summary: 'Bindings, control flow, ownership-adjacent syntax, traits, closures, and error design.',
    categories: ['Foundations & Syntax', 'Error Handling & Closures'],
  },
  {
    index: '02',
    title: 'Ownership & lifetime gates',
    summary: 'Move semantics, stack/heap frames, aliasing rules, borrow checking, and lifetime annotations.',
    categories: ['Ownership & Memory', 'Lifetimes & Scopes'],
  },
  {
    index: '03',
    title: 'Abstraction & data flow',
    summary: 'Generics, trait objects, collections, iterators, and zero-cost abstraction boundaries.',
    categories: ['Generics & Traits', 'Collections & Iterators'],
  },
  {
    index: '04',
    title: 'Smart pointers & concurrency',
    summary: 'Box/Rc/Arc/RefCell layouts, threads, Send/Sync, async internals, and shared-state patterns.',
    categories: ['Smart Pointers & Memory', 'Concurrency & Systems'],
  },
];

const LAB_LINKS = [
  { href: '/rustviz/lab', label: 'Simulation lab hub' },
  { href: '/rustviz/ownership-lab', label: 'Ownership lab' },
  { href: '/rustviz/borrow-checker', label: 'Borrow checker lab' },
  { href: '/rustviz/concurrency-lab', label: 'Concurrency lab' },
];

export function Learn() {
  const { solved, hydrated, toggleSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);

  const staged = useMemo(
    () =>
      STAGES.map((stage) => ({
        ...stage,
        categories: stage.categories.map((category) => ({
          category,
          concepts: rustConcepts
            .filter((concept) => concept.category === category)
            .sort((a, b) => a.number - b.number),
        })),
      })),
    [],
  );

  const total = rustConcepts.length;
  const nextConcept = rustConcepts.find((concept) => !solved[concept.id]);
  const percent = Math.round((solvedCount / Math.max(total, 1)) * 100);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 pb-24 pt-10 sm:px-6">
      <section className="rust-card relative overflow-hidden rounded-2xl p-6 sm:p-9">
        <div className="rust-grid-pattern pointer-events-none absolute inset-0 opacity-70" aria-hidden />
        <div className="relative grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-md border border-[var(--rust-primary-border)] bg-[var(--rust-primary-light)] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rust-primary-text)]">
              <Compass className="h-3.5 w-3.5" /> Oxide schematic · 100 concepts
            </div>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[var(--rust-text)] sm:text-4xl md:text-5xl">
              Trace Rust from syntax to fearless concurrency.
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--rust-muted)] sm:text-base">
              Four schematic stages sequence all 100 concepts across ownership gates, lifetime
              constraints, trait abstractions, and concurrency primitives. Log each blueprint as you
              finish it, then verify the model in the labs and 100-problem bank.
            </p>
            <div className="flex flex-wrap gap-3">
              {nextConcept && (
                <Link
                  href={`/rustviz/concepts/${nextConcept.slug}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--rust-primary-fill)] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[var(--rust-primary-fill-hover)]"
                >
                  {solvedCount > 0 ? 'Resume schematic' : 'Open concept 01'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <Link
                href="/rustviz/problems"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--rust-border)] bg-[var(--rust-surface)] px-5 py-2.5 text-sm font-bold text-[var(--rust-text)] transition-colors hover:border-[var(--rust-primary-border)]"
              >
                <Code2 className="h-4 w-4 text-[var(--rust-primary-text)]" />
                {rustProblems.length} problems
              </Link>
              <Link
                href="/rustviz/lab"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--rust-border)] bg-[var(--rust-surface)] px-5 py-2.5 text-sm font-bold text-[var(--rust-text)] transition-colors hover:border-[var(--rust-primary-border)]"
              >
                <FlaskConical className="h-4 w-4 text-[var(--rust-primary-text)]" />
                Simulation lab
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--rust-border)] bg-[var(--rust-surface-2)] p-4">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--rust-muted)]">
              <span>Blueprint log</span>
              <span className="font-mono text-[var(--rust-text)]">
                {hydrated ? `${solvedCount}/${total}` : '—'}
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--rust-surface)]">
              <div
                className="h-full rounded-full bg-[var(--rust-primary)] transition-all duration-300"
                style={{ width: `${hydrated ? percent : 0}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-[var(--rust-muted)]">
              <span>Saved locally</span>
              {solvedCount > 0 && (
                <button
                  type="button"
                  onClick={resetProgress}
                  className="inline-flex items-center gap-1 font-semibold hover:text-[var(--rust-text)]"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr] lg:items-start">
        <div className="space-y-5">
          {staged.map((stage) => {
            const stageIds = stage.categories.flatMap((group) =>
              group.concepts.map((concept) => concept.id),
            );
            const stageDone = stageIds.filter((id) => solved[id]).length;
            return (
              <section key={stage.index} className="rust-card rounded-2xl p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--rust-border-subtle)] pb-4">
                  <div className="flex items-start gap-4">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--rust-primary-border)] bg-[var(--rust-primary-light)] font-mono text-xs font-bold text-[var(--rust-primary-text)]">
                      {stage.index}
                    </span>
                    <div>
                      <h2 className="text-xl font-bold text-[var(--rust-text)]">{stage.title}</h2>
                      <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--rust-muted)]">
                        {stage.summary}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-[var(--rust-border)] px-2.5 py-1 font-mono text-[10px] text-[var(--rust-muted)]">
                    {stageDone}/{stageIds.length} logged
                  </span>
                </div>

                <div className="mt-4 space-y-5">
                  {stage.categories.map((group) => (
                    <div key={group.category}>
                      <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--rust-primary-text)]">
                        {group.category}
                      </p>
                      <ul className="grid gap-2 sm:grid-cols-2">
                        {group.concepts.map((concept) => {
                          const done = Boolean(solved[concept.id]);
                          return (
                            <li
                              key={concept.id}
                              className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                                done
                                  ? 'border-[var(--rust-primary-border)] bg-[var(--rust-primary-light)]'
                                  : 'border-[var(--rust-border)] bg-[var(--rust-surface-2)]'
                              }`}
                            >
                              <span className="mt-0.5 font-mono text-[10px] font-bold text-[var(--rust-primary-text)]">
                                {String(concept.number).padStart(3, '0')}
                              </span>
                              <div className="min-w-0 flex-1">
                                <Link
                                  href={`/rustviz/concepts/${concept.slug}`}
                                  className="text-sm font-semibold leading-snug text-[var(--rust-text)] underline-offset-4 hover:underline"
                                >
                                  {concept.title}
                                </Link>
                                <p className="mt-0.5 text-[10px] text-[var(--rust-muted)]">
                                  {concept.difficulty} · {concept.readTime}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleSolved(concept.id)}
                                aria-pressed={done}
                                aria-label={`${done ? 'Remove blueprint log' : 'Log blueprint complete'}: ${concept.title}`}
                                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-colors ${
                                  done
                                    ? 'border-[var(--rust-primary)] bg-[var(--rust-primary)] text-white'
                                    : 'border-[var(--rust-border)] text-[var(--rust-muted)] hover:border-[var(--rust-primary-border)] hover:text-[var(--rust-text)]'
                                }`}
                              >
                                {done ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24">
          <section className="rust-card rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--rust-primary-text)]" />
              <h2 className="text-lg font-bold text-[var(--rust-text)]">Checkpoint protocol</h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--rust-muted)]">
              Reading a concept is step one. Pair each stage with a lab and a problem set so the
              borrow checker rules become procedural memory.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {LAB_LINKS.map((lab) => (
                <Link
                  key={lab.href}
                  href={lab.href}
                  className="rounded-xl border border-[var(--rust-border)] bg-[var(--rust-surface-2)] px-3 py-2.5 text-xs font-semibold text-[var(--rust-text)] transition-colors hover:border-[var(--rust-primary-border)]"
                >
                  {lab.label}
                </Link>
              ))}
            </div>
          </section>

          <section className="rust-card rounded-2xl p-5">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[var(--rust-primary-text)]" />
              <h2 className="text-lg font-bold text-[var(--rust-text)]">Proof of ownership</h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--rust-muted)]">
              100 coding problems with per-problem pages, compiler templates, hints, and solutions —
              plus 100 interview Q&amp;A pages and 50 pitfalls.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/rustviz/problems"
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--rust-primary-fill)] px-4 py-2 text-xs font-bold text-white"
              >
                Practice bank <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/rustviz/cheatsheet"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--rust-border)] px-4 py-2 text-xs font-semibold text-[var(--rust-text)]"
              >
                <BookOpen className="h-3.5 w-3.5" /> Cheat sheet
              </Link>
              <Link
                href="/rustviz/flashcards"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--rust-border)] px-4 py-2 text-xs font-semibold text-[var(--rust-text)]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Flashcards
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default Learn;
