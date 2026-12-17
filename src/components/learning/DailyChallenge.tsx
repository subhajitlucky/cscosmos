import Link from "next/link";
import { ArrowRight, Flame } from "lucide-react";
import { domains } from "@/data/domains";
import { topics } from "@/data/topics";

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

function hash(value: string): number {
  let result = 0;
  for (let i = 0; i < value.length; i += 1) {
    result = (result * 31 + value.charCodeAt(i)) >>> 0;
  }
  return result;
}

export function DailyChallenge() {
  const active = topics.filter((topic) => topic.status === "active");
  if (active.length === 0) return null;
  const challenge = active[hash(todayKey()) % active.length];
  const domainName =
    domains.find((domain) => domain.domainKey === challenge.domain)?.name ?? challenge.domain;

  return (
    <article className="csc-surface flex h-full flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[color-mix(in_srgb,var(--csc-accent-2)_35%,transparent)] bg-[color-mix(in_srgb,var(--csc-accent-2)_14%,transparent)] text-[var(--csc-accent-2)] shadow-[0_10px_28px_-14px_var(--csc-accent-2)]">
          <Flame className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-[var(--csc-muted)]">Daily challenge</p>
          <p className="mt-1 line-clamp-2 text-sm font-extrabold leading-snug text-foreground">
            {challenge.name}
          </p>
          <p className="mt-1 text-xs text-[var(--csc-muted)]">{domainName} · one fresh topic a day</p>
        </div>
      </div>
      <Link
        href={challenge.canonicalPath}
        className="csc-btn csc-btn-ghost h-10 min-h-0 shrink-0 px-4 text-xs"
      >
        Open challenge
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </article>
  );
}
