'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Layers,
  ShieldCheck,
  Terminal,
  Trophy,
} from 'lucide-react';
import { htmlTags } from '../../data/html-tags';
import { problems } from '../../data/problems';
import { HTML_LESSONS } from '../../data/lessons';
import { BASE } from '../../constants';

const FOUNDATION_IDS = ['html', 'head', 'body', 'semantics'];
const FLOW = [
  {
    number: '01',
    title: 'Start with the big idea',
    description: 'A plain-English summary and everyday analogy explain the element before any syntax. No jargon wall.',
  },
  {
    number: '02',
    title: 'Try real markup in the sandbox',
    description: 'Edit HTML, run the preview, and see the browser respond immediately. The box model also has its own sliders.',
  },
  {
    number: '03',
    title: 'Check your understanding',
    description: 'Two quick questions give instant feedback and explain why the answer is right. Both unlock completion.',
  },
  {
    number: '04',
    title: 'Collect the traps and docs',
    description: 'Each page ends with common mistakes and links to MDN, WHATWG, and WCAG when you want the full reference.',
  },
];

export default function Home() {
  const totalConcepts = htmlTags.length;
  const totalProblems = problems.length;
  const easyCount = problems.filter((problem) => problem.difficulty === 'Easy').length;
  const mediumCount = problems.filter((problem) => problem.difficulty === 'Medium').length;
  const hardCount = problems.filter((problem) => problem.difficulty === 'Hard').length;
  const foundation = FOUNDATION_IDS.map((id) => htmlTags.find((tag) => tag.id === id)).filter(Boolean);

  return (
    <div className="w-full space-y-14 py-4 pb-16">
      {/* Editorial hero + document specimen */}
      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <div className="flex flex-col justify-between rounded-2xl border border-border border-t-4 border-t-[#C2410C] bg-card p-6 sm:p-10">
          <div className="space-y-6">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-orange-800 dark:text-orange-300">
              HTMLCosmos · {totalConcepts} element specimens
            </p>
            <h1 className="htmlcosmos-display max-w-[13ch] text-5xl font-semibold leading-[0.98] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
              Every tag has a job.{' '}
              <span className="italic text-orange-800 dark:text-orange-300">Learn what it means.</span>
            </h1>
            <p className="max-w-[58ch] text-lg leading-relaxed text-muted-foreground">
              HTML is a document with structure, not a pile of divs. Each of the {totalConcepts} lessons takes one element or idea, explains it in plain English, and lets you test it in a live sandbox.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href={`${BASE}/learn`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <BookOpen size={17} aria-hidden="true" />
              <span>Explore all {totalConcepts} concepts</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href={`${BASE}/playground`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 py-3.5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Terminal size={16} aria-hidden="true" />
              <span>Open playground</span>
            </Link>
            <Link
              href={`${BASE}/problems`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 py-3.5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Trophy size={16} className="text-amber-700 dark:text-amber-300" aria-hidden="true" />
              <span>Practise challenges</span>
            </Link>
          </div>
        </div>

        <aside aria-label="Sample semantic document outline" className="flex flex-col rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between border-b border-border pb-3 font-mono text-[11px] text-muted-foreground">
            <span className="font-bold text-foreground">specimen.html</span>
            <span className="rounded-full border border-emerald-600/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
              valid outline
            </span>
          </div>
          <div className="mt-4 flex-1 space-y-2 font-mono text-xs">
            <div className="rounded-lg border border-orange-700/30 bg-orange-500/10 px-3 py-2.5">
              <span className="font-bold text-orange-800 dark:text-orange-300">&lt;header&gt;</span>
              <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">Site name, page title, primary navigation.</p>
            </div>
            <div className="ml-3 rounded-lg border border-border bg-background px-3 py-2.5">
              <span className="font-bold text-foreground">&lt;nav&gt;</span>
              <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">A labelled group of destination links.</p>
            </div>
            <div className="ml-3 rounded-lg border border-border bg-background px-3 py-2.5">
              <span className="font-bold text-foreground">&lt;main&gt;</span>
              <div className="mt-2 space-y-2 border-l-2 border-primary/50 pl-3">
                <div className="rounded-md border border-border bg-card px-2.5 py-2">
                  <span className="font-bold text-foreground">&lt;article&gt;</span>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">Self-contained content with its own heading.</p>
                </div>
                <div className="rounded-md border border-border bg-card px-2.5 py-2">
                  <span className="font-bold text-foreground">&lt;form&gt;</span>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">Labelled controls and a real button.</p>
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-border bg-background px-3 py-2.5">
              <span className="font-bold text-foreground">&lt;footer&gt;</span>
              <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">Copyright, legal links, and secondary details.</p>
            </div>
          </div>
          <p className="mt-4 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
            Every lesson adds one piece to this outline — and shows you where it belongs.
          </p>
        </aside>
      </section>

      {/* Editorial stats band */}
      <section aria-label="Engine facts" className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-4">
        <div className="bg-card p-5 sm:p-6">
          <div className="htmlcosmos-display text-4xl font-semibold text-foreground">{totalConcepts}</div>
          <div className="mt-1 font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Guided concepts</div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Each with a big idea, sandbox, quick check, and references.</p>
        </div>
        <div className="bg-card p-5 sm:p-6">
          <div className="htmlcosmos-display text-4xl font-semibold text-foreground">{totalProblems}</div>
          <div className="mt-1 font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Practice challenges</div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{easyCount} easy, {mediumCount} medium, and {hardCount} hard tasks with live preview.</p>
        </div>
        <div className="bg-card p-5 sm:p-6">
          <div className="htmlcosmos-display text-4xl font-semibold text-foreground">6</div>
          <div className="mt-1 font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Starter checks</div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Doctype, lang, title, alt text, labels, and a clear heading.</p>
        </div>
        <div className="bg-card p-5 sm:p-6">
          <div className="htmlcosmos-display text-4xl font-semibold text-foreground">Free</div>
          <div className="mt-1 font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">No account needed</div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Progress stays in this browser. Light and dark themes both work.</p>
        </div>
      </section>

      {/* How the reading flow works — editorial numbered list */}
      <section className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div className="space-y-3">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-orange-800 dark:text-orange-300">How a lesson reads</p>
          <h2 className="htmlcosmos-display text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl">
            Read, try, check, then move on.
          </h2>
          <p className="max-w-[46ch] text-base leading-relaxed text-muted-foreground">
            Every concept uses the same four-beat rhythm, so you spend your attention on HTML rather than figuring out the page.
          </p>
          <div className="flex items-center gap-2 pt-2 text-sm font-semibold text-foreground">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Written for understanding, not memorising.</span>
          </div>
        </div>

        <ol className="divide-y divide-border border-y border-border">
          {FLOW.map((step) => (
            <li key={step.number} className="flex gap-5 py-5 first:pt-2 last:pb-2 sm:gap-7">
              <span className="htmlcosmos-display text-3xl font-semibold leading-none text-orange-800 dark:text-orange-300 sm:text-4xl">
                {step.number}
              </span>
              <div>
                <h3 className="text-base font-bold text-foreground sm:text-lg">{step.title}</h3>
                <p className="mt-1 max-w-[58ch] text-sm leading-relaxed text-muted-foreground">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Foundation bookmarks */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-orange-800 dark:text-orange-300">Start here</p>
            <h2 className="htmlcosmos-display mt-1 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Begin with the document skeleton
            </h2>
          </div>
          <Link
            href={`${BASE}/learn`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            All {totalConcepts} concepts <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {foundation.map((tag) => (
            <Link
              key={tag.id}
              href={`${BASE}/learn/${tag.id}`}
              className="group flex items-start gap-4 rounded-xl border border-border border-l-4 border-l-[#C2410C] bg-card p-5 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="mt-0.5 font-mono text-sm font-bold text-orange-800 dark:text-orange-300">{tag.tag}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-bold text-foreground transition-colors group-hover:text-orange-800 dark:group-hover:text-orange-300">{tag.description}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                  {HTML_LESSONS[tag.id]?.bigIdea.slice(0, 112)}…
                </span>
              </span>
              <span className="shrink-0 font-mono text-[11px] font-bold text-muted-foreground">
                {HTML_LESSONS[tag.id]?.minutes ?? 3} min
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Practice callout */}
      <section className="rounded-2xl border border-border border-l-4 border-l-primary bg-card p-6 sm:p-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-primary">
              <Trophy size={14} aria-hidden="true" />
              Practice arena
            </p>
            <h2 className="htmlcosmos-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Ready to write some markup?
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              Work through {totalProblems} hands-on challenges with an editor, live preview, and a checker for each brief. Start with headings and paragraphs, then move to tables, forms, and accessible widgets.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="rounded-full border border-emerald-600/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-800 dark:text-emerald-300">{easyCount} Easy</span>
              <span className="rounded-full border border-amber-600/30 bg-amber-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-amber-800 dark:text-amber-300">{mediumCount} Medium</span>
              <span className="rounded-full border border-red-600/30 bg-red-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-red-800 dark:text-red-300">{hardCount} Hard</span>
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
            <Link
              href={`${BASE}/learn`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Layers size={16} aria-hidden="true" />
              Start with concept 1
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href={`${BASE}/problems`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              Browse challenges
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
