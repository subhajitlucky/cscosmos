'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Layers,
  Lightbulb,
  Sliders,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { CSS_CURRICULUM, CSS_TRACKS } from '../data/curriculum';
import { CSS_LESSONS } from '../data/lessons';
import { cssProblems } from '../data/problems';
import { topics } from '../data/topics';
import { LAB_PRESET_COUNT } from '../constants';

const BASE = '/fullstack/css-cosmos';

const START_HERE_PATHS = ['/selectors', '/cascade', '/box-model', '/flexbox', '/grid', '/responsive'];

const startHere = START_HERE_PATHS.map((path) => {
  const topic = topics.find((item) => item.path === path);
  const nav = CSS_CURRICULUM.find((item) => item.path === path);
  if (!topic || !nav) return null;
  return { ...nav, summary: topic.summary, minutes: CSS_LESSONS[path]?.minutes ?? 5 };
}).filter((item): item is NonNullable<typeof item> => Boolean(item));

const Home = () => {
  const easyCount = cssProblems.filter((problem) => problem.difficulty === 'Easy').length;
  const mediumCount = cssProblems.filter((problem) => problem.difficulty === 'Medium').length;
  const hardCount = cssProblems.filter((problem) => problem.difficulty === 'Hard').length;

  return (
    <div className="space-y-14 py-4 pb-12">
      <section className="rounded-3xl border border-border bg-card p-6 sm:p-10 lg:p-14">
        <div className="mx-auto max-w-4xl space-y-6 text-center">
          <div className="flex justify-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 font-mono text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>CSS Universe · {CSS_CURRICULUM.length} concepts · {LAB_PRESET_COUNT} lab presets</span>
            </span>
          </div>

          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Learn CSS by seeing it change.
          </h1>

          <p className="mx-auto max-w-[64ch] text-lg leading-relaxed text-muted-foreground">
            Every property gets a plain-English explanation, an editable live preview, and a quick check so you know it stuck. Start with selectors, then move through layout, colour, motion, responsiveness, and rendering.
          </p>

          <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
            <Link
              href={`${BASE}/concepts`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto"
            >
              <span>Explore Concepts</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={`${BASE}/lab`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 py-3.5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto"
            >
              <FlaskConical className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>CSS Tinker Lab</span>
            </Link>
            <Link
              href={`${BASE}/problems`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-6 py-3.5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto"
            >
              <Trophy className="h-4 w-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
              <span>100 Challenges</span>
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Engine facts" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="text-3xl font-extrabold text-foreground">{CSS_CURRICULUM.length}</div>
          <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">Guided concepts</div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Across {CSS_TRACKS.length} tracks from selectors to Houdini.</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="text-3xl font-extrabold text-foreground">{cssProblems.length}</div>
          <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">Practice challenges</div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{easyCount} easy, {mediumCount} medium, and {hardCount} hard tasks with live preview.</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="text-3xl font-extrabold text-foreground">{LAB_PRESET_COUNT}</div>
          <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">Tinker Lab presets</div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Flexbox, grid, box-sizing, 3D flip, container queries, and more in the live lab.</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="text-3xl font-extrabold text-foreground">Free</div>
          <div className="mt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">No account needed</div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Progress stays in your browser. Light and dark themes are both supported.</p>
        </div>
      </section>

      <section className="space-y-6">
        <div className="max-w-[62ch]">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">How a concept page works</p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Read, tweak, check, then move on
          </h2>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            Every lesson uses the same structure so you always know what to do next.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Lightbulb size={20} aria-hidden="true" />
              </span>
              <h3 className="text-lg font-bold text-foreground">1. Start with the big idea</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              A plain-English summary and everyday analogy explain the concept before syntax, with key terms defined in the same place.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Sliders size={20} aria-hidden="true" />
              </span>
              <h3 className="text-lg font-bold text-foreground">2. Edit the CSS in a live sandbox</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Change properties and press Run preview to see the result immediately. Expand the HTML editor if you want to change the structure too.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <CheckCircle2 size={20} aria-hidden="true" />
              </span>
              <h3 className="text-lg font-bold text-foreground">3. Check your understanding</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Two quick questions give instant feedback and explain the answer. Answer both correctly to mark the concept complete.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Layers size={20} aria-hidden="true" />
              </span>
              <h3 className="text-lg font-bold text-foreground">4. Avoid the common traps</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Each page lists real mistakes and links to MDN and W3C specs when you want the full reference.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="max-w-[62ch]">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">Beginner path</p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Start with these six</h2>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            A simple order from selectors to responsive layout. Open any step and try the sandbox.
          </p>
        </div>
        <ol className="overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border">
          {startHere.map((item, index) => (
            <li key={item.path}>
              <Link
                href={`${BASE}/topics${item.path}`}
                className="group flex items-center gap-4 p-4 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:p-5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/35 bg-primary/10 font-mono text-xs font-bold text-primary">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground transition-colors group-hover:text-primary">
                      {item.label}
                    </span>
                    <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {item.minutes} min
                    </span>
                  </span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{item.summary}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Link href={`${BASE}/concepts`} className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <div className="flex items-center justify-between">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Core tracks</span>
          </div>
          <h2 className="text-xl font-bold text-foreground">All CSS Concepts</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {CSS_CURRICULUM.length} lessons grouped into {CSS_TRACKS.length} tracks from selectors to engine internals.
          </p>
          <span className="mt-auto inline-flex items-center gap-1 text-sm font-bold text-primary">
            Browse concepts <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </Link>

        <Link href={`${BASE}/lab`} className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <div className="flex items-center justify-between">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <FlaskConical className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Playground</span>
          </div>
          <h2 className="text-xl font-bold text-foreground">CSS Tinker Lab</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Live HTML and CSS editor, real-time preview, device widths, and {LAB_PRESET_COUNT} interactive presets.
          </p>
          <span className="mt-auto inline-flex items-center gap-1 text-sm font-bold text-primary">
            Launch Tinker Lab <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </Link>

        <Link href={`${BASE}/problems`} className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <div className="flex items-center justify-between">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Practice</span>
          </div>
          <h2 className="text-xl font-bold text-foreground">Practice Arena</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Solve {cssProblems.length} hands-on CSS challenges with instant checks and hints.
          </p>
          <span className="mt-auto inline-flex items-center gap-1 text-sm font-bold text-primary">
            Start challenges <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </Link>
      </section>
    </div>
  );
};

export default Home;
