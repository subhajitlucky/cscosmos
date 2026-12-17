"use client";

import Link from "next/link";
import { ArrowRight, Compass, Target } from "lucide-react";
import { domainPath } from "@/data/domains";
import type { DomainMasterySummary, MasteryTopic } from "@/lib/mastery";

interface WeakAreaCalloutProps {
  weakArea: DomainMasterySummary | null;
  recommendedTopic: MasteryTopic | null;
  hasActivity: boolean;
}

const ASIDE_CLASS =
  "flex h-full min-w-0 flex-col rounded-3xl border border-[var(--csc-line)] bg-[var(--csc-surface)] p-5 text-[var(--csc-ink)] sm:p-7 lg:col-span-4";

const LABEL_CLASS =
  "inline-flex items-center gap-2 text-[11px] font-semibold text-[var(--csc-muted)]";

const INK_BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--csc-ink)] px-4 text-xs font-semibold text-[var(--csc-bg)] transition-transform duration-200 hover:-translate-y-0.5 focus-ring";

const GHOST_BUTTON =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--csc-line-strong)] px-4 text-xs font-semibold text-[var(--csc-ink)] transition-colors duration-200 hover:bg-[var(--csc-bg)] focus-ring";

export function WeakAreaCallout({
  weakArea,
  recommendedTopic,
  hasActivity,
}: WeakAreaCalloutProps) {
  if (!weakArea) {
    return (
      <aside aria-labelledby="weak-area-heading" className={ASIDE_CLASS}>
        <p className={LABEL_CLASS}>
          <Target className="h-3.5 w-3.5" aria-hidden="true" />
          Weak area
        </p>
        <h3
          id="weak-area-heading"
          className="display mt-3 break-words text-[1.8rem] font-bold leading-[1.02]"
        >
          No active domains yet
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-[var(--csc-muted)]">
          Once active topics are available, your lowest-mastery domain is highlighted here with a
          suggested next topic.
        </p>
        <div className="mt-auto pt-6">
          <Link href="/topics" className={GHOST_BUTTON}>
            Browse topics
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </aside>
    );
  }

  return (
    <aside aria-labelledby="weak-area-heading" className={ASIDE_CLASS}>
      <p className={LABEL_CLASS}>
        {hasActivity ? (
          <Target className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {hasActivity ? "Weak area" : "Getting started"}
      </p>
      <h3
        id="weak-area-heading"
        className="display mt-3 break-words text-[1.9rem] font-bold leading-[0.98]"
      >
        {hasActivity ? weakArea.name : `Start with ${weakArea.name}`}
      </h3>

      {hasActivity ? (
        <>
          <p className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-[var(--csc-muted)]">
            <span className="display text-4xl font-extrabold leading-none text-[var(--csc-ink)] tabular-nums">
              {weakArea.percent}%
            </span>
            <span>
              average mastery · {weakArea.total} active topic
              {weakArea.total === 1 ? "" : "s"}
            </span>
          </p>
          <div
            role="progressbar"
            aria-label={`${weakArea.name} mastery`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={weakArea.percent}
            aria-valuetext={`${weakArea.percent}% average mastery in ${weakArea.name}`}
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--csc-surface-2)]"
          >
            <div
              className={`h-full rounded-full ${weakArea.color} transition-[width] duration-500 ease-out motion-reduce:transition-none`}
              style={{ width: `${weakArea.percent}%` }}
            />
          </div>
          <p className="mt-4 text-sm leading-relaxed text-[var(--csc-muted)]">
            Your lowest-mastery domain with active topics — one focused session here lifts your
            average fastest.
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-[var(--csc-muted)]">
          No mastery signals yet. Open a topic from today&apos;s plan or browse the catalog —
          visits, completions, and reviews build your map automatically.
        </p>
      )}

      {recommendedTopic && (
        <div className="mt-5 border-t border-[var(--csc-line)] pt-4">
          <p className="text-[11px] font-semibold text-[var(--csc-muted)]">Suggested next</p>
          <Link
            href={recommendedTopic.canonicalPath}
            className="mt-2 flex items-start justify-between gap-2 rounded-sm text-sm font-semibold leading-snug text-[var(--csc-ink)] hover:underline focus-ring"
          >
            <span className="min-w-0 break-words">{recommendedTopic.name}</span>
            <ArrowRight className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
          <p className="mt-1 text-[11px] capitalize text-[var(--csc-muted)]">
            {recommendedTopic.difficulty} · {recommendedTopic.estimatedMinutes} min
          </p>
        </div>
      )}

      <div className="mt-auto flex flex-wrap gap-2.5 pt-6">
        <Link href={domainPath(weakArea.domainKey)} className={INK_BUTTON}>
          Explore domain
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <Link href="/topics" className={GHOST_BUTTON}>
          All topics
        </Link>
      </div>
    </aside>
  );
}
