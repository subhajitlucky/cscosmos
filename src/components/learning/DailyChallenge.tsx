import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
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

  return (
    <div className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--csc-line)] bg-[var(--csc-surface)]">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--csc-muted)]">Daily challenge</p>
          <p className="mt-0.5 truncate text-sm font-semibold text-foreground">{challenge.name}</p>
          <p className="mt-0.5 text-xs text-[var(--csc-muted)]">{challenge.domain}</p>
        </div>
      </div>
      <Link
        href={challenge.canonicalPath}
        className="csc-btn csc-btn-primary h-10 min-h-0 shrink-0 px-4 text-xs"
      >
        Open challenge
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
