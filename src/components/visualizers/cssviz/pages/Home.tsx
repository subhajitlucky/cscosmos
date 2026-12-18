'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Layers,
  Play,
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

const START_HERE_PATHS = ['/selectors', '/box-model', '/flexbox', '/grid', '/colors', '/responsive'];

const startHere = START_HERE_PATHS.map((path) => {
  const topic = topics.find((item) => item.path === path);
  const nav = CSS_CURRICULUM.find((item) => item.path === path);
  if (!topic || !nav) return null;
  return { ...nav, summary: topic.summary, minutes: CSS_LESSONS[path]?.minutes ?? 5 };
}).filter((item): item is NonNullable<typeof item> => Boolean(item));

const MOVES = [
  { number: '01', title: 'Read the idea', text: 'Plain-English summary, an everyday analogy, and the syntax in one short pass.', tone: 'bg-[#0f766e] text-white' },
  { number: '02', title: 'Tweak the preview', text: 'Change CSS in the sandbox and press Run preview to see the cascade update immediately.', tone: 'bg-amber-300 text-slate-950' },
  { number: '03', title: 'Check and move on', text: 'Two quick questions unlock completion. Then take the next concept on the same track.', tone: 'bg-rose-700 text-white' },
];

const Home = () => {
  const easyCount = cssProblems.filter((problem) => problem.difficulty === 'Easy').length;
  const mediumCount = cssProblems.filter((problem) => problem.difficulty === 'Medium').length;
  const hardCount = cssProblems.filter((problem) => problem.difficulty === 'Hard').length;

  return (
    <div className="space-y-8 py-2 pb-12">
      {/* Bento hero */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col justify-between rounded-[2rem] border border-border bg-card p-6 sm:p-10 lg:col-span-7">
          <div className="space-y-6">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              CSS Universe · {CSS_CURRICULUM.length} concepts · {CSS_TRACKS.length} tracks
            </p>
            <h1 className="csscosmos-display break-words text-4xl font-extrabold leading-[0.96] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
              CSS is a visual language.
              <span className="block text-primary">Play with it.</span>
            </h1>
            <p className="max-w-[56ch] text-lg leading-relaxed text-muted-foreground">
              Every property gets a plain-English explanation, an editable live preview, and a quick check. Start with selectors, then bend layout, colour, motion, and rendering to your will.
            </p>
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href={`${BASE}/concepts`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Explore Concepts</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={`${BASE}/lab`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-background px-6 py-3.5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <FlaskConical className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>CSS Tinker Lab</span>
            </Link>
            <Link
              href={`${BASE}/problems`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-background px-6 py-3.5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Trophy className="h-4 w-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
              <span>100 Challenges</span>
            </Link>
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4 lg:col-span-5" role="group" aria-label="CSS Visualizer facts">
          <div className="flex min-h-[140px] min-w-0 flex-col justify-between rounded-[1.75rem] bg-[#0f766e] p-4 text-white sm:min-h-[150px] sm:p-5">
            <span className="csscosmos-display text-4xl font-extrabold leading-none sm:text-5xl">{CSS_CURRICULUM.length}</span>
            <span>
              <span className="block text-sm font-bold">guided concepts</span>
              <span className="mt-0.5 block text-xs text-emerald-50">one page per property or pattern</span>
            </span>
          </div>
          <div className="flex min-h-[140px] min-w-0 flex-col justify-between rounded-[1.75rem] bg-amber-300 p-4 text-slate-950 sm:min-h-[150px] sm:p-5">
            <span className="csscosmos-display text-4xl font-extrabold leading-none sm:text-5xl">{CSS_TRACKS.length}</span>
            <span>
              <span className="block text-sm font-bold">colour-coded tracks</span>
              <span className="mt-0.5 block text-xs text-slate-800">selectors through Houdini</span>
            </span>
          </div>
          <div className="flex min-h-[140px] min-w-0 flex-col justify-between rounded-[1.75rem] bg-rose-700 p-4 text-white sm:min-h-[150px] sm:p-5">
            <span className="csscosmos-display text-4xl font-extrabold leading-none sm:text-5xl">{cssProblems.length}</span>
            <span>
              <span className="block text-sm font-bold">practice challenges</span>
              <span className="mt-0.5 block text-xs text-rose-50">live preview + instant checks</span>
            </span>
          </div>
          <div className="flex min-h-[140px] min-w-0 flex-col justify-between rounded-[1.75rem] bg-indigo-950 p-4 text-indigo-50 sm:min-h-[150px] sm:p-5">
            <span className="csscosmos-display text-4xl font-extrabold leading-none sm:text-5xl">{LAB_PRESET_COUNT}</span>
            <span>
              <span className="block text-sm font-bold">Tinker Lab presets</span>
              <span className="mt-0.5 block text-xs text-indigo-100">flex, grid, 3D flip, clamp + more</span>
            </span>
          </div>
        </div>
      </section>

      {/* Colour-coded track map */}
      <section className="rounded-[2rem] border border-border bg-card p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-primary">Curriculum colour map</p>
            <h2 className="csscosmos-display mt-1 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Nine tracks. Every lesson is colour-coded.
            </h2>
          </div>
          <Link
            href={`${BASE}/concepts`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            All {CSS_CURRICULUM.length} concepts <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CSS_TRACKS.map((track) => (
            <Link
              key={track.id}
              href={`${BASE}/concepts`}
              data-track={track.id}
              className="group flex items-center gap-3 rounded-2xl border border-border border-l-[6px] bg-background p-4 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              style={{ borderLeftColor: 'var(--track-accent)' }}
            >
              <span className="h-8 w-8 shrink-0 rounded-xl" style={{ backgroundColor: 'var(--track-accent)' }} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-foreground group-hover:underline">{track.title}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{track.topics.length} concepts · track {track.number}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Three moves */}
      <section className="grid gap-4 md:grid-cols-3">
        {MOVES.map((move) => (
          <div key={move.number} className="flex flex-col overflow-hidden rounded-[1.75rem] border border-border bg-card">
            <div className={`flex items-center justify-between px-5 py-4 ${move.tone}`}>
              <span className="font-mono text-xs font-bold uppercase tracking-[0.16em]">Move {move.number}</span>
              <span className="csscosmos-display text-2xl font-extrabold leading-none">{move.number}</span>
            </div>
            <div className="space-y-2 p-5">
              <h3 className="text-lg font-bold text-foreground">{move.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{move.text}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Beginner path + lab spotlight */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-[2rem] border border-border bg-card p-5 sm:p-7 lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-primary">Beginner path</p>
              <h2 className="csscosmos-display mt-1 text-3xl font-extrabold tracking-tight text-foreground">Start with these six</h2>
            </div>
            <Sliders className="h-5 w-5 text-primary" aria-hidden="true" />
          </div>
          <ol className="mt-5 divide-y divide-border">
            {startHere.map((item, index) => (
              <li key={item.path}>
                <Link
                  href={`${BASE}/topics${item.path}`}
                  data-track={item.trackId}
                  className="group flex items-center gap-4 py-3.5 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold text-white" style={{ backgroundColor: 'var(--track-accent)', color: 'var(--track-on)' }}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-foreground group-hover:text-primary">{item.label}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">{item.minutes} min</span>
                    </span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{item.summary}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ol>
        </div>

        <div className="flex flex-col justify-between gap-6 rounded-[2rem] border border-slate-700 bg-slate-950 p-6 text-slate-100 sm:p-8 lg:col-span-5">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              Tinker Lab
            </p>
            <h2 className="csscosmos-display text-3xl font-extrabold tracking-tight text-white">
              Break CSS on purpose.
            </h2>
            <p className="max-w-[42ch] text-sm leading-relaxed text-slate-200">
              A live HTML and CSS editor, {LAB_PRESET_COUNT} tinker presets, device widths, and a dark stage to inspect layout, transforms, 3D flips, and container queries.
            </p>
          </div>
          {/* Solid-colour mini bento preview */}
          <div className="grid grid-cols-4 grid-rows-2 gap-2" aria-hidden="true">
            <div className="col-span-2 row-span-2 rounded-2xl bg-[#0f766e]" />
            <div className="rounded-xl bg-amber-300" />
            <div className="rounded-xl bg-rose-500" />
            <div className="rounded-full bg-indigo-400" />
            <div className="rounded-xl bg-emerald-300" />
          </div>
          <Link
            href={`${BASE}/lab`}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-300 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Open CSS Tinker Lab
          </Link>
        </div>
      </section>

      {/* Practice band */}
      <section className="flex flex-col gap-6 rounded-[2rem] bg-rose-700 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="max-w-[56ch] space-y-2">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-rose-50">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            Practice arena
          </p>
          <h2 className="csscosmos-display text-3xl font-extrabold tracking-tight sm:text-4xl">Write CSS that passes the checks.</h2>
          <p className="text-sm leading-relaxed text-rose-50">
            {cssProblems.length} briefs with a live preview, hints, and instant criteria — {easyCount} easy, {mediumCount} medium, {hardCount} hard.
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <Link
            href={`${BASE}/problems`}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-rose-800 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Start challenges
          </Link>
          <Link
            href={`${BASE}/concepts`}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-200/60 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            Browse concepts
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
