"use client";

import Link from "next/link";
import { domainPath } from "@/data/domains";
import type { DomainProgress } from "@/lib/progress-dashboard";

export function DomainMastery({ domains }: { domains: DomainProgress[] }) {
  return (
    <section
      aria-labelledby="domain-mastery-heading"
      className="glass-card flex h-full flex-col rounded-2xl border border-border p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
            Coverage
          </p>
          <h3
            id="domain-mastery-heading"
            className="mt-1 text-base font-bold text-foreground"
          >
            Domain mastery
          </h3>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Completed / active topics
        </p>
      </div>

      <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {domains.map((domain) => (
          <li key={domain.domainKey} className="min-w-0">
            <div className="flex items-start justify-between gap-3">
              <Link
                href={domainPath(domain.domainKey)}
                className="flex min-w-0 items-start gap-2 rounded-sm text-sm font-medium leading-snug text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${domain.color}`}
                  aria-hidden="true"
                />
                <span className="break-words">{domain.name}</span>
              </Link>
              <span className="shrink-0 whitespace-nowrap font-mono text-xs leading-5 text-muted-foreground tabular-nums">
                <span className="font-semibold text-foreground">{domain.completed}</span>
                /{domain.total}
                <span className="ml-2 inline-block w-8 text-right">
                  {domain.total === 0 ? "—" : `${domain.percent}%`}
                </span>
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={`${domain.name} completion`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={domain.percent}
              aria-valuetext={`${domain.completed} of ${domain.total} active topics completed`}
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out motion-reduce:transition-none"
                style={{ width: `${domain.percent}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
