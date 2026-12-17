import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Blocks,
  BookOpen,
  Boxes,
  BrainCircuit,
  Check,
  Code2,
  Cpu,
  HardDrive,
  Layers,
  ShieldCheck,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { domains, domainPath, type DomainKey } from '@/data/domains';
import { topics } from '@/data/topics';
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

const DOMAIN_STYLES: Record<
  DomainKey,
  { icon: LucideIcon; tile: string }
> = {
  fullstack: { icon: Code2, tile: 'bg-blue-500/10 text-blue-700 dark:text-blue-300' },
  dsa: { icon: HardDrive, tile: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' },
  web3: { icon: Blocks, tile: 'bg-violet-500/10 text-violet-700 dark:text-violet-300' },
  security: { icon: ShieldCheck, tile: 'bg-rose-500/10 text-rose-700 dark:text-rose-300' },
  ai: { icon: BrainCircuit, tile: 'bg-amber-500/10 text-amber-700 dark:text-amber-300' },
  corecs: { icon: Cpu, tile: 'bg-teal-500/10 text-teal-700 dark:text-teal-300' },
  devops: { icon: Boxes, tile: 'bg-sky-500/10 text-sky-700 dark:text-sky-300' },
  advanced: { icon: Layers, tile: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300' },
};

const FEATURED_LESSONS: ReadonlyArray<{
  title: string;
  domain: string;
  href: string;
  copy: string;
  icon: LucideIcon;
  tile: string;
  band: string;
  bar: string;
}> = [
  {
    title: 'Memory Allocators & Heap Management',
    domain: 'Core Computer Science',
    href: '/corecs/memory-allocators',
    copy: 'Watch malloc split, coalesce, and fragment a real heap — block by block.',
    icon: HardDrive,
    tile: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
    band: 'from-amber-500/10 via-amber-400/5 to-transparent',
    bar: 'bg-amber-500',
  },
  {
    title: 'JavaScript Runtime & Event Loop',
    domain: 'Full Stack Development',
    href: '/fullstack/jsviz',
    copy: 'Step through the call stack, microtasks, and timers in real time.',
    icon: Code2,
    tile: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
    band: 'from-blue-500/10 via-blue-400/5 to-transparent',
    bar: 'bg-blue-500',
  },
  {
    title: 'CPU Pipeline & Instruction Cycle',
    domain: 'Core Computer Science',
    href: '/corecs/program-cosmos',
    copy: 'Fetch, decode, and execute instructions while registers update live.',
    icon: Cpu,
    tile: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
    band: 'from-violet-500/10 via-violet-400/5 to-transparent',
    bar: 'bg-violet-500',
  },
];

const LEARNING_LOOP = [
  {
    step: '01',
    title: 'Visualize it',
    copy: 'See the concept move before you read a definition.',
    href: '/topics',
    action: 'Browse lessons',
  },
  {
    step: '02',
    title: 'Practice it',
    copy: 'Adaptive questions meet you at your level and explain every miss.',
    href: '/arena',
    action: 'Try the Arena',
  },
  {
    step: '03',
    title: 'Prove it',
    copy: 'Timed assessments and mock interviews turn effort into evidence.',
    href: '/assessments',
    action: 'Take an assessment',
  },
] as const;

export default function HomePage() {
  const totalTopics = topics.length;
  const liveTopics = topics.filter((topic) => topic.status === 'active').length;

  return (
    <div className="overflow-hidden">
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-56 right-[-10rem] h-[38rem] w-[38rem] rounded-full bg-[radial-gradient(circle,var(--csc-aurora-1),transparent_66%)] blur-2xl" />
          <div className="absolute left-[-12rem] top-36 h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,var(--csc-aurora-2),transparent_66%)] blur-2xl" />
          <div className="csc-dot-grid absolute right-0 top-0 h-[34rem] w-[54%] opacity-30" />
        </div>

        <div className="relative mx-auto grid w-full max-w-[1240px] items-center gap-10 px-5 pb-14 pt-10 sm:px-8 sm:pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:pb-20 lg:pt-16">
          <div className="min-w-0">
            <p className="csc-rise inline-flex items-center gap-2 rounded-full border border-[var(--csc-line)] bg-[var(--csc-surface)] px-3 py-1.5 text-xs font-bold text-[var(--csc-muted)] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[var(--csc-accent)]" aria-hidden="true" />
              Interactive computer science · {totalTopics} modules
            </p>

            <h1 className="csc-display csc-rise csc-rise-1 mt-6 text-[clamp(2.85rem,5.2vw,4.6rem)] leading-[1.05]">
              <span className="block">See how</span>
              <span className="block text-primary">code moves.</span>
            </h1>

            <p className="csc-lede csc-rise csc-rise-2 mt-5 max-w-lg">
              Interactive lessons that let you watch algorithms run, practice with instant
              feedback, and prove what you know.
            </p>

            <div className="csc-rise csc-rise-3 mt-7 flex flex-wrap items-center gap-3">
              <Link href="/topics" className="csc-btn csc-btn-primary">
                Start learning free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/arena" className="csc-btn csc-btn-ghost">
                Try a quick problem
              </Link>
            </div>

            <div className="csc-rise csc-rise-4 mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-[var(--csc-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[var(--csc-accent)]" aria-hidden="true" />
                Free forever
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[var(--csc-accent)]" aria-hidden="true" />
                No account needed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[var(--csc-accent)]" aria-hidden="true" />
                {liveTopics} live lessons
              </span>
            </div>

            <div className="csc-rise csc-rise-4 mt-7 max-w-xl">
              <HeroSearch totalTopics={totalTopics} indexedItems={INDEXED_SEARCH_ITEMS} />
            </div>
          </div>

          <div className="csc-rise csc-rise-2 min-w-0">
            <MiniLessonDemo />
          </div>
        </div>
      </section>

      {/* ── For you today ────────────────────────────────────────────── */}
      <section aria-label="For you today" className="mx-auto w-full max-w-[1240px] px-5 sm:px-8">
        <div className="grid gap-4 md:grid-cols-2">
          <ContinueLearning />
          <DailyChallenge />
        </div>
      </section>

      {/* ── Featured interactive lessons ─────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1240px] px-5 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="csc-kicker">Learn by doing</p>
            <h2 className="csc-page-title mt-3">Start with something visual.</h2>
          </div>
          <Link
            href="/topics"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--csc-accent)] transition-colors hover:text-[color-mix(in_srgb,var(--csc-accent)_80%,black)]"
          >
            Browse all {totalTopics} topics
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {FEATURED_LESSONS.map((lesson) => {
            const Icon = lesson.icon;
            return (
              <Link
                key={lesson.href}
                href={lesson.href}
                className="csc-surface group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-[color-mix(in_srgb,var(--csc-accent)_40%,var(--csc-line))] hover:shadow-[0_22px_44px_-30px_rgba(18,33,27,0.4)]"
              >
                <div
                  className={`relative flex h-32 items-end overflow-hidden border-b border-[var(--csc-line)] bg-gradient-to-br ${lesson.band} p-5`}
                >
                  <div className="csc-dot-grid absolute inset-0 opacity-50" aria-hidden="true" />
                  <div className="absolute right-5 top-5 flex items-center gap-1.5 text-[11px] font-bold text-[var(--csc-muted)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                    Live lesson
                  </div>
                  <span
                    className={`relative flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--csc-line)] bg-[var(--csc-surface)] shadow-sm ${lesson.tile}`}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <div className="relative ml-auto flex items-end gap-1" aria-hidden="true">
                    {[30, 48, 38, 62].map((height, index) => (
                      <span
                        key={index}
                        className={`w-2 rounded-full opacity-30 transition-opacity duration-300 group-hover:opacity-60 ${lesson.bar}`}
                        style={{ height }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs font-bold text-[var(--csc-muted)]">{lesson.domain}</p>
                  <h3 className="mt-2 text-[1.05rem] font-extrabold leading-snug tracking-[-0.02em] text-foreground transition-colors group-hover:text-[var(--csc-accent)]">
                    {lesson.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--csc-muted)]">{lesson.copy}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--csc-accent)]">
                    Open visualizer
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── Course library ───────────────────────────────────────────── */}
      <section className="border-y border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_55%,transparent)]">
        <div className="mx-auto w-full max-w-[1240px] px-5 py-16 sm:px-8 sm:py-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="csc-kicker">Course library</p>
              <h2 className="csc-page-title mt-3">Eight disciplines. One clear path.</h2>
              <p className="csc-lede mt-3 text-base">
                Pick a subject, build the foundations, then go as deep as you want.
              </p>
            </div>
            <Link href="/topics" className="csc-btn csc-btn-ghost h-10 min-h-0 px-4 text-xs">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              View all topics
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {domains.map((domain) => {
              const style = DOMAIN_STYLES[domain.domainKey];
              const Icon = style.icon;
              const inDomain = topics.filter(
                (topic) =>
                  topic.domain === domain.domainKey ||
                  topic.crossListedDomains?.includes(domain.domainKey)
              );
              const liveCount = inDomain.filter((topic) => topic.status === 'active').length;
              return (
                <Link
                  key={domain.domainKey}
                  href={domainPath(domain.domainKey)}
                  className="csc-surface group flex flex-col p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--csc-accent)_35%,var(--csc-line))]"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${style.tile}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 text-[var(--csc-muted)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--csc-accent)]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-4 text-[1.02rem] font-extrabold leading-snug tracking-[-0.02em] text-foreground">
                    {domain.name}
                  </h3>
                  <p className="mt-1.5 text-xs font-semibold text-[var(--csc-muted)]">
                    {liveCount} live · {inDomain.length} modules
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--csc-accent)]">
                    Explore course
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Learning loop ────────────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1240px] px-5 py-16 sm:px-8 sm:py-20">
        <div className="max-w-2xl">
          <p className="csc-kicker">Built for understanding</p>
          <h2 className="csc-page-title mt-3">A learning loop that sticks.</h2>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {LEARNING_LOOP.map((item) => (
            <article key={item.step} className="csc-surface flex flex-col p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--csc-accent-soft)] text-xs font-extrabold text-[var(--csc-accent)]">
                  {item.step}
                </span>
                <h3 className="text-lg font-extrabold tracking-[-0.02em] text-foreground">
                  {item.title}
                </h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[var(--csc-muted)]">{item.copy}</p>
              <Link
                href={item.href}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--csc-accent)] transition-colors hover:text-[color-mix(in_srgb,var(--csc-accent)_80%,black)]"
              >
                {item.action}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* ── Closing invitation ───────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1240px] px-5 pb-16 sm:px-8 sm:pb-20">
        <div className="relative overflow-hidden rounded-[28px] bg-[#123a31] px-6 py-14 text-[#f5f3e9] sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.14] [background-image:radial-gradient(#f5f3e9_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)]"
          />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="flex items-center gap-2 text-xs font-bold text-[#9fe6d3]">
                <Target className="h-4 w-4" aria-hidden="true" />
                Free, open, and built to be explored
              </p>
              <h2 className="display mt-4 text-[clamp(1.9rem,4vw,3.1rem)] leading-[1.1] text-[#f8f6ec]">
                Curiosity is the only prerequisite.
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#c8d8d2]">
                Start with one topic. Go as deep as you want — your progress stays in your
                browser, and nothing sits behind a paywall.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link
                href="/topics"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#f4c152] px-5 text-sm font-bold text-[#17231d] transition-colors hover:bg-[#ffd27a] focus-ring"
              >
                Pick your first topic
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/revision"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-white/25 px-5 text-sm font-bold text-[#f5f3e9] transition-colors hover:bg-white/10 focus-ring"
              >
                Print a revision sheet
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
