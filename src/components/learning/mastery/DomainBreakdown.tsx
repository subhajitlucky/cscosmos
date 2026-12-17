"use client";

import Link from "next/link";
import { domainPath } from "@/data/domains";
import type { DomainMasterySummary, MasteryTopic } from "@/lib/mastery";
import { WeakAreaCallout } from "./WeakAreaCallout";

interface DomainBreakdownProps {
  domainMastery: DomainMasterySummary[];
  weakArea: DomainMasterySummary | null;
  recommendedTopic: MasteryTopic | null;
  hasActivity: boolean;
}

export function DomainBreakdown({
  domainMastery,
  weakArea,
  recommendedTopic,
  hasActivity,
}: DomainBreakdownProps) {
  return (
    <section aria-labelledby="domain-mastery-heading" className="scroll-mt-24 space-y-4">
      <div className="min-w-0">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          Coverage map
        </p>
        <h2
          id="domain-mastery-heading"
          className="mt-1 text-2xl font-bold tracking-tight text-foreground"
        >
          Domain mastery
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Average mastery score per domain across active topics — completion, visits, review
          strength, and recency combined.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        <div className="glass-card min-w-0 rounded-2xl border border-border p-5 sm:p-6 lg:col-span-8">
          <ul className="grid list-none gap-x-8 gap-y-5 p-0 sm:grid-cols-2">
            {domainMastery.map((domain) => {
              const isFocus = hasActivity && weakArea?.domainKey === domain.domainKey;
              const valueText =
                domain.total === 0
                  ? "No active topics in this domain"
                  : `${domain.percent}% average mastery across ${domain.total} active topic${domain.total === 1 ? "" : "s"}`;

              return (
                <li key={domain.domainKey} className="min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <Link
                        href={domainPath(domain.domainKey)}
                        className="flex min-w-0 items-start gap-2 rounded-sm text-sm font-semibold leading-snug text-foreground hover:underline focus-ring"
                      >
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${domain.color}`}
                          aria-hidden="true"
                        />
                        <span className="break-words">{domain.name}</span>
                      </Link>
                      {isFocus && (
                        <span className="inline-flex shrink-0 items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                          Focus
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 whitespace-nowrap font-mono text-xs leading-5 text-muted-foreground tabular-nums">
                      <span className="font-semibold text-foreground">
                        {domain.total === 0 ? "—" : `${domain.percent}%`}
                      </span>
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`${domain.name} mastery`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={domain.percent}
                    aria-valuetext={valueText}
                    className="mt-2.5 h-2 overflow-hidden rounded-full bg-secondary"
                  >
                    <div
                      className={`h-full rounded-full ${domain.color} transition-[width] duration-500 ease-out motion-reduce:transition-none`}
                      style={{ width: `${domain.percent}%` }}
                    />
                  </div>

                  <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                    {domain.total === 0
                      ? "No active topics in this domain yet."
                      : `${domain.mastered} mastered · ${domain.practicing} practicing · ${domain.learning} learning · ${domain.notStarted} not started`}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>

        <WeakAreaCallout
          weakArea={weakArea}
          recommendedTopic={recommendedTopic}
          hasActivity={hasActivity}
        />
      </div>
    </section>
  );
}
