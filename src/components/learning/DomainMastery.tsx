"use client";

import Link from "next/link";
import { domainPath } from "@/data/domains";
import type { DomainProgress } from "@/lib/progress-dashboard";

export function DomainMastery({ domains }: { domains: DomainProgress[] }) {
  return (
    <section
      aria-labelledby="domain-mastery-heading"
      className="csc-surface flex h-full flex-col p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <p className="text-xs font-medium text-[var(--csc-muted)]">Coverage</p>
          <h3
            id="domain-mastery-heading"
            className="display mt-1 text-[1.35rem] font-bold leading-tight text-foreground"
          >
            Domain mastery
          </h3>
        </div>
        <p className="text-xs text-[var(--csc-muted)]">Completed / active topics</p>
      </div>

      <ul className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {domains.map((domain) => (
          <li key={domain.domainKey} className="min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <Link
                href={domainPath(domain.domainKey)}
                className="focus-ring flex min-w-0 items-baseline gap-2 rounded-sm text-sm font-medium leading-snug text-foreground hover:text-primary"
              >
                <span
                  className={`h-1.5 w-1.5 shrink-0 translate-y-[-2px] rounded-full ${domain.color}`}
                  aria-hidden="true"
                />
                <span className="break-words">{domain.name}</span>
              </Link>
              <span className="shrink-0 whitespace-nowrap font-mono text-xs leading-5 text-[var(--csc-muted)] tabular-nums">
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
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--csc-surface-2)]"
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
