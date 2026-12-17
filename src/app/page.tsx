import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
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

const PATHWAYS = [
  {
    index: '01',
    title: 'Problem Arena',
    copy: 'Adaptive mixed practice that learns your weak spots and queues the review.',
    href: '/arena',
    action: 'Start a session',
  },
  {
    index: '02',
    title: 'Interview Studio',
    copy: 'Timed role tracks, real rubrics, and a private report you choose to share.',
    href: '/mock-interview/studio',
    action: 'Open the studio',
  },
  {
    index: '03',
    title: 'Verified Assessments',
    copy: 'Short timed checks with full explanations and a shareable credential.',
    href: '/assessments',
    action: 'Take an assessment',
  },
] as const;

export default function HomePage() {
  const totalTopics = topics.length;
  const liveTopics = topics.filter((t) => t.status === 'active').length;

  return (
    <div className="overflow-hidden">
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 top-[-18rem] h-[46rem] w-[46rem] rounded-full bg-[radial-gradient(circle,var(--csc-glow),transparent_66%)] blur-2xl"
        />
        <div className="relative mx-auto grid w-full max-w-[1400px] items-center gap-10 px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[1.04fr_0.96fr] lg:gap-8 lg:pb-24 lg:pt-20">
          <div className="min-w-0">
            <p className="csc-kicker csc-rise">
              {liveTopics} live engines · {totalTopics} modules
            </p>

            <h1 className="csc-display csc-rise csc-rise-1 mt-6 text-[clamp(3.05rem,6.2vw,5.9rem)] leading-[0.86]">
              <span className="block">See how</span>
              <span className="block text-primary">code</span>
              <span className="block text-primary">moves.</span>
            </h1>

            <p className="csc-lede csc-rise csc-rise-2 mt-7">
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

            <div className="csc-rise csc-rise-4 mt-9">
              <HeroSearch totalTopics={totalTopics} indexedItems={INDEXED_SEARCH_ITEMS} />
            </div>
          </div>

          <div className="csc-rise csc-rise-2 relative min-w-0">
            <CosmosOrbit />
          </div>
        </div>
      </section>

      {/* ── Live engine ticker ───────────────────────────────────────── */}
      <div className="csc-marquee relative overflow-hidden border-y border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_42%,transparent)] py-4">
        <div className="csc-marquee-track">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center gap-8 pr-8" aria-hidden="true">
              {TICKER_ITEMS.map((item) => (
                <span key={`${copy}-${item}`} className="flex items-center gap-8 whitespace-nowrap">
                  <span className="text-sm font-medium tracking-[-0.01em] text-[var(--csc-muted)]">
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
      <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8">
        <div className="divide-y divide-[var(--csc-line)]">
          <ContinueLearning />
          <DailyChallenge />
        </div>
      </div>

      {/* ── Three pathways ───────────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1320px] px-5 py-20 sm:px-8 sm:py-28">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="csc-kicker">Beyond reading</p>
            <h2 className="csc-display mt-5 max-w-2xl text-[clamp(2.6rem,5vw,4.4rem)]">
              Read less. <span className="text-primary">Do more.</span>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[var(--csc-muted)]">
            Three ways to turn curiosity into practice, proof, and a habit that sticks.
          </p>
        </div>

        <div className="mt-12 grid border-y border-[var(--csc-line)] md:grid-cols-3 md:divide-x md:divide-[var(--csc-line)]">
          {PATHWAYS.map((path) => (
            <Link
              key={path.href}
              href={path.href}
              className="group relative flex min-h-[15rem] flex-col justify-between py-7 transition-colors md:px-7 md:first:pl-0 md:last:pr-0"
            >
              <span className="font-mono text-[11px] text-[var(--csc-muted)]">{path.index}</span>
              <div className="mt-6">
                <h3 className="display text-[2rem] font-bold leading-none tracking-[-0.04em] transition-colors group-hover:text-primary sm:text-[2.35rem]">
                  {path.title}
                </h3>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-[var(--csc-muted)]">
                  {path.copy}
                </p>
              </div>
              <span className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[var(--csc-ink)]">
                {path.action}
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Domain index ─────────────────────────────────────────────── */}
      <section className="border-y border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_36%,transparent)]">
        <div className="mx-auto grid w-full max-w-[1320px] gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="csc-kicker">Eight disciplines</p>
            <h2 className="csc-display mt-5 text-[clamp(2.8rem,5vw,4.8rem)]">
              The whole map.
            </h2>
            <p className="csc-lede mt-5 text-base">
              One catalog, from foundations to frontier. Pick a door and go as deep
              as you want.
            </p>
            <Link
              href="/topics"
              className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[var(--csc-ink)] underline decoration-[var(--csc-line-strong)] underline-offset-[6px] transition-colors hover:decoration-[var(--csc-accent)]"
            >
              Browse all {totalTopics} topics
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="border-t border-[var(--csc-line)]">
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
                  className="group grid grid-cols-[2.2rem_1fr_auto] items-baseline gap-4 border-b border-[var(--csc-line)] py-5 transition-colors hover:border-[var(--csc-accent)]"
                >
                  <span className="font-mono text-[11px] text-[var(--csc-muted)]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0">
                    <span className="display block text-[1.45rem] font-bold leading-tight tracking-[-0.035em] transition-colors group-hover:text-primary sm:text-[1.9rem]">
                      {domain.name}
                    </span>
                    <span className="mt-1 block text-xs text-[var(--csc-muted)] sm:hidden">
                      {count} {count === 1 ? 'module' : 'modules'}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="hidden font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--csc-muted)] sm:inline">
                      {count} modules
                    </span>
                    <ArrowUpRight
                      className="h-5 w-5 text-[var(--csc-muted)] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Closing invitation ───────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="csc-dot-grid pointer-events-none absolute inset-0 opacity-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--csc-line)]"
        />
        <div className="relative mx-auto flex w-full max-w-[1320px] flex-col items-center px-5 py-24 text-center sm:px-8 sm:py-32">
          <p className="csc-kicker">Free, open, and built to be explored</p>
          <h2 className="csc-display mt-6 max-w-4xl text-[clamp(2.8rem,6.4vw,5.8rem)]">
            Curiosity is the only <span className="text-primary">prerequisite.</span>
          </h2>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/topics" className="csc-btn csc-btn-primary">
              Pick your first topic
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/revision" className="csc-btn csc-btn-ghost">
              Print a revision sheet
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
