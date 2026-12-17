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
    <section aria-labelledby="domain-mastery-heading" className="scroll-mt-24 space-y-6">
      <div className="min-w-0">
        <h2
          id="domain-mastery-heading"
          className="display text-[2.1rem] font-extrabold leading-[0.95] text-[var(--csc-ink)] sm:text-[2.6rem]"
        >
          Domain mastery
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--csc-muted)]">
          Average mastery across active topics in each discipline.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 rounded-3xl border border-[var(--csc-line)] bg-[var(--csc-surface)] p-5 sm:p-8 lg:col-span-8">
          <ul className="grid list-none gap-x-10 gap-y-7 p-0 sm:grid-cols-2">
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
                        className="flex min-w-0 items-start gap-2 rounded-sm text-sm font-semibold leading-snug text-[var(--csc-ink)] hover:underline focus-ring"
                      >
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${domain.color}`}
                          aria-hidden="true"
                        />
                        <span className="break-words">{domain.name}</span>
                      </Link>
                      {isFocus && (
                        <span className="shrink-0 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                          Focus
                        </span>
                      )}
                    </div>
                    <span
                      className={`shrink-0 text-lg font-bold leading-none tabular-nums ${
                        domain.total === 0
                          ? "text-[var(--csc-muted)]"
                          : "text-[var(--csc-ink)]"
                      }`}
                    >
                      {domain.total === 0 ? "—" : `${domain.percent}%`}
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`${domain.name} mastery`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={domain.percent}
                    aria-valuetext={valueText}
                    className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--csc-surface-2)]"
                  >
                    <div
                      className={`h-full rounded-full ${domain.color} transition-[width] duration-500 ease-out motion-reduce:transition-none`}
                      style={{ width: `${domain.percent}%` }}
                    />
                  </div>

                  <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--csc-muted)]">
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
