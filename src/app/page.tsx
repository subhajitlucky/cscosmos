import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Mic,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { domains, domainPath } from '@/data/domains';
import { topics } from '@/data/topics';
import { CosmosOrbit } from '@/components/home/CosmosOrbit';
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
  'Memory Allocators',
  'JavaScript Runtime',
  'TCP/IP Packets',
  'CPU Pipeline',
  'SQL Query Engine',
  'Merkle Trees',
  'EVM Opcodes',
  'Neural Networks',
  'Docker Namespaces',
  'B-Tree Indexes',
] as const;

const PATHWAYS: ReadonlyArray<{
  index: string;
  title: string;
  copy: string;
  href: string;
  action: string;
  icon: LucideIcon;
}> = [
  {
    index: '01',
    title: 'Problem Arena',
    copy: 'Adaptive mixed practice that learns your weak spots and queues the review.',
    href: '/arena',
    action: 'Start a session',
    icon: Target,
  },
  {
    index: '02',
    title: 'Interview Studio',
    copy: 'Timed role tracks, anchored rubrics, and private reports you choose to share.',
    href: '/mock-interview/studio',
    action: 'Open the studio',
    icon: Mic,
  },
  {
    index: '03',
    title: 'Verified Assessments',
    copy: 'Short timed checks with full explanations and a shareable credential.',
    href: '/assessments',
    action: 'Take an assessment',
    icon: Award,
  },
];

export default function HomePage() {
  const totalTopics = topics.length;
  const liveTopics = topics.filter((topic) => topic.status === 'active').length;

  return (
    <div className="overflow-hidden">
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-64 right-[-12rem] h-[44rem] w-[44rem] rounded-full bg-[radial-gradient(circle,var(--csc-aurora-1),transparent_66%)] blur-2xl" />
          <div className="absolute left-[-14rem] top-24 h-[32rem] w-[32rem] rounded-full bg-[radial-gradient(circle,var(--csc-aurora-2),transparent_66%)] blur-2xl" />
          <div className="csc-dot-grid absolute inset-x-0 top-0 h-[38rem] opacity-35" />
        </div>

        <div className="relative mx-auto grid w-full max-w-[1280px] items-center gap-10 px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-6 lg:pb-20 lg:pt-14">
          <div className="min-w-0">
            <p className="csc-kicker csc-rise">
              {liveTopics} live engines · {totalTopics} modules
            </p>

            <h1 className="csc-display csc-rise csc-rise-1 mt-6 text-[clamp(2.9rem,5.8vw,5.25rem)] leading-[0.98]">
              <span className="block">See how</span>
              <span className="block text-primary">code moves.</span>
            </h1>

            <p className="csc-lede csc-rise csc-rise-2 mt-6">
              Interactive deep-dives into the systems behind computing — from one
              array index to the edge of AI.
            </p>

            <div className="csc-rise csc-rise-3 mt-8 flex flex-wrap items-center gap-3">
              <Link href="/topics" className="csc-btn csc-btn-primary">
                Start exploring
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/arena" className="csc-btn csc-btn-ghost">
                Try the Arena
              </Link>
            </div>

            <div className="csc-rise csc-rise-4 mt-8 max-w-xl">
              <HeroSearch totalTopics={totalTopics} indexedItems={INDEXED_SEARCH_ITEMS} />
            </div>
          </div>

          <div className="csc-rise csc-rise-2 relative min-w-0">
            <CosmosOrbit />
          </div>
        </div>
      </section>

      {/* ── Live engine ticker ───────────────────────────────────────── */}
      <div
        className="csc-marquee relative overflow-hidden border-y border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_45%,transparent)] py-3.5"
        style={{
          maskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
          WebkitMaskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
        }}
      >
        <div className="csc-marquee-track">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center gap-7 pr-7" aria-hidden="true">
              {TICKER_ITEMS.map((item) => (
                <span key={`${copy}-${item}`} className="flex items-center gap-7 whitespace-nowrap">
                  <span className="text-[13px] font-semibold tracking-[-0.01em] text-[var(--csc-muted)]">
                    {item}
                  </span>
                  <span className="h-1 w-1 rounded-full bg-[var(--csc-accent)]" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ── Today strip ──────────────────────────────────────────────── */}
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8">
        <div className="divide-y divide-[var(--csc-line)]">
          <ContinueLearning />
          <DailyChallenge />
        </div>
      </div>

      {/* ── Three pathways ───────────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1280px] px-5 py-20 sm:px-8 sm:py-24">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="csc-kicker">Beyond reading</p>
            <h2 className="csc-display mt-4 max-w-2xl text-[clamp(2.1rem,4vw,3.2rem)]">
              Practice, prove, <span className="text-primary">and remember.</span>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[var(--csc-muted)]">
            Three ways to turn curiosity into skill — all free, all in your browser.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PATHWAYS.map((path) => {
            const Icon = path.icon;
            return (
              <Link
                key={path.href}
                href={path.href}
                className="group relative flex flex-col overflow-hidden rounded-[22px] border border-[var(--csc-line)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--csc-surface)_96%,white_4%),var(--csc-surface))] p-6 shadow-[0_24px_60px_-46px_rgba(2,6,23,0.6)] transition-all duration-300 hover:-translate-y-1 hover:border-[color-mix(in_srgb,var(--csc-accent)_45%,var(--csc-line))] hover:shadow-[0_28px_58px_-34px_var(--csc-glow)]"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--csc-accent)] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                />
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-accent)_10%,transparent)] text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[11px] text-[var(--csc-muted)]">{path.index}</span>
                </div>
                <h3 className="display mt-6 text-[1.45rem] font-semibold tracking-[-0.03em]">
                  {path.title}
                </h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-[var(--csc-muted)]">
                  {path.copy}
                </p>
                <span className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[var(--csc-ink)]">
                  {path.action}
                  <ArrowRight
                    className="h-4 w-4 text-primary transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── Domain map ───────────────────────────────────────────────── */}
      <section className="border-y border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_35%,transparent)]">
        <div className="mx-auto w-full max-w-[1280px] px-5 py-20 sm:px-8 sm:py-24">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="csc-kicker">Eight disciplines</p>
              <h2 className="csc-display mt-4 text-[clamp(2.1rem,4vw,3.2rem)]">
                The whole map.
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--csc-muted)]">
                One catalog, from foundations to frontier. Pick a door and go as deep as you want.
              </p>
            </div>
            <Link
              href="/topics"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--csc-ink)] transition-colors hover:text-primary"
            >
              Browse all {totalTopics} topics
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {domains.map((domain, index) => {
              const count = topics.filter(
                (topic) =>
                  topic.domain === domain.domainKey ||
                  topic.crossListedDomains?.includes(domain.domainKey)
              ).length;
              return (
                <Link
                  key={domain.domainKey}
                  href={domainPath(domain.domainKey)}
                  className="group flex min-h-[8.5rem] flex-col justify-between rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_85%,transparent)] p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--csc-accent)_45%,var(--csc-line))] hover:bg-[var(--csc-surface)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-[var(--csc-muted)]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 text-[var(--csc-muted)] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <h3 className="display text-[1.05rem] font-semibold leading-snug tracking-[-0.02em] transition-colors group-hover:text-primary">
                      {domain.name}
                    </h3>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--csc-muted)]">
                      {count} {count === 1 ? 'module' : 'modules'}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Closing invitation ───────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1280px] px-5 py-20 sm:px-8 sm:py-24">
        <div className="relative overflow-hidden rounded-[32px] border border-[var(--csc-line)] bg-[var(--csc-surface)] px-6 py-16 text-center shadow-[0_36px_90px_-60px_rgba(2,6,23,0.8)] sm:px-12 sm:py-20">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-24 -top-32 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,var(--csc-aurora-1),transparent_64%)] blur-2xl" />
            <div className="absolute -bottom-40 -left-24 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,var(--csc-aurora-2),transparent_64%)] blur-2xl" />
            <div className="absolute left-1/2 top-1/2 h-[24rem] w-[24rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--csc-line)] opacity-70" />
          </div>
          <div className="relative flex flex-col items-center">
            <p className="csc-kicker">Free, open, and built to be explored</p>
            <h2 className="csc-display mt-5 max-w-3xl text-[clamp(2.1rem,4.6vw,3.8rem)]">
              Curiosity is the only <span className="text-primary">prerequisite.</span>
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--csc-muted)]">
              Start with one topic. Go as deep as you want.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/topics" className="csc-btn csc-btn-primary">
                Pick your first topic
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/revision" className="csc-btn csc-btn-ghost">
                Print a revision sheet
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
