import { describe, expect, it } from "vitest";
import {
  ACTIVITY_HEATMAP_WEEKS,
  buildActivityHeatmap,
  calculateCertificateMilestone,
  calculateDomainProgress,
  calculateOverallProgress,
  formatLocalDayKey,
  getActivityLevel,
  type DomainProgressInput,
  type ProgressTopic,
} from "./progress-dashboard";

const sampleTopics: ProgressTopic[] = [
  { slug: "reactcosmos", domain: "fullstack", status: "active" },
  { slug: "jsviz", domain: "fullstack", status: "active" },
  { slug: "state-management-data-fetching", domain: "fullstack", status: "coming-soon" },
  { slug: "arrayviz", domain: "dsa", status: "active" },
  { slug: "stack", domain: "dsa", status: "coming-soon" },
];

const sampleDomains: DomainProgressInput[] = [
  { name: "Full Stack Development", domainKey: "fullstack", color: "bg-blue-500" },
  { name: "Data Structures & Algorithms", domainKey: "dsa", color: "bg-green-500" },
  { name: "Artificial Intelligence", domainKey: "ai", color: "bg-red-500" },
];

describe("progress dashboard helpers", () => {
  it("calculates overall completion from active topics only", () => {
    expect(calculateOverallProgress(sampleTopics, ["reactcosmos", "stack", "reactcosmos"])).toEqual({
      completed: 1,
      total: 3,
      remaining: 2,
      percent: 33,
    });

    expect(calculateOverallProgress(sampleTopics, [])).toEqual({
      completed: 0,
      total: 3,
      remaining: 3,
      percent: 0,
    });

    expect(calculateOverallProgress([], ["reactcosmos"])).toEqual({
      completed: 0,
      total: 0,
      remaining: 0,
      percent: 0,
    });
  });

  it("rounds completion percentages to the nearest whole number", () => {
    const topics: ProgressTopic[] = [
      { slug: "a", domain: "dsa", status: "active" },
      { slug: "b", domain: "dsa", status: "active" },
      { slug: "c", domain: "dsa", status: "active" },
    ];

    expect(calculateOverallProgress(topics, ["a", "b"]).percent).toBe(67);
    expect(calculateOverallProgress(topics, ["a", "b", "c"]).percent).toBe(100);
  });

  it("calculates per-domain progress and keeps domain order", () => {
    const progress = calculateDomainProgress(sampleDomains, sampleTopics, [
      "reactcosmos",
      "jsviz",
      "stack",
    ]);

    expect(progress).toEqual([
      {
        name: "Full Stack Development",
        domainKey: "fullstack",
        color: "bg-blue-500",
        completed: 2,
        total: 2,
        percent: 100,
      },
      {
        name: "Data Structures & Algorithms",
        domainKey: "dsa",
        color: "bg-green-500",
        completed: 0,
        total: 1,
        percent: 0,
      },
      {
        name: "Artificial Intelligence",
        domainKey: "ai",
        color: "bg-red-500",
        completed: 0,
        total: 0,
        percent: 0,
      },
    ]);
  });

  it("handles certificate milestones below, at, and above the threshold", () => {
    expect(calculateCertificateMilestone(0)).toEqual({
      threshold: 10,
      completed: 0,
      remaining: 10,
      percent: 0,
      reached: false,
    });

    expect(calculateCertificateMilestone(3)).toEqual({
      threshold: 10,
      completed: 3,
      remaining: 7,
      percent: 30,
      reached: false,
    });

    expect(calculateCertificateMilestone(10)).toEqual({
      threshold: 10,
      completed: 10,
      remaining: 0,
      percent: 100,
      reached: true,
    });

    expect(calculateCertificateMilestone(14)).toEqual({
      threshold: 10,
      completed: 14,
      remaining: 0,
      percent: 100,
      reached: true,
    });
  });

  it("sanitizes invalid certificate milestone inputs", () => {
    expect(calculateCertificateMilestone(-4)).toEqual({
      threshold: 10,
      completed: 0,
      remaining: 10,
      percent: 0,
      reached: false,
    });

    expect(calculateCertificateMilestone(Number.NaN)).toEqual({
      threshold: 10,
      completed: 0,
      remaining: 10,
      percent: 0,
      reached: false,
    });

    expect(calculateCertificateMilestone(1, 4)).toMatchObject({
      threshold: 4,
      completed: 1,
      remaining: 3,
      percent: 25,
      reached: false,
    });
  });

  it("maps visit counts to heatmap levels", () => {
    expect(getActivityLevel(-2)).toBe(0);
    expect(getActivityLevel(Number.NaN)).toBe(0);
    expect(getActivityLevel(0)).toBe(0);
    expect(getActivityLevel(1)).toBe(1);
    expect(getActivityLevel(2)).toBe(2);
    expect(getActivityLevel(3)).toBe(3);
    expect(getActivityLevel(4)).toBe(3);
    expect(getActivityLevel(5)).toBe(4);
    expect(getActivityLevel(12)).toBe(4);
  });

  it("formats local day keys with zero-padded month and day", () => {
    const date = new Date(2026, 0, 5, 23, 59);
    expect(formatLocalDayKey(date.getTime())).toBe("2026-01-05");
  });

  it("builds a 12-week Sunday-first heatmap with summary counts", () => {
    const nowDate = new Date(2026, 11, 16, 15, 30);
    const now = nowDate.getTime();
    const today = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
    const twoDaysAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2, 9);
    const startOfGrid = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - today.getDay() - (ACTIVITY_HEATMAP_WEEKS - 1) * 7,
      12
    );
    const outsideWindow = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 100);

    const heatmap = buildActivityHeatmap(
      {
        a: now - 60_000,
        b: now - 120_000,
        c: twoDaysAgo.getTime(),
        d: startOfGrid.getTime(),
        old: outsideWindow.getTime(),
        invalid: Number.NaN,
      },
      now
    );

    expect(heatmap.weeks).toHaveLength(12);
    expect(heatmap.weeks.every((week) => week.days.length === 7)).toBe(true);
    expect(heatmap.weeks[0].days[0].dateKey).toBe(formatLocalDayKey(startOfGrid.getTime()));
    expect(new Date(heatmap.weeks[0].days[0].timestamp).getDay()).toBe(0);
    expect(heatmap.weeks[0].days[0].count).toBe(1);
    expect(heatmap.endTimestamp).toBe(today.getTime());
    expect(heatmap.hasActivity).toBe(true);
    expect(heatmap.totalVisits).toBe(4);
    expect(heatmap.activeDays).toBe(3);
    expect(heatmap.maxDayCount).toBe(2);

    const todayCell = heatmap.weeks.flatMap((week) => week.days).find(
      (day) => day.dateKey === formatLocalDayKey(today.getTime())
    );
    expect(todayCell).toMatchObject({ count: 2, level: 2, isFuture: false });

    const futureCells = heatmap.weeks.flatMap((week) => week.days).filter((day) => day.isFuture);
    expect(futureCells.every((day) => day.count === 0 && day.level === 0)).toBe(true);
    expect(futureCells.length).toBe(6 - today.getDay());
  });

  it("returns an empty 12-week heatmap when there are no visits", () => {
    const now = new Date(2026, 11, 16, 12).getTime();
    const heatmap = buildActivityHeatmap({}, now);

    expect(heatmap.weeks).toHaveLength(ACTIVITY_HEATMAP_WEEKS);
    expect(heatmap.activeDays).toBe(0);
    expect(heatmap.totalVisits).toBe(0);
    expect(heatmap.maxDayCount).toBe(0);
    expect(heatmap.hasActivity).toBe(false);
    expect(
      heatmap.weeks.flatMap((week) => week.days).every((day) => day.level === 0 && day.count === 0)
    ).toBe(true);
  });

  it("supports custom heatmap week counts and clamps invalid counts", () => {
    const now = new Date(2026, 11, 16, 12).getTime();
    expect(buildActivityHeatmap({}, now, 8).weeks).toHaveLength(8);
    expect(buildActivityHeatmap({}, now, 0).weeks).toHaveLength(1);
  });
});
