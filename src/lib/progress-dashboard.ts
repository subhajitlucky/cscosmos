import type { DomainKey } from "@/data/domains";

export interface ProgressTopic {
  slug: string;
  domain: DomainKey;
  status: string;
}

export interface OverallProgress {
  completed: number;
  total: number;
  remaining: number;
  percent: number;
}

export interface DomainProgressInput {
  name: string;
  domainKey: DomainKey;
  color: string;
}

export interface DomainProgress extends DomainProgressInput {
  completed: number;
  total: number;
  percent: number;
}

export const CERTIFICATE_TOPIC_THRESHOLD = 10;

export interface CertificateMilestone {
  threshold: number;
  completed: number;
  remaining: number;
  percent: number;
  reached: boolean;
}

export const ACTIVITY_HEATMAP_WEEKS = 12;

export type ActivityLevel = 0 | 1 | 2 | 3 | 4;

export interface HeatmapDay {
  /** Local calendar day key in YYYY-MM-DD form. */
  dateKey: string;
  /** Local midnight timestamp for the day. */
  timestamp: number;
  count: number;
  level: ActivityLevel;
  isFuture: boolean;
}

export interface HeatmapWeek {
  /** Sunday through Saturday. */
  days: HeatmapDay[];
}

export interface ActivityHeatmapData {
  weeks: HeatmapWeek[];
  activeDays: number;
  totalVisits: number;
  maxDayCount: number;
  startTimestamp: number;
  endTimestamp: number;
  hasActivity: boolean;
}

function toPercent(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((done / total) * 100)));
}

/** Overall completion across currently active topics only. */
export function calculateOverallProgress(
  topics: readonly ProgressTopic[],
  completedSlugs: Iterable<string>
): OverallProgress {
  const completedSet = new Set(completedSlugs);
  let total = 0;
  let completed = 0;

  for (const topic of topics) {
    if (topic.status !== "active") continue;
    total += 1;
    if (completedSet.has(topic.slug)) completed += 1;
  }

  return {
    completed,
    total,
    remaining: total - completed,
    percent: toPercent(completed, total),
  };
}

/** Per-domain completion counts, preserving the supplied domain order. */
export function calculateDomainProgress(
  domains: readonly DomainProgressInput[],
  topics: readonly ProgressTopic[],
  completedSlugs: Iterable<string>
): DomainProgress[] {
  const completedSet = new Set(completedSlugs);
  const totals = new Map<DomainKey, number>();
  const done = new Map<DomainKey, number>();

  for (const topic of topics) {
    if (topic.status !== "active") continue;
    totals.set(topic.domain, (totals.get(topic.domain) ?? 0) + 1);
    if (completedSet.has(topic.slug)) {
      done.set(topic.domain, (done.get(topic.domain) ?? 0) + 1);
    }
  }

  return domains.map((domain) => {
    const total = totals.get(domain.domainKey) ?? 0;
    const completed = done.get(domain.domainKey) ?? 0;
    return {
      name: domain.name,
      domainKey: domain.domainKey,
      color: domain.color,
      completed,
      total,
      percent: toPercent(completed, total),
    };
  });
}

/** Progress toward the certificate threshold (default: 10 completed topics). */
export function calculateCertificateMilestone(
  completedCount: number,
  threshold: number = CERTIFICATE_TOPIC_THRESHOLD
): CertificateMilestone {
  const safeThreshold = Math.max(
    1,
    Math.floor(Number.isFinite(threshold) ? threshold : CERTIFICATE_TOPIC_THRESHOLD)
  );
  const safeCompleted = Math.max(
    0,
    Math.floor(Number.isFinite(completedCount) ? completedCount : 0)
  );
  const remaining = Math.max(0, safeThreshold - safeCompleted);

  return {
    threshold: safeThreshold,
    completed: safeCompleted,
    remaining,
    percent: Math.min(100, toPercent(safeCompleted, safeThreshold)),
    reached: safeCompleted >= safeThreshold,
  };
}

/** Local YYYY-MM-DD key matching the calendar day the user experienced. */
export function formatLocalDayKey(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getActivityLevel(count: number): ActivityLevel {
  if (!Number.isFinite(count) || count <= 0) return 0;
  const normalized = Math.floor(count);
  if (normalized >= 5) return 4;
  if (normalized >= 3) return 3;
  if (normalized === 2) return 2;
  return 1;
}

/**
 * Builds a Sunday-first 12-week activity calendar ending with the current week.
 * Future days in the current week are kept as empty placeholders so the grid
 * stays rectangular. Counts are based on the latest visit timestamp per topic,
 * which is what LearningState.visited stores.
 */
export function buildActivityHeatmap(
  visited: Record<string, number>,
  now: number,
  weekCount: number = ACTIVITY_HEATMAP_WEEKS
): ActivityHeatmapData {
  const safeWeekCount = Math.max(
    1,
    Math.floor(Number.isFinite(weekCount) ? weekCount : ACTIVITY_HEATMAP_WEEKS)
  );
  const nowDate = new Date(Number.isFinite(now) ? now : Date.now());
  const today = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
  const todayTime = today.getTime();

  const visitCounts = new Map<string, number>();
  for (const timestamp of Object.values(visited)) {
    if (typeof timestamp !== "number" || !Number.isFinite(timestamp)) continue;
    const key = formatLocalDayKey(timestamp);
    visitCounts.set(key, (visitCounts.get(key) ?? 0) + 1);
  }

  const currentWeekStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - today.getDay()
  );
  const gridStart = new Date(
    currentWeekStart.getFullYear(),
    currentWeekStart.getMonth(),
    currentWeekStart.getDate() - (safeWeekCount - 1) * 7
  );

  const weeks: HeatmapWeek[] = [];
  let activeDays = 0;
  let totalVisits = 0;
  let maxDayCount = 0;

  for (let weekIndex = 0; weekIndex < safeWeekCount; weekIndex += 1) {
    const days: HeatmapDay[] = [];
    for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
      const offset = weekIndex * 7 + dayIndex;
      const date = new Date(
        gridStart.getFullYear(),
        gridStart.getMonth(),
        gridStart.getDate() + offset
      );
      const timestamp = date.getTime();
      const dateKey = formatLocalDayKey(timestamp);
      const isFuture = timestamp > todayTime;
      const count = isFuture ? 0 : (visitCounts.get(dateKey) ?? 0);

      if (count > 0) {
        activeDays += 1;
        totalVisits += count;
        maxDayCount = Math.max(maxDayCount, count);
      }

      days.push({
        dateKey,
        timestamp,
        count,
        level: getActivityLevel(count),
        isFuture,
      });
    }
    weeks.push({ days });
  }

  return {
    weeks,
    activeDays,
    totalVisits,
    maxDayCount,
    startTimestamp: gridStart.getTime(),
    endTimestamp: todayTime,
    hasActivity: totalVisits > 0,
  };
}
