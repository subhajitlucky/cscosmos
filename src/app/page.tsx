import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Blocks,
  Boxes,
  BrainCircuit,
  Code2,
  Cpu,
  HardDrive,
  Layers,
  Mic,
  ShieldCheck,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { domains, domainPath, type DomainKey } from '@/data/domains';
import { topics } from '@/data/topics';
import { HeroDeck } from '@/components/home/HeroDeck';
import { SubjectDoodle } from '@/components/home/SubjectDoodle';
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

const DOMAIN_ICONS: Record<DomainKey, LucideIcon> = {
  fullstack: Code2,
  dsa: HardDrive,
  web3: Blocks,
  security: ShieldCheck,
  ai: BrainCircuit,
  corecs: Cpu,
  devops: Boxes,
  advanced: Layers,
};

const DOMAIN_COVERS: Record<DomainKey, string> = {
  fullstack: '#B9CEFF',
  dsa: '#B9F0D0',
  web3: '#D8C8FF',
  security: '#FFC1B0',
  ai: '#FFE08A',
  corecs: '#A9E4F5',
  devops: '#FFD0E0',
  advanced: '#D9F27A',
};

const TOOLS: ReadonlyArray<{
  index: string;
  title: string;
  copy: string;
  href: string;
  action: string;
  icon: LucideIcon;
  tile: string;
}> = [
  {
    index: '01',
    title: 'Problem Arena',
    copy: 'Adaptive practice that meets your level and explains every answer.',
    href: '/arena',
    action: 'Start a session',
    icon: Target,
    tile: 'bg-[#FFE08A]',
  },
  {
    index: '02',
    title: 'Interview Studio',
    copy: 'Timed role rounds, honest rubrics, and reports you choose to share.',
    href: '/mock-interview/studio',
    action: 'Open the studio',
    icon: Mic,
    tile: 'bg-[#D8C8FF]',
  },
  {
    index: '03',
    title: 'Verified Assessments',
    copy: 'Short checks with full explanations and a shareable credential.',
    href: '/assessments',
    action: 'Take an assessment',
    icon: Award,
    tile: 'bg-[#B9F0D0]',
  },
];

export default function HomePage() {
  const totalTopics = topics.length;
  const liveTopics = topics.filter((topic) => topic.status === 'active').length;

  return (
    <div className="overflow-hidden">
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute left-[6%] top-24 hidden h-20 w-20 rounded-full border-[3px] border-dashed border-[var(--csc-coral)] opacity-50 lg:block" />
          <div className="absolute right-[8%] top-36 hidden rotate-12 lg:block">
            <svg width="76" height="76" viewBox="0 0 76 76" fill="none" aria-hidden="true">
              <path
                d="M38 6l7.4 22.6L68 36l-22.6 7.4L38 66l-7.4-22.6L8 36l22.6-7.4L38 6z"
                fill="var(--csc-yellow)"
                stroke="#18231c"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="absolute left-[12%] top-[30rem] hidden -rotate-12 lg:block">
            <svg width="52" height="52" viewBox="0 0 52 52" fill="none" aria-hidden="true">
              <path
                d="M26 5l5 16 16 5-16 5-5 16-5-16-16-5 16-5 5-16z"
                fill="var(--csc-green)"
                stroke="#18231c"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[1240px] px-5 pb-6 pt-10 sm:px-8 sm:pt-14">
          <div className="mx-auto max-w-4xl text-center">
            <p className="csc-kicker csc-rise justify-center">Free interactive computer science</p>

            <h1 className="display csc-rise csc-rise-1 mt-5 text-[clamp(2.8rem,6.2vw,5.2rem)] leading-[1.02] text-[var(--csc-ink)]">
              Learn computer science
              <br />
              by <em className="italic text-primary">seeing it work.</em>
            </h1>

            <p className="csc-rise csc-rise-2 mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[var(--csc-muted)] sm:text-lg">
              Interactive lessons, visual simulations, and practice that adapts to you.
              258 modules across 8 subjects — free, no account needed.
            </p>

            <div className="csc-rise csc-rise-3 mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href="/topics" className="csc-btn csc-btn-primary">
                Start learning free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/arena" className="csc-btn csc-btn-ghost">
                Try a quick problem
              </Link>
            </div>

            <div className="csc-rise csc-rise-4 mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs font-bold text-[var(--csc-muted)]">
              <span>{liveTopics} live lessons</span>
              <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[var(--csc-line-strong)]" />
              <span>{totalTopics} interactive modules</span>
              <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[var(--csc-line-strong)]" />
              <span>Free forever</span>
            </div>

            <div className="csc-rise csc-rise-4 mx-auto mt-7 max-w-xl">
              <HeroSearch totalTopics={totalTopics} indexedItems={INDEXED_SEARCH_ITEMS} />
            </div>
          </div>

          <div className="csc-rise csc-rise-3 relative mt-12 sm:mt-14">
            <HeroDeck />
          </div>
        </div>
      </section>

      {/* ── For you today ────────────────────────────────────────────── */}
      <section
        aria-label="For you today"
        className="mx-auto w-full max-w-[1220px] px-5 pt-10 sm:px-8 sm:pt-14"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <ContinueLearning />
          <DailyChallenge />
        </div>
      </section>

      {/* ── Subjects ─────────────────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1220px] px-5 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="csc-kicker">Pick a subject</p>
            <h2 className="csc-page-title mt-3 max-w-2xl">
              What do you want to <em className="italic text-primary">understand?</em>
            </h2>
          </div>
          <Link
            href="/topics"
            className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[var(--csc-accent)] underline decoration-2 underline-offset-4 transition-colors hover:text-[var(--csc-ink)]"
          >
            Browse all {totalTopics} topics
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {domains.map((domain) => {
            const Icon = DOMAIN_ICONS[domain.domainKey];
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
                style={{ backgroundColor: DOMAIN_COVERS[domain.domainKey] }}
                className="group relative flex min-h-[12rem] flex-col overflow-hidden rounded-[22px] border-2 border-[#18231c] p-5 text-[#18231c] shadow-[0_6px_0_#18231c] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_9px_0_#18231c]"
              >
                <SubjectDoodle kind={domain.domainKey} />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#18231c] bg-[#fffdf7]/70 text-[#18231c]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#18231c] bg-[#fffdf7]/70 transition-colors group-hover:bg-[#18231c] group-hover:text-[#fffdf7]">
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="display relative z-10 mt-5 max-w-[11.5rem] text-[1.35rem] leading-[1.05] text-[#18231c]">
                  {domain.name}
                </h3>
                <p className="relative z-10 mt-auto pt-5 text-xs font-extrabold text-[#18231c]">
                  {liveCount} live · {inDomain.length} modules
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── Tools beyond the lessons ─────────────────────────────────── */}
      <section className="border-y border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface)_60%,transparent)]">
        <div className="mx-auto w-full max-w-[1220px] px-5 py-16 sm:px-8 sm:py-20">
          <div className="max-w-2xl">
            <p className="csc-kicker">Beyond the lessons</p>
            <h2 className="csc-page-title mt-3">
              Practice it. Prove it. <em className="italic text-primary">Own it.</em>
            </h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <article key={tool.href} className="csc-surface flex flex-col p-6">
                  <div className="flex items-center justify-between">
                    <span className="display text-2xl text-[var(--csc-muted)]">{tool.index}</span>
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[var(--csc-edge)] text-[#18231c] ${tool.tile}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <h3 className="display mt-6 text-[1.55rem] leading-[1.05]">{tool.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--csc-muted)]">{tool.copy}</p>
                  <Link
                    href={tool.href}
                    className="mt-6 inline-flex items-center gap-1.5 text-sm font-extrabold text-[var(--csc-accent)] transition-colors hover:text-[var(--csc-ink)]"
                  >
                    {tool.action}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Closing invitation ───────────────────────────────────────── */}
      <section className="mx-auto w-full max-w-[1220px] px-5 py-16 sm:px-8 sm:py-20">
        <div className="relative overflow-hidden rounded-[28px] border-2 border-[#18231c] bg-[#FFD166] px-6 py-14 text-center text-[#18231c] shadow-[0_8px_0_#18231c] sm:px-12 sm:py-16">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <svg className="absolute left-6 top-6 h-10 w-10 opacity-80" viewBox="0 0 40 40" fill="none">
              <path d="M20 3l4.4 12.6L37 20l-12.6 4.4L20 37l-4.4-12.6L3 20l12.6-4.4L20 3z" fill="#fffdf7" stroke="#18231c" strokeWidth="2" strokeLinejoin="round" />
            </svg>
            <svg className="absolute bottom-6 right-7 h-8 w-8 rotate-12 opacity-80" viewBox="0 0 40 40" fill="none">
              <circle cx="20" cy="20" r="15" fill="#ff6b4a" stroke="#18231c" strokeWidth="2" />
            </svg>
            <svg className="absolute right-[18%] top-8 hidden h-7 w-7 opacity-70 sm:block" viewBox="0 0 28 28" fill="none">
              <path d="M14 2l3 9 9 3-9 3-3 9-3-9-9-3 9-3 3-9z" fill="#2bc177" stroke="#18231c" strokeWidth="2" strokeLinejoin="round" />
            </svg>
          </div>

          <div className="relative flex flex-col items-center">
            <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#18231c]">
              Free, open, and built to be explored
            </p>
            <h2 className="display mt-4 max-w-2xl text-[clamp(2.1rem,4.6vw,3.7rem)] leading-[1.04] text-[#18231c]">
              Curiosity is the only <em className="italic">prerequisite.</em>
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#18231c]">
              Start with one topic. Go as deep as you want — no paywalls, no pressure.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/topics"
                className="inline-flex h-12 items-center gap-2 rounded-[14px] border-2 border-[#18231c] bg-[#18231c] px-5 text-sm font-extrabold text-[#fffdf7] shadow-[0_4px_0_#0a120e] transition-transform duration-150 hover:-translate-y-0.5 focus-ring"
              >
                Pick your first topic
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/revision"
                className="inline-flex h-12 items-center rounded-[14px] border-2 border-[#18231c] bg-[#fffdf7] px-5 text-sm font-extrabold text-[#18231c] shadow-[0_4px_0_#18231c] transition-transform duration-150 hover:-translate-y-0.5 focus-ring"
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
