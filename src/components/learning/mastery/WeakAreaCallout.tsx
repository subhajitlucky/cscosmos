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

export function WeakAreaCallout({
  weakArea,
  recommendedTopic,
  hasActivity,
}: WeakAreaCalloutProps) {
  if (!weakArea) {
    return (
      <aside
        aria-labelledby="weak-area-heading"
        className="glass-card flex h-full min-w-0 flex-col rounded-2xl border border-border p-5 sm:p-6 lg:col-span-4"
      >
        <p className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          <Target className="h-3.5 w-3.5" aria-hidden="true" />
          Weak area
        </p>
        <h3
          id="weak-area-heading"
          className="mt-2 break-words text-lg font-bold leading-snug text-foreground"
        >
          No active domains yet
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Once active topics are available, your lowest-mastery domain will be highlighted
          here with a suggested next topic.
        </p>
        <div className="mt-auto pt-4">
          <Link
            href="/topics"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-ring"
          >
            Browse topics
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-labelledby="weak-area-heading"
      className="glass-card flex h-full min-w-0 flex-col rounded-2xl border border-border p-5 sm:p-6 lg:col-span-4"
    >
      <p className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {hasActivity ? (
          <Target className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {hasActivity ? "Weak area" : "Getting started"}
      </p>
      <h3
        id="weak-area-heading"
        className="mt-2 break-words text-lg font-bold leading-snug text-foreground"
      >
        {hasActivity ? weakArea.name : `Start with ${weakArea.name}`}
      </h3>

      {hasActivity ? (
        <>
          <p className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
            <span className="font-display text-2xl font-extrabold text-foreground tabular-nums">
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
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary"
          >
            <div
              className={`h-full rounded-full ${weakArea.color} transition-[width] duration-500 ease-out motion-reduce:transition-none`}
              style={{ width: `${weakArea.percent}%` }}
            />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Your lowest-mastery domain with active topics. One focused session here lifts
            your overall average fastest.
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          No mastery signals yet. Open a topic from today&apos;s plan or browse the catalog —
          visits, completions, and reviews build your mastery map automatically.
        </p>
      )}

      {recommendedTopic && (
        <div className="mt-4 rounded-xl border border-border/70 bg-background/50 p-3">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Suggested next
          </p>
          <Link
            href={recommendedTopic.canonicalPath}
            className="mt-1.5 flex items-start justify-between gap-2 rounded-sm text-sm font-semibold leading-snug text-foreground hover:underline focus-ring"
          >
            <span className="min-w-0 break-words">{recommendedTopic.name}</span>
            <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </Link>
          <p className="mt-1 text-[11px] capitalize text-muted-foreground">
            {recommendedTopic.difficulty} · {recommendedTopic.estimatedMinutes} min
          </p>
        </div>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <Link
          href={domainPath(weakArea.domainKey)}
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-ring"
        >
          Explore domain
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <Link
          href="/topics"
          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50 focus-ring"
        >
          All topics
        </Link>
      </div>
    </aside>
  );
}
