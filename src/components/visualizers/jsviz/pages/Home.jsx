'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Braces,
  Code2,
  Cpu,
  Terminal,
  Trophy,
} from 'lucide-react';
import { topics } from '../data/topics';
import { problems } from '../data/problems';
import { getJsvizBase } from '../constants';

const LESSON_PARTS = [
  { step: '01', label: 'the big idea', text: 'Definition, syntax, and the mental model in plain English.' },
  { step: '02', label: 'worked examples', text: 'Annotated snippets you can predict, run, and change.' },
  { step: '03', label: 'live sandbox', text: 'Edit JavaScript and inspect the console immediately.' },
  { step: '04', label: 'knowledge check', text: 'Ten questions with explanations; retry anything you miss.' },
];

const Home = () => {
  const pathname = usePathname() || '';
  const base = getJsvizBase(pathname);
  const modules = topics;
  const allItems = modules.flatMap((module) => module.items);
  const firstModuleItems = modules[0]?.items.slice(0, 6) ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pb-12 pt-24 sm:px-6 lg:px-8">
      {/* Terminal hero */}
      <section className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950 text-slate-100">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/70 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <span className="flex gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            <span className="jsviz-mono text-xs text-slate-300">jsviz — runtime</span>
          </div>
          <span className="jsviz-mono hidden text-[11px] text-slate-300 sm:inline">ECMAScript · {allItems.length} concepts</span>
        </div>

        <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-center">
          <div className="space-y-6">
            <p className="jsviz-mono text-sm text-lime-300">
              <span className="mr-2 text-slate-300" aria-hidden="true">$</span>node learn.js
            </p>
            <h1 className="jsviz-display text-4xl font-bold leading-[1.02] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Learn JavaScript by <span className="text-lime-300">seeing how it runs.</span>
            </h1>
            <p className="max-w-[58ch] text-lg leading-relaxed text-slate-200">
              From variables and closures to the event loop and V8 garbage collection. Every concept connects syntax to a worked example, a memory model, and a knowledge check you can actually run.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href={`${base}/learn`}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-lime-300 px-6 py-3.5 text-sm font-bold text-slate-950 transition-colors hover:bg-lime-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>Start learning</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href={`${base}/playground`}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-600 px-6 py-3.5 text-sm font-bold text-slate-100 transition-colors hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200"
              >
                <Terminal className="h-4 w-4 text-lime-300" aria-hidden="true" />
                <span>Open JS playground</span>
              </Link>
              <Link
                href={`${base}/practice`}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-600 px-6 py-3.5 text-sm font-bold text-slate-100 transition-colors hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200"
              >
                <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span>{problems.length} practice challenges</span>
              </Link>
            </div>
          </div>

          {/* Static runtime inspector */}
          <div className="grid gap-3 jsviz-mono text-[11px] text-slate-200" aria-hidden="true">
            <div className="rounded-lg border border-slate-700 bg-slate-900 p-3.5">
              <div className="flex items-center justify-between text-slate-300">
                <span>CALL STACK</span>
                <span className="text-lime-300">3 frames</span>
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="rounded border border-lime-300/40 bg-slate-950 px-2.5 py-1.5 text-lime-200">increment() · closure</div>
                <div className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5">createCounter()</div>
                <div className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5">(global)</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-700 bg-slate-900 p-3.5">
                <div className="text-slate-300">HEAP</div>
                <div className="mt-2 text-slate-100">count: 2</div>
                <div className="text-slate-300">LexicalEnv</div>
              </div>
              <div className="rounded-lg border border-slate-700 bg-slate-900 p-3.5">
                <div className="text-slate-300">MICROTASKS</div>
                <div className="mt-2 text-amber-200">then()</div>
                <div className="text-slate-300">queueMicrotask</div>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5">
              <span className="text-slate-300">EVENT LOOP</span>
              <span className="flex items-center gap-1.5 text-lime-300">
                <span className="h-2 w-2 rounded-full bg-lime-300" /> tick 2 · draining microtasks
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 border-t border-slate-800 bg-slate-900/40 sm:grid-cols-4">
          <div className="border-b border-r border-slate-800 p-4 sm:border-b-0">
            <div className="jsviz-mono text-2xl font-bold text-lime-300">{allItems.length}</div>
            <div className="mt-0.5 text-xs font-semibold text-slate-100">structured concepts</div>
          </div>
          <div className="border-b border-slate-800 p-4 sm:border-b-0 sm:border-r">
            <div className="jsviz-mono text-2xl font-bold text-lime-300">{modules.length}</div>
            <div className="mt-0.5 text-xs font-semibold text-slate-100">curriculum modules</div>
          </div>
          <div className="border-r border-slate-800 p-4">
            <div className="jsviz-mono text-2xl font-bold text-lime-300">{problems.length}</div>
            <div className="mt-0.5 text-xs font-semibold text-slate-100">coding challenges</div>
          </div>
          <div className="p-4">
            <div className="jsviz-mono text-2xl font-bold text-lime-300">Free</div>
            <div className="mt-0.5 text-xs font-semibold text-slate-100">no account needed</div>
          </div>
        </div>
      </section>

      {/* Module 01 primer + lesson anatomy */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-border bg-card p-5 sm:p-6 lg:col-span-7">
          <p className="jsviz-mono text-xs font-bold text-primary">// module_01</p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
            <h2 className="jsviz-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Start with the foundations</h2>
            <Link
              href={`${base}/learn`}
              className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              All {allItems.length} concepts <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <ol className="mt-4 divide-y divide-border">
            {firstModuleItems.map((item) => (
              <li key={item.id}>
                <Link
                  href={`${base}/topic/${item.id}`}
                  className="group flex items-center gap-4 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="jsviz-mono w-7 shrink-0 text-xs font-bold text-primary">{String(item.number).padStart(2, '0')}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-foreground transition-colors group-hover:text-primary">{item.title}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{item.description}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-950 p-5 text-slate-100 sm:p-6 lg:col-span-5">
          <p className="jsviz-mono text-xs font-bold text-lime-300">// inside every lesson</p>
          <h2 className="jsviz-display mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">One repeatable loop</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-200">
            Every concept follows the same four steps so the language — not the interface — is the thing you have to figure out.
          </p>
          <ul className="mt-4 space-y-3">
            {LESSON_PARTS.map((part) => (
              <li key={part.step} className="flex items-start gap-3 border-t border-slate-800 pt-3 first:border-t-0 first:pt-0">
                <span className="jsviz-mono rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[11px] font-bold text-lime-300">{part.step}</span>
                <span>
                  <span className="jsviz-mono block text-xs font-bold text-slate-100">{part.label}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-slate-300">{part.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Curriculum map — terminal-style module list */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="jsviz-mono text-xs font-bold text-primary">// curriculum.map</p>
            <h2 className="jsviz-display mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {modules.length} modules, {allItems.length} concepts
            </h2>
          </div>
          <Link
            href={`${base}/learn`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Open the full curriculum <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {modules.map((module, index) => (
            <Link
              key={module.title}
              href={`${base}/learn`}
              className="group flex items-center gap-4 rounded-lg border border-border border-l-2 border-l-primary/60 bg-card px-4 py-3.5 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="jsviz-mono text-xs font-bold text-muted-foreground">{String(index + 1).padStart(2, '0')}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                  {module.title.replace(/^Module \d+:\s*/, '')}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{module.description}</span>
              </span>
              <span className="jsviz-mono shrink-0 text-[11px] font-bold text-muted-foreground">{module.items.length}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Tool shortcuts */}
      <section className="grid gap-4 md:grid-cols-3">
        <Link href={`${base}/learn`} className="group flex flex-col gap-2 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <span className="jsviz-mono flex items-center justify-between text-xs font-bold text-primary">
            <span>$ open library</span>
            <Braces className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="jsviz-display text-xl font-bold text-foreground">Concept library</span>
          <span className="text-sm leading-relaxed text-muted-foreground">Search and filter all {allItems.length} concepts across {modules.length} modules.</span>
        </Link>
        <Link href={`${base}/playground`} className="group flex flex-col gap-2 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <span className="jsviz-mono flex items-center justify-between text-xs font-bold text-primary">
            <span>$ run playground</span>
            <Cpu className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="jsviz-display text-xl font-bold text-foreground">JS playground &amp; simulators</span>
          <span className="text-sm leading-relaxed text-muted-foreground">Step through the event loop, inspect V8 garbage collection, and run code live.</span>
        </Link>
        <Link href={`${base}/practice`} className="group flex flex-col gap-2 rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <span className="jsviz-mono flex items-center justify-between text-xs font-bold text-primary">
            <span>$ solve challenges</span>
            <Code2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="jsviz-display text-xl font-bold text-foreground">Coding challenges</span>
          <span className="text-sm leading-relaxed text-muted-foreground">Solve {problems.length} function challenges with visible test cases and instant evaluation.</span>
        </Link>
      </section>
    </div>
  );
};

export default Home;
