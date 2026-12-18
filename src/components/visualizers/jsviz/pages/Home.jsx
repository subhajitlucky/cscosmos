'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Braces,
  CheckCircle2,
  Code2,
  Cpu,
  Layers,
  Lightbulb,
  Terminal,
  Trophy,
} from 'lucide-react';
import { topics } from '../data/topics';
import { problems } from '../data/problems';
import { getJsvizBase } from '../constants';

const Home = () => {
  const pathname = usePathname() || '';
  const base = getJsvizBase(pathname);
  const modules = topics;
  const allItems = modules.flatMap((module) => module.items);
  const firstModuleItems = modules[0]?.items.slice(0, 6) ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 pb-12 pt-24 sm:px-6 lg:px-8">
      <section className="rounded-3xl border border-border bg-card p-6 sm:p-10 lg:p-14">
        <div className="mx-auto max-w-4xl space-y-6 text-center">
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 font-mono text-xs font-semibold text-primary">
              <Braces className="h-3.5 w-3.5" aria-hidden="true" />
              <span>JSViz · {allItems.length} concepts · {modules.length} modules</span>
            </span>
          </div>

          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Learn JavaScript by seeing how it runs.
          </h1>

          <p className="mx-auto max-w-[64ch] text-lg leading-relaxed text-muted-foreground">
            From variables and closures to the event loop and V8 garbage collection. Every concept connects syntax to a worked example, a memory model, and a knowledge check you can actually run.
          </p>

          <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
            <Link
              href={`${base}/learn`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Start learning</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={`${base}/playground`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 py-3.5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto"
            >
              <Terminal className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Open JS playground</span>
            </Link>
            <Link
              href={`${base}/practice`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 py-3.5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto"
            >
              <Trophy className="h-4 w-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
              <span>{problems.length} practice challenges</span>
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Engine facts" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="text-3xl font-extrabold text-foreground">{allItems.length}</div>
          <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">Structured concepts</div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Each with syntax, worked examples, a memory model, and a 10-question quiz.</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="text-3xl font-extrabold text-foreground">{modules.length}</div>
          <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">Curriculum modules</div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">From foundations and functions to async, objects, and engine internals.</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="text-3xl font-extrabold text-foreground">{problems.length}</div>
          <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">Coding challenges</div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Function-style exercises with visible test cases and instant evaluation.</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="text-3xl font-extrabold text-foreground">Free</div>
          <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">No account needed</div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Progress stays in your browser. Light and dark themes are both supported.</p>
        </div>
      </section>

      <section className="space-y-6">
        <div className="max-w-[62ch]">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">How the curriculum works</p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Read, run, check, then move on</h2>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            Every concept follows a practical rhythm so you connect the language rules to what actually happens in memory.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Lightbulb size={20} aria-hidden="true" />
              </span>
              <h3 className="text-lg font-bold text-foreground">1. Clear definitions and syntax</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Start with what the feature is, why it exists, and the exact syntax you will type in real code.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Code2 size={20} aria-hidden="true" />
              </span>
              <h3 className="text-lg font-bold text-foreground">2. Worked examples and live code</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Read annotated examples, then run and edit JavaScript directly in the lesson studio or the full playground.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Cpu size={20} aria-hidden="true" />
              </span>
              <h3 className="text-lg font-bold text-foreground">3. Under the hood</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Memory models explain the call stack, heap, closures, prototypes, and garbage collection behind each concept.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <CheckCircle2 size={20} aria-hidden="true" />
              </span>
              <h3 className="text-lg font-bold text-foreground">4. Check your understanding</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Each concept includes a 10-question quiz with explanations, plus coding challenges that test your logic.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="max-w-[62ch]">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">Start here</p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Begin with JavaScript foundations</h2>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            The first six concepts in Module 01 build the mental model everything else depends on.
          </p>
        </div>
        <ol className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {firstModuleItems.map((item) => (
            <li key={item.id}>
              <Link
                href={`${base}/topic/${item.id}`}
                className="group flex items-center gap-4 p-4 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:p-5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/35 bg-primary/10 font-mono text-xs font-bold text-primary">
                  {String(item.number).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="font-semibold text-foreground transition-colors group-hover:text-primary">{item.title}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{item.description}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-[62ch]">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">Curriculum map</p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{modules.length} modules, {allItems.length} concepts</h2>
          </div>
          <Link
            href={`${base}/learn`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Browse all concepts <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((module, index) => (
            <Link
              key={module.title}
              href={`${base}/learn`}
              className="group flex flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full border border-primary/35 bg-primary/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-primary">
                  Module {String(index + 1).padStart(2, '0')}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">{module.items.length} concepts</span>
              </div>
              <h3 className="mt-3 text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                {module.title.replace(/^Module \d+:\s*/, '')}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{module.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Link href={`${base}/learn`} className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <div className="flex items-center justify-between">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><Layers className="h-5 w-5" aria-hidden="true" /></span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Curriculum</span>
          </div>
          <h2 className="text-xl font-bold text-foreground">Concept library</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">Search and filter all {allItems.length} concepts across {modules.length} modules.</p>
          <span className="mt-auto inline-flex items-center gap-1 text-sm font-bold text-primary">Browse concepts <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
        </Link>

        <Link href={`${base}/playground`} className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <div className="flex items-center justify-between">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><Terminal className="h-5 w-5" aria-hidden="true" /></span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Playground</span>
          </div>
          <h2 className="text-xl font-bold text-foreground">JS playground &amp; simulators</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">Step through the event loop, watch V8 garbage collection, and run code live.</p>
          <span className="mt-auto inline-flex items-center gap-1 text-sm font-bold text-primary">Open playground <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
        </Link>

        <Link href={`${base}/practice`} className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <div className="flex items-center justify-between">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary"><Trophy className="h-5 w-5" aria-hidden="true" /></span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Practice</span>
          </div>
          <h2 className="text-xl font-bold text-foreground">Coding challenges</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">Solve {problems.length} function challenges with visible test cases and instant evaluation.</p>
          <span className="mt-auto inline-flex items-center gap-1 text-sm font-bold text-primary">Start practising <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
        </Link>
      </section>
    </div>
  );
};

export default Home;
