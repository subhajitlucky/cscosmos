"use client";

import { useMemo } from "react";
import {
  ACTIVITY_HEATMAP_WEEKS,
  buildActivityHeatmap,
  type ActivityLevel,
} from "@/lib/progress-dashboard";

const LEVEL_CLASSES: Record<ActivityLevel, string> = {
  0: "bg-secondary",
  1: "bg-primary/20",
  2: "bg-primary/40",
  3: "bg-primary/60",
  4: "bg-primary/90",
};

const LEVELS: ActivityLevel[] = [0, 1, 2, 3, 4];
const WEEKDAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""] as const;
const GRID_TEMPLATE_ROWS = "repeat(7, minmax(0, 1fr))";

export function ActivityHeatmap({
  visited,
  now,
}: {
  visited: Record<string, number>;
  now: number;
}) {
  const heatmap = useMemo(
    () => buildActivityHeatmap(visited, now, ACTIVITY_HEATMAP_WEEKS),
    [visited, now]
  );

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    []
  );

  const rangeLabel = useMemo(() => {
    const start = new Date(heatmap.startTimestamp);
    const end = new Date(heatmap.endTimestamp);
    const shortFormatter = new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
    });
    const startLabel =
      start.getFullYear() === end.getFullYear()
        ? shortFormatter.format(start)
        : new Intl.DateTimeFormat(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
          }).format(start);
    return `${startLabel} – ${shortFormatter.format(end)}`;
  }, [heatmap.startTimestamp, heatmap.endTimestamp]);

  const elapsedDays = useMemo(
    () =>
      heatmap.weeks.reduce(
        (count, week) => count + week.days.filter((day) => !day.isFuture).length,
        0
      ),
    [heatmap.weeks]
  );

  const activeDayCells = useMemo(
    () =>
      heatmap.weeks
        .flatMap((week) => week.days)
        .filter((day) => day.count > 0)
        .map((day) => ({
          dateKey: day.dateKey,
          label: dateFormatter.format(new Date(day.timestamp)),
          count: day.count,
        })),
    [heatmap.weeks, dateFormatter]
  );

  const heatmapSummary = `Activity heatmap for the last ${ACTIVITY_HEATMAP_WEEKS} weeks (${rangeLabel}): ${heatmap.activeDays} active day${
    heatmap.activeDays === 1 ? "" : "s"
  }, ${heatmap.totalVisits} topic visit${heatmap.totalVisits === 1 ? "" : "s"}.`;

  return (
    <section
      aria-labelledby="activity-heatmap-heading"
      className="glass-card flex h-full flex-col rounded-2xl border border-border p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
            Consistency
          </p>
          <h3
            id="activity-heatmap-heading"
            className="mt-1 text-base font-bold text-foreground"
          >
            Activity
          </h3>
        </div>
        <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
          {rangeLabel}
        </p>
      </div>

      <p className="sr-only">
        {activeDayCells.length === 0
          ? `No visits recorded in the last ${ACTIVITY_HEATMAP_WEEKS} weeks.`
          : `Active days in the last ${ACTIVITY_HEATMAP_WEEKS} weeks: ${activeDayCells
              .map(
                (day) =>
                  `${day.label} (${day.count} ${day.count === 1 ? "visit" : "visits"})`
              )
              .join(", ")}.`}
      </p>

      <div className="mt-5 flex flex-1 flex-col justify-center gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="img"
          aria-label={heatmapSummary}
          className="mx-auto w-fit shrink-0 sm:mx-0"
        >
          <div className="flex gap-2" aria-hidden="true">
            <div
              className="grid gap-1"
              style={{ gridTemplateRows: GRID_TEMPLATE_ROWS }}
            >
              {WEEKDAY_LABELS.map((label, index) => (
                <span
                  key={index}
                  className="flex h-4 items-center text-[9px] leading-none text-muted-foreground"
                >
                  {label}
                </span>
              ))}
            </div>
            <div
              className="grid grid-flow-col gap-1"
              style={{ gridTemplateRows: GRID_TEMPLATE_ROWS }}
            >
              {heatmap.weeks.flatMap((week) =>
                week.days.map((day) => {
                  const dateLabel = dateFormatter.format(new Date(day.timestamp));
                  const title = day.isFuture
                    ? undefined
                    : day.count > 0
                      ? `${day.count} ${day.count === 1 ? "visit" : "visits"} on ${dateLabel}`
                      : `No visits on ${dateLabel}`;
                  return (
                    <span
                      key={day.dateKey}
                      title={title}
                      className={`h-4 w-4 rounded-[3px] ${
                        day.isFuture ? "bg-transparent" : LEVEL_CLASSES[day.level]
                      }`}
                    />
                  );
                })
              )}
            </div>
          </div>
        </div>

        <dl className="grid w-full grid-cols-2 gap-3 sm:w-36 sm:grid-cols-1">
          <div className="rounded-xl border border-border/70 bg-background/40 px-3.5 py-2.5">
            <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              Active days
            </dt>
            <dd className="mt-1 flex items-baseline gap-1 text-xl font-black leading-none text-foreground tabular-nums">
              {heatmap.activeDays}
              <span className="text-[11px] font-medium text-muted-foreground">
                / {elapsedDays}
              </span>
            </dd>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/40 px-3.5 py-2.5">
            <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              Visits
            </dt>
            <dd className="mt-1 text-xl font-black leading-none text-foreground tabular-nums">
              {heatmap.totalVisits}
            </dd>
          </div>
        </dl>
      </div>

      {!heatmap.hasActivity && (
        <p className="mt-4 rounded-xl border border-dashed border-border bg-background/40 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
          No visits in the last {ACTIVITY_HEATMAP_WEEKS} weeks yet. Open any topic and it
          will start filling in this calendar.
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
        <span className="text-[11px] text-muted-foreground">
          Each square is one day
        </span>
        <span
          className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground"
          aria-hidden="true"
        >
          Less
          {LEVELS.map((level) => (
            <span
              key={level}
              className={`h-2.5 w-2.5 rounded-[2px] ${LEVEL_CLASSES[level]}`}
            />
          ))}
          More
        </span>
      </div>
    </section>
  );
}
