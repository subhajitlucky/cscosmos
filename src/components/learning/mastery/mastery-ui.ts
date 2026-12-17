import { domains } from "@/data/domains";
import {
  calendarDayDiff,
  type DailyGoalProgress,
  type MasteryLevel,
  type ReviewQueueItem,
  type ReviewRating,
} from "@/lib/mastery";

export const DOMAIN_BY_KEY = new Map(domains.map((domain) => [domain.domainKey, domain]));

const LEVEL_BADGE_BASE =
  "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide";

export const LEVEL_BADGE_CLASSES: Record<MasteryLevel, string> = {
  "not-started": "border-border bg-secondary/60 text-muted-foreground",
  learning: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  practicing: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  mastered: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
};

export function levelBadgeClass(level: MasteryLevel): string {
  return `${LEVEL_BADGE_BASE} ${LEVEL_BADGE_CLASSES[level]}`;
}

export const RATING_CONFIG: Record<
  ReviewRating,
  { label: string; buttonClass: string; description: string }
> = {
  again: {
    label: "Again",
    buttonClass:
      "border-rose-500/30 bg-rose-500/[0.06] text-rose-700 hover:bg-rose-500/15 dark:text-rose-300",
    description: "Reset to 1 day and review sooner",
  },
  hard: {
    label: "Hard",
    buttonClass:
      "border-amber-500/30 bg-amber-500/[0.06] text-amber-700 hover:bg-amber-500/15 dark:text-amber-300",
    description: "Keep the current interval",
  },
  good: {
    label: "Good",
    buttonClass:
      "border-sky-500/30 bg-sky-500/[0.06] text-sky-700 hover:bg-sky-500/15 dark:text-sky-300",
    description: "Advance one step on the ladder",
  },
  easy: {
    label: "Easy",
    buttonClass:
      "border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300",
    description: "Advance two steps on the ladder",
  },
};

export function formatShortDate(timestamp: number): string {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** "Today" / "Tomorrow" / "In 4 days" / "2 days ago" for a timestamp vs now. */
export function formatDayLabel(timestamp: number, now: number): string {
  const diff = calendarDayDiff(now, timestamp);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1) return `In ${diff} days`;
  return `${Math.abs(diff)} days ago`;
}

export function describeNextReview(dueAt: number, now: number): string {
  if (dueAt <= now) return "due now";
  const days = calendarDayDiff(now, dueAt);
  if (days <= 0) return "later today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

export function describeUpcomingReview(item: ReviewQueueItem): string {
  if (item.daysUntilDue <= 0) return "Later today";
  if (item.daysUntilDue === 1) return `Tomorrow · ${formatShortDate(item.state.dueAt)}`;
  return `In ${item.daysUntilDue} days · ${formatShortDate(item.state.dueAt)}`;
}

export function dailyGoalSummary(goal: DailyGoalProgress): string {
  if (goal.met) {
    const bonus = goal.completed - goal.goal;
    return bonus > 0
      ? `Goal complete · +${bonus} bonus review${bonus === 1 ? "" : "s"} today.`
      : "Goal complete — nice work today.";
  }
  return `${goal.remaining} more review${goal.remaining === 1 ? "" : "s"} to hit today's goal.`;
}
