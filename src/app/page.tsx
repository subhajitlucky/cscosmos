import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Code2,
  HardDrive,
  Mic,
  Sparkles,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { topics } from '@/data/topics';
import { CosmicField } from '@/components/home/CosmicField';
import { PathComposer } from '@/components/home/PathComposer';
import { SubjectExplorer } from '@/components/home/SubjectExplorer';
import { MiniLessonDemo } from '@/components/home/MiniLessonDemo';
import { HeroSearch } from '@/components/home/HeroSearch';
import { ContinueLearning } from '@/components/learning/ContinueLearning';
import { DailyChallenge } from '@/components/learning/DailyChallenge';
import { siteConfig } from '@/config/site';

// Snapshot of the static /api/search-index payload (verified against the
// built index at 1,898 entries). Keep in sync when curriculum content changes.
const INDEXED_SEARCH_ITEMS = 1898;

export const metadata: Metadata = {
  title: 'CSCosmos - Computer Science Learning Hub',
  description: siteConfig.description,
  alternates: { canonical: '/' },
  openGraph: {
    title: 'CSCosmos - Computer Science Learning Hub',
    description: siteConfig.description,
    url: '/',
    siteName: siteConfig.name,
    type: 'website',
  },
  twitter: { card: 'summary' },
};

const TICKER_ITEMS = [
  'Visual lessons',
  'Adaptive Arena',
  'AI Tutor',
  'Interview Studio',
  'Verified credentials',
  'Study Rooms',
  'Skill Portfolio',
  'Revision Sheets',
  'Offline PWA',
] as const;

const LIVE_LESSONS: ReadonlyArray<{
  title: string;
  domain: string;
  href: string;
  copy: string;
  icon: LucideIcon;
  glow: string;
  tile: string;
}> = [
  {
    title: 'Memory Allocators',
    domain: 'Core CS · Live simulation',
    href: '/corecs/memory-allocators',
    copy: 'Watch malloc split, coalesce, and fragment a real heap — block by block.',
    icon: HardDrive,
    glow: 'radial-gradient(circle at 85% 15%, rgba(139,92,246,0.32), transparent 58%)',
    tile: 'bg-[rgba(139,92,246,0.18)] text-[#c4b5fd]',
  },
  {
    title: 'JavaScript Runtime',
    domain: 'Full Stack · Live simulation',
    href: '/fullstack/jsviz',
    copy: 'Trace the call stack, microtasks, and timers in real time.',
    icon: Code2,
    glow: 'radial-gradient(circle at 85% 15%, rgba(255,126,157,0.28), transparent 58%)',
    tile: 'bg-[rgba(255,126,157,0.16)] text-[#ff9bb1]',
  },
];

const TOOLS: ReadonlyArray<{
  index: string;
  title: string;
  copy: string;
  href: string;
  action: string;
  icon: LucideIcon;
  tile: string;
  glow: string;
}> = [
  {
    index: '01',
    title: 'Adaptive Arena',
    copy: 'Questions that adjust to your level and queue weak spots for review.',
    href: '/arena',
    action: 'Start a session',
    icon: Target,
    tile: 'bg-[rgba(199,255,90,0.14)] text-[var(--csc-highlight)]',
    glow: 'rgba(199,255,90,0.16)',
  },
  {
    index: '02',
    title: 'Interview Studio',
    copy: 'Timed role rounds, voice practice, anchored rubrics, shareable reports.',
    href: '/mock-interview/studio',
    action: 'Open the studio',
    icon: Mic,
    tile: 'bg-[rgba(167,139,250,0.16)] text-[#c4b5fd]',
    glow: 'rgba(167,139,250,0.18)',
  },
  {
    index: '03',
    title: 'Verified Assessments',
    copy: 'Short timed checks with full explanations and a verifiable credential.',
    href: '/assessments',
    action: 'Take an assessment',
    icon: Award,
    tile: 'bg-[rgba(94,231,242,0.14)] text-[var(--csc-accent-2)]',
    glow: 'rgba(94,231,242,0.16)',
  },
  {
    index: '04',
    title: 'AI Tutor 2.0',
    copy: 'A Socratic study companion that understands the page you are on.',
    href: '/tutor',
    action: 'Open the tutor',
    icon: Sparkles,
    tile: 'bg-[rgba(255,126,157,0.14)] text-[#ff9bb1]',
    glow: 'rgba(255,126,157,0.16)',
  },
];

export default function HomePage() {
  const totalTopics = topics.length;
  const liveTopics = topics.filter((topic) => topic.status === 'active').length;

  return (
    <div className="overflow-hidden">
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <CosmicField className="absolute inset-0 h-full w-full opacity-80" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,var(--csc-bg)_100%)] opacity-60" />
        </div>

        <div className="relative mx-auto grid w-full max-w-[1240px] items-center gap-12 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:pb-24 lg:pt-16">
          <div className="min-w-0">
            <p className="csc-kicker csc-rise">
              AI-native CS learning · {totalTopics} modules
            </p>

            <h1 className="csc-display csc-rise csc-rise-1 mt-5 text-[clamp(3rem,7.2vw,6.2rem)] leading-[0.88] tracking-[-0.055em] text-[var(--csc-ink)]">
              Learn
              <span className="block">anything.</span>
              <span className="csc-gradient-text font-serif-accent mt-1 block text-[0.9em] font-medium italic tracking-[-0.03em]">
                See it happen.
              </span>
            </h1>

            <p className="csc-lede csc-rise csc-rise-2 mt-6 max-w-xl">
              An AI-native learning universe for computer science. Visual lessons,
              adaptive practice, and a path that assembles around your goals.
            </p>

            <div className="csc-rise csc-rise-3 mt-8 flex flex-wrap items-center gap-3">
              <Link href="/topics" className="csc-btn csc-btn-primary">
                Start exploring
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/tutor" className="csc-btn csc-btn-ghost">
                <Sparkles className="h-4 w-4 text-[var(--csc-accent-2)]" aria-hidden="true" />
                Open AI Tutor
              </Link>
            </div>

            <div className="csc-rise csc-rise-4 mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-[var(--csc-muted)]">
              <span className="inline-flex items-center gap-2">
                <span className="csc-pulse-dot h-1.5 w-1.5 rounded-full bg-[var(--csc-highlight)]" aria-hidden="true" />
                {liveTopics} live lessons
              </span>
              <span>{totalTopics} modules</span>
              <span>8 disciplines</span>
              <span>Free forever</span>
            </div>

            <div className="csc-rise csc-rise-4 mt-8 max-w-xl">
              <HeroSearch totalTopics={totalTopics} indexedItems={INDEXED_SEARCH_ITEMS} />
            </div>
          </div>

          <div className="csc-rise csc-rise-2 min-w-0">
            <PathComposer />
          </div>
        </div>

        {/* Kinetic ticker */}
        <div
          className="csc-marquee relative overflow-hidden border-y border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_40%,transparent)] py-3.5"
          style={{
            maskImage: 'linear-gradient(to right, transparent, black 9%, black 91%, transparent)',
            WebkitMaskImage: 'linear-gradient(to right, transparent, black 9%, black 91%, transparent)',
          }}
        >
          <div className="csc-marquee-track">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center gap-8 pr-8" aria-hidden="true">
                {TICKER_ITEMS.map((item) => (
                  <span key={`${copy}-${item}`} className="flex items-center gap-8 whitespace-nowrap">
                    <span className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--csc-muted)]">
                      {item}
                    </span>
                    <span className="h-1 w-1 rotate-45 bg-[var(--csc-highlight)]" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── For you today ────────────────────────────────────────────── */}
      <section
        aria-label="For you today"
        className="mx-auto w-full max-w-[1240px] px-5 pt-10 sm:px-8 sm:pt-12"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <ContinueLearning />
          <DailyChallenge />
        </div>
      </section>

      {/* ── Learning universe explorer ───────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="csc-kicker">The learning universe</p>
            <h2 className="csc-page-title mt-3">
              Choose your{' '}
              <span className="csc-gradient-text font-serif-accent font-medium italic">
                universe.
              </span>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[var(--csc-muted)]">
            Eight disciplines, {totalTopics} modules, one connected map. Preview a track
            before you dive in.
          </p>
        </div>

        <div className="mt-9">
          <SubjectExplorer />
        </div>
      </section>

      {/* ── Playground ───────────────────────────────────────────────── */}
      <section className="border-y border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_32%,transparent)]">
        <div className="mx-auto w-full max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="csc-kicker">Learn by playing</p>
              <h2 className="csc-page-title mt-3">
                Less reading.{' '}
                <span className="csc-gradient-text font-serif-accent font-medium italic">
                  More understanding.
                </span>
              </h2>
            </div>
            <Link
              href="/topics"
              className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[var(--csc-accent-2)] transition-colors hover:text-[var(--csc-highlight)]"
            >
              Browse all {totalTopics} topics
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-9 grid gap-4 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-7">
              <MiniLessonDemo />
            </div>
            <div className="flex flex-col gap-4 lg:col-span-5">
              {LIVE_LESSONS.map((lesson) => {
                const Icon = lesson.icon;
                return (
                  <Link
                    key={lesson.href}
                    href={lesson.href}
                    style={{ backgroundImage: lesson.glow }}
                    className="csc-glass group relative flex min-h-[12rem] flex-1 flex-col overflow-hidden rounded-[24px] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[color-mix(in_srgb,var(--csc-accent-2)_45%,var(--csc-line))] sm:p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className={`flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 ${lesson.tile}`}>
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--csc-muted)]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--csc-highlight)]" aria-hidden="true" />
                        Live
                      </span>
                    </div>
                    <p className="mt-4 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--csc-muted)]">
                      {lesson.domain}
                    </p>
                    <h3 className="display mt-1.5 text-[1.65rem] leading-[1.0] text-[var(--csc-ink)] transition-colors group-hover:text-[var(--csc-accent-2)]">
                      {lesson.title}
                    </h3>
                    <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--csc-muted)]">
                      {lesson.copy}
                    </p>
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-extrabold text-[var(--csc-ink)]">
                      Explore the simulation
                      <ArrowUpRight
                        className="h-3.5 w-3.5 text-[var(--csc-accent-2)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── Tools ────────────────────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1240px] px-5 py-16 sm:px-8 sm:py-24">
        <div className="max-w-2xl">
          <p className="csc-kicker">Beyond the lessons</p>
          <h2 className="csc-page-title mt-3">
            Practice. Prove.{' '}
            <span className="csc-gradient-text font-serif-accent font-medium italic">Own it.</span>
          </h2>
        </div>

        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <article
                key={tool.href}
                className="csc-glass group relative flex flex-col overflow-hidden rounded-[24px] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[color-mix(in_srgb,var(--csc-accent-2)_40%,var(--csc-line))]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full blur-2xl"
                  style={{ backgroundColor: tool.glow }}
                />
                <div className="relative flex items-center justify-between">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 ${tool.tile}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[10px] font-bold text-[var(--csc-muted)]">
                    {tool.index}
                  </span>
                </div>
                <h3 className="display relative mt-5 text-[1.35rem] leading-[1.05] text-[var(--csc-ink)]">
                  {tool.title}
                </h3>
                <p className="relative mt-2 flex-1 text-sm leading-relaxed text-[var(--csc-muted)]">
                  {tool.copy}
                </p>
                <Link
                  href={tool.href}
                  className="relative mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--csc-accent-2)] transition-colors hover:text-[var(--csc-highlight)]"
                >
                  {tool.action}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      {/* ── Closing invitation ───────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1240px] px-5 pb-16 sm:px-8 sm:pb-24">
        <div className="csc-glass-strong relative overflow-hidden rounded-[32px] px-6 py-16 text-center sm:px-12 sm:py-20">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -left-24 -top-24 h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.3),transparent_64%)] blur-2xl" />
            <div className="absolute -bottom-32 -right-20 h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.24),transparent_64%)] blur-2xl" />
            <div className="csc-orbit absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[var(--csc-line)] opacity-70" />
            <div className="absolute left-1/2 top-1/2 h-[22rem] w-[22rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--csc-line)] opacity-60" />
          </div>

          <div className="relative flex flex-col items-center">
            <p className="csc-kicker justify-center">Free forever · Open source</p>
            <h2 className="csc-page-title mt-5 max-w-3xl text-[clamp(2.4rem,5.2vw,4.2rem)]">
              Curiosity is the only{' '}
              <span className="csc-gradient-text font-serif-accent font-medium italic">
                prerequisite.
              </span>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[var(--csc-muted)] sm:text-base">
              Start with one topic. The path assembles as you go — no paywalls, no
              pressure, no account required.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/topics" className="csc-btn csc-btn-primary">
                Pick your first topic
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/revision" className="csc-btn csc-btn-ghost">
                Print a revision sheet
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-bold text-[var(--csc-muted)]">
              <span>{totalTopics} modules</span>
              <span aria-hidden="true" className="h-1 w-1 rotate-45 bg-[var(--csc-line-strong)]" />
              <span>8 disciplines</span>
              <span aria-hidden="true" className="h-1 w-1 rotate-45 bg-[var(--csc-line-strong)]" />
              <span>{liveTopics} live lessons</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
