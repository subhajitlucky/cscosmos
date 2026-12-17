import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock,
  FlaskConical,
  GitBranch,
  Layers,
  ListChecks,
  Sparkles,
  Target,
} from 'lucide-react';
import { topics, type Topic } from '@/data/topics';
import { domains } from '@/data/domains';
import {
  DOMAIN_LABELS,
  buildTopicBlueprint,
  type CatalogItem,
} from '@/lib/catalog';
import { getCatalog } from '@/lib/catalog-server';

interface TopicInDevelopmentProps {
  topic: Topic;
  viewName?: string;
  activeTopics?: Topic[];
}

const STARTER_ICONS = [BookOpen, GitBranch, FlaskConical];

function shortName(name: string): string {
  return name.replace(/\s*\([^)]*\)/g, '').trim();
}

export function TopicInDevelopment({ topic, viewName, activeTopics = [] }: TopicInDevelopmentProps) {
  const domainInfo = domains.find((d) => d.domainKey === topic.domain);
  const domainName = domainInfo?.name || DOMAIN_LABELS[topic.domain];
  const catalog = getCatalog();
  const blueprint = buildTopicBlueprint(topic.slug, catalog);
  const liveStarters = (blueprint?.liveStarters ?? []).slice(0, 3);
  const stages = blueprint?.stages ?? [
    { index: '01', title: 'Mental model', detail: `Core ideas behind ${topic.name}.` },
    { index: '02', title: 'Interactive walkthrough', detail: 'A visual lab currently in active development.' },
    { index: '03', title: 'Checkpoint', detail: 'Adaptive questions and a short verification.' },
  ];
  const fallbackActive: CatalogItem[] = activeTopics.slice(0, 4).map((item) => ({
    slug: item.slug,
    name: item.name,
    domain: item.domain,
    status: item.status,
    difficulty: item.difficulty,
    estimatedMinutes: item.estimatedMinutes,
    tags: item.tags,
    prerequisites: item.prerequisites,
    related: item.related,
    canonicalPath: item.canonicalPath,
    shortDescription: item.shortDescription,
  }));
  const starters = liveStarters.length > 0
    ? liveStarters
    : fallbackActive.map((item) => ({ item, reason: 'Same-domain starter' }));
  const foundation = blueprint?.foundation ?? starters[0]?.item ?? null;

  return (
    <div className="mx-auto mt-8 max-w-5xl space-y-8 pb-8 sm:mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/${topic.domain}`}
          className="inline-flex items-center gap-2 text-xs font-bold text-[var(--csc-muted)] transition-colors hover:text-[var(--csc-ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to {domainName}
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--csc-accent-2)_40%,var(--csc-line))] bg-[color-mix(in_srgb,var(--csc-accent-2)_8%,transparent)] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[var(--csc-accent-2)]">
          <Clock className="h-3 w-3" aria-hidden="true" />
          Blueprint · in active development
        </span>
      </div>

      <section className="csc-glass-strong overflow-hidden rounded-[28px] p-6 sm:p-8 md:p-10">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--csc-line-strong)] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[var(--csc-muted)]">
                <Sparkles className="h-3 w-3 text-[var(--csc-accent-2)]" aria-hidden="true" />
                {domainName}
              </span>
              {viewName && (
                <span className="rounded-full border border-[var(--csc-line)] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">
                  View: {viewName}
                </span>
              )}
            </div>

            <h1 className="display mt-4 text-[clamp(2.1rem,5vw,3.8rem)] font-bold leading-[0.98] tracking-[-0.045em] text-[var(--csc-ink)]">
              {topic.name}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--csc-muted)] sm:text-base">
              {topic.shortDescription} The full interactive module is in active development —
              this blueprint already gives you a live fast-track, the concepts to watch for,
              and a tutor to question while you wait.
            </p>

            <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] px-3 py-2.5">
                <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">Level</dt>
                <dd className="mt-1 text-sm font-extrabold capitalize text-[var(--csc-ink)]">{topic.difficulty}</dd>
              </div>
              <div className="rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] px-3 py-2.5">
                <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">Est. time</dt>
                <dd className="mt-1 text-sm font-extrabold text-[var(--csc-ink)]">{topic.estimatedMinutes} min</dd>
              </div>
              <div className="rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] px-3 py-2.5">
                <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">Status</dt>
                <dd className="mt-1 text-sm font-extrabold text-[var(--csc-accent-2)]">Blueprint</dd>
              </div>
              <div className="rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] px-3 py-2.5">
                <dt className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--csc-muted)]">Live in domain</dt>
                <dd className="mt-1 text-sm font-extrabold text-[var(--csc-ink)]">
                  {catalog.filter((item) => item.domain === topic.domain && item.status === 'active').length}
                </dd>
              </div>
            </dl>

            {topic.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-1.5">
                {topic.tags.slice(0, 8).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[var(--csc-line)] px-2.5 py-1 text-[10px] font-semibold text-[var(--csc-muted)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {foundation ? (
                <Link href={foundation.canonicalPath} className="csc-btn csc-btn-primary">
                  Start with {shortName(foundation.name)}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <Link href="/topics" className="csc-btn csc-btn-primary">
                  Browse live modules
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
              <Link href={`/tutor?topic=${encodeURIComponent(topic.slug)}`} className="csc-btn csc-btn-ghost">
                <Sparkles className="h-4 w-4 text-[var(--csc-accent-2)]" aria-hidden="true" />
                Ask Guided Tutor
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-bg)_42%,transparent)] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-accent-2)]">
                Live fast-track
              </p>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[var(--csc-muted)]">
                <Target className="h-3 w-3" aria-hidden="true" />
                Ready now
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--csc-muted)]">
              The closest live modules to study while this one is being built.
            </p>
            <ol className="mt-4 space-y-2.5">
              {starters.map((entry, index) => {
                const Icon = STARTER_ICONS[index % STARTER_ICONS.length];
                return (
                  <li key={entry.item.slug}>
                    <Link
                      href={entry.item.canonicalPath}
                      className="group flex items-start gap-3 rounded-2xl border border-[var(--csc-line)] bg-[color-mix(in_srgb,var(--csc-surface-solid)_34%,transparent)] px-3 py-3 transition-colors hover:border-[color-mix(in_srgb,var(--csc-accent-2)_45%,var(--csc-line))]"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--csc-accent-2)_14%,transparent)] text-[var(--csc-accent-2)]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[9px] font-extrabold uppercase tracking-[0.12em] text-[var(--csc-accent-2)]">
                          {String(index + 1).padStart(2, '0')} · {entry.reason}
                        </span>
                        <span className="mt-0.5 block text-sm font-extrabold leading-snug text-[var(--csc-ink)]">
                          {entry.item.name}
                        </span>
                        <span className="mt-0.5 block text-[10px] capitalize text-[var(--csc-muted)]">
                          {entry.item.difficulty} · {entry.item.estimatedMinutes} min
                        </span>
                      </span>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[var(--csc-muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ol>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--csc-line)] pt-3 text-xs font-bold">
              <Link href="/arena" className="text-[var(--csc-ink)] transition-colors hover:text-[var(--csc-accent-2)]">
                Practice in Arena
              </Link>
              <Link href="/revision" className="text-[var(--csc-ink)] transition-colors hover:text-[var(--csc-accent-2)]">
                Build a revision sheet
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="blueprint-stages-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="csc-kicker">Module blueprint</p>
            <h2
              id="blueprint-stages-heading"
              className="display mt-3 text-[clamp(1.8rem,3.2vw,2.5rem)] font-bold leading-[1] tracking-[-0.04em] text-[var(--csc-ink)]"
            >
              How this module will teach it.
            </h2>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-[var(--csc-muted)]">
            Every CSCosmos module follows the same three-stage learning loop: build the model,
            play with it, then prove it.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {stages.map((stage, index) => {
            const Icon = [BookOpen, FlaskConical, ListChecks][index % 3];
            return (
              <article
                key={stage.index}
                className="csc-surface flex h-full flex-col rounded-2xl p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--csc-line)] bg-[var(--csc-surface-2)] text-[var(--csc-accent-2)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[10px] font-bold tracking-[0.12em] text-[var(--csc-muted)]">
                    {stage.index}
                  </span>
                </div>
                <h3 className="display mt-4 text-lg font-bold tracking-[-0.025em] text-[var(--csc-ink)]">
                  {stage.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--csc-muted)]">{stage.detail}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="csc-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--csc-muted)]">
              Keep the loop going
            </p>
            <h2 className="display mt-2 text-xl font-bold tracking-[-0.025em] text-[var(--csc-ink)]">
              Learn the nearest live skill today.
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--csc-muted)]">
              The catalog has {topics.filter((item) => item.status === 'active').length} live
              interactive modules across 8 disciplines — the blueprint is wired into the same
              progress, notes, and tutor system.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/${topic.domain}`} className="csc-btn csc-btn-primary h-10 min-h-0 px-4 text-xs">
              Explore {domainName.split(' ')[0]}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link href="/topics" className="csc-btn csc-btn-ghost h-10 min-h-0 px-4 text-xs">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              All {topics.length} topics
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
