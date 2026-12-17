import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  ACTIVE_TOPIC_SLUGS,
  ASSIGNMENT_MAX_TOPICS,
  DUE_SOON_WINDOW_MS,
  INVITE_CODE_ALPHABET,
  INVITE_CODE_LENGTH,
  buildWorkspaceCsv,
  buildWorkspaceCsvExport,
  buildWorkspaceCsvFilename,
  canDeleteWorkspace,
  canEditWorkspace,
  canExportWorkspace,
  canLeaveWorkspace,
  canManageAssignments,
  canRegenerateInvite,
  computeWorkspaceAnalytics,
  escapeCsvCell,
  generateInviteCode,
  getActiveTopicCatalog,
  getDueStatus,
  getTopicMetadata,
  getWorkspacePermissions,
  isUuidString,
  isValidInviteCode,
  isValidIsoTimestamp,
  isValidTopicSlugShape,
  isWorkspaceRole,
  memberAlias,
  normalizeCompletedSlugs,
  normalizeInviteCode,
  parseDueAt,
  validateAssignmentDescription,
  validateAssignmentTitle,
  validateAssignmentTopicSlugs,
  validateWorkspaceDescription,
  validateWorkspaceName,
  workspaceMemberId,
  type WorkspaceAnalyticsAssignmentInput,
  type WorkspaceAnalyticsInput,
  type WorkspaceAnalyticsMemberInput,
} from "./workspaces";

const NOW = new Date("2027-01-10T12:00:00.000Z");

function makeMember(
  memberId: string,
  alias: string,
  overrides: Partial<WorkspaceAnalyticsMemberInput> = {}
): WorkspaceAnalyticsMemberInput {
  return {
    memberId,
    alias,
    role: "member",
    joinedAt: "2027-01-01T00:00:00.000Z",
    completedSlugs: [],
    ...overrides,
  };
}

function makeAssignment(
  id: string,
  title: string,
  overrides: Partial<WorkspaceAnalyticsAssignmentInput> = {}
): WorkspaceAnalyticsAssignmentInput {
  return {
    id,
    title,
    description: null,
    topicSlugs: ["reactcosmos"],
    dueAt: null,
    createdAt: "2027-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("workspace and assignment validation", () => {
  it("validates workspace names", () => {
    expect(validateWorkspaceName("  CS 101  ")).toEqual({ ok: true, value: "CS 101" });
    expect(validateWorkspaceName("a".repeat(80))).toEqual({ ok: true, value: "a".repeat(80) });
    expect(validateWorkspaceName("A")).toMatchObject({ ok: false });
    expect(validateWorkspaceName("a".repeat(81))).toMatchObject({ ok: false });
    expect(validateWorkspaceName("CS\n101")).toMatchObject({ ok: false });
    expect(validateWorkspaceName("bad\u0000name")).toMatchObject({ ok: false });
    expect(validateWorkspaceName(42)).toMatchObject({ ok: false });
    expect(validateWorkspaceName(undefined)).toMatchObject({ ok: false });
  });

  it("validates optional workspace descriptions", () => {
    expect(validateWorkspaceDescription(undefined)).toEqual({ ok: true, value: null });
    expect(validateWorkspaceDescription(null)).toEqual({ ok: true, value: null });
    expect(validateWorkspaceDescription("   ")).toEqual({ ok: true, value: null });
    expect(validateWorkspaceDescription("Line 1\r\nLine 2")).toEqual({
      ok: true,
      value: "Line 1\nLine 2",
    });
    expect(validateWorkspaceDescription("a".repeat(500))).toEqual({
      ok: true,
      value: "a".repeat(500),
    });
    expect(validateWorkspaceDescription("a".repeat(501))).toMatchObject({ ok: false });
    expect(validateWorkspaceDescription("bad\u0007bell")).toMatchObject({ ok: false });
    expect(validateWorkspaceDescription(123)).toMatchObject({ ok: false });
  });

  it("validates assignment titles and descriptions", () => {
    expect(validateAssignmentTitle(" Practice React ")).toEqual({
      ok: true,
      value: "Practice React",
    });
    expect(validateAssignmentTitle("x")).toMatchObject({ ok: false });
    expect(validateAssignmentTitle("a".repeat(121))).toMatchObject({ ok: false });
    expect(validateAssignmentTitle("line\nbreak")).toMatchObject({ ok: false });
    expect(validateAssignmentDescription("")).toEqual({ ok: true, value: null });
    expect(validateAssignmentDescription("Do this\nand that")).toEqual({
      ok: true,
      value: "Do this\nand that",
    });
    expect(validateAssignmentDescription("a".repeat(1001))).toMatchObject({ ok: false });
  });
});

describe("topic slug validation and catalog", () => {
  it("exposes an active topic catalog backed by the registry", () => {
    const catalog = getActiveTopicCatalog();
    expect(catalog.length).toBeGreaterThan(0);
    expect(new Set(catalog.map((topic) => topic.slug)).size).toBe(catalog.length);
    expect(ACTIVE_TOPIC_SLUGS.has("reactcosmos")).toBe(true);
    expect(ACTIVE_TOPIC_SLUGS.has("not-a-real-topic")).toBe(false);

    const react = catalog.find((topic) => topic.slug === "reactcosmos");
    expect(react).toMatchObject({
      slug: "reactcosmos",
      name: "React Visualizer (Hooks, Reconciliation)",
      canonicalPath: "/fullstack/reactcosmos",
      domain: "fullstack",
    });
    expect(getTopicMetadata("reactcosmos")).toMatchObject({
      slug: "reactcosmos",
      canonicalPath: "/fullstack/reactcosmos",
    });
    expect(getTopicMetadata("not-a-real-topic")).toBeNull();
  });

  it("rejects unsafe or unknown topic slugs", () => {
    expect(isValidTopicSlugShape("reactcosmos")).toBe(true);
    expect(isValidTopicSlugShape("operating-systems")).toBe(true);
    expect(isValidTopicSlugShape("../etc/passwd")).toBe(false);
    expect(isValidTopicSlugShape("ReactCosmos")).toBe(false);
    expect(isValidTopicSlugShape("react cosmos")).toBe(false);
    expect(isValidTopicSlugShape("<script>")).toBe(false);
    expect(isValidTopicSlugShape("")).toBe(false);
    expect(isValidTopicSlugShape("a".repeat(101))).toBe(false);

    expect(
      validateAssignmentTopicSlugs(
        ["reactcosmos", "jsviz", "reactcosmos"],
        new Set(["reactcosmos", "jsviz"])
      )
    ).toEqual({ ok: true, value: ["reactcosmos", "jsviz"] });
    expect(validateAssignmentTopicSlugs(["reactcosmos", "../secret"])).toMatchObject({
      ok: false,
    });
    expect(validateAssignmentTopicSlugs(["reactcosmos", "not-in-catalog"])).toMatchObject({
      ok: false,
    });
    expect(validateAssignmentTopicSlugs("reactcosmos")).toMatchObject({ ok: false });
    expect(validateAssignmentTopicSlugs([])).toMatchObject({ ok: false });
    expect(validateAssignmentTopicSlugs(["reactcosmos", 5])).toMatchObject({ ok: false });
  });

  it("enforces at most 20 unique topics", () => {
    const known = new Set<string>();
    for (let index = 1; index <= 21; index += 1) known.add(`topic-${index}`);
    const twenty = Array.from({ length: 20 }, (_, index) => `topic-${index + 1}`);
    expect(validateAssignmentTopicSlugs([...twenty, "topic-1"], known)).toEqual({
      ok: true,
      value: twenty,
    });
    expect(validateAssignmentTopicSlugs([...twenty, "topic-21"], known)).toMatchObject({
      ok: false,
    });
    expect(ASSIGNMENT_MAX_TOPICS).toBe(20);
  });
});

describe("invite codes", () => {
  it("generates URL-safe codes from a random source", () => {
    const randomSource = (size: number) =>
      Uint8Array.from({ length: size }, (_, index) => index);
    const code = generateInviteCode(randomSource);
    expect(code).toHaveLength(INVITE_CODE_LENGTH);
    expect(code).toBe("ABCDEFGH");
    expect([...code].every((character) => INVITE_CODE_ALPHABET.includes(character))).toBe(true);

    let calls = 0;
    const zeroSource = () => {
      calls += 1;
      return new Uint8Array(16);
    };
    expect(generateInviteCode(zeroSource)).toBe("A".repeat(INVITE_CODE_LENGTH));
    expect(calls).toBe(1);
    expect(INVITE_CODE_ALPHABET).toHaveLength(32);
  });

  it("throws when the random source returns no bytes", () => {
    expect(() => generateInviteCode(() => new Uint8Array(0))).toThrow();
  });

  it("generates varied codes", () => {
    let seed = 0x9e3779b9;
    const pseudo = (size: number) =>
      Uint8Array.from({ length: size }, () => {
        seed ^= seed << 13;
        seed >>>= 0;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        seed >>>= 0;
        return seed & 0xff;
      });
    const codes = new Set(Array.from({ length: 30 }, () => generateInviteCode(pseudo)));
    expect(codes.size).toBeGreaterThan(25);
  });

  it("normalizes and validates invite codes", () => {
    expect(normalizeInviteCode("  abcd2345 ")).toBe("ABCD2345");
    expect(isValidInviteCode("abcd2345")).toBe(true);
    expect(normalizeInviteCode("ABCD234")).toBeNull();
    expect(normalizeInviteCode("ABCD23456")).toBeNull();
    expect(normalizeInviteCode("ABCD234O")).toBeNull();
    expect(normalizeInviteCode("ABCD234I")).toBeNull();
    expect(normalizeInviteCode("ABCD-234")).toBeNull();
    expect(normalizeInviteCode(12345678)).toBeNull();
    expect(normalizeInviteCode(null)).toBeNull();
  });
});

describe("due date parsing and status", () => {
  it("accepts future ISO timestamps and normalizes to UTC", () => {
    expect(parseDueAt("2027-01-20T10:30:00.000Z", { now: NOW })).toEqual({
      ok: true,
      value: "2027-01-20T10:30:00.000Z",
    });
    expect(parseDueAt("2027-01-20T15:30:00+05:30", { now: NOW })).toEqual({
      ok: true,
      value: "2027-01-20T10:00:00.000Z",
    });
    expect(parseDueAt(null, { now: NOW })).toEqual({ ok: true, value: null });
    expect(parseDueAt(undefined, { now: NOW })).toEqual({ ok: true, value: null });
    expect(parseDueAt("   ", { now: NOW })).toEqual({ ok: true, value: null });
  });

  it("rejects invalid or past due dates unless allowPast is set", () => {
    expect(parseDueAt("2027-01-09T10:00:00.000Z", { now: NOW })).toMatchObject({ ok: false });
    expect(parseDueAt("2027-01-10T12:00:00.000Z", { now: NOW })).toMatchObject({ ok: false });
    expect(parseDueAt("tomorrow", { now: NOW })).toMatchObject({ ok: false });
    expect(parseDueAt("2027-01-20", { now: NOW })).toMatchObject({ ok: false });
    expect(parseDueAt("2027-02-30T10:00:00Z", { now: NOW })).toMatchObject({ ok: false });
    expect(parseDueAt("2027-01-20T25:00:00Z", { now: NOW })).toMatchObject({ ok: false });
    expect(parseDueAt("2027-01-20T10:00:00+25:00", { now: NOW })).toMatchObject({ ok: false });
    expect(parseDueAt(1700000000000, { now: NOW })).toMatchObject({ ok: false });

    expect(isValidIsoTimestamp("2027-01-20T10:30:00.000Z")).toBe(true);
    expect(isValidIsoTimestamp("2024-02-29T10:00:00Z")).toBe(true);
    expect(isValidIsoTimestamp("2025-02-29T10:00:00Z")).toBe(false);

    expect(
      parseDueAt("2027-01-01T00:00:00.000Z", { now: NOW, allowPast: true })
    ).toEqual({ ok: true, value: "2027-01-01T00:00:00.000Z" });
  });

  it("classifies due statuses relative to now", () => {
    expect(getDueStatus(null, NOW)).toBe("none");
    expect(getDueStatus("not-a-date", NOW)).toBe("none");
    expect(getDueStatus("2027-01-10T11:59:59.000Z", NOW)).toBe("overdue");
    expect(getDueStatus("2027-01-10T12:00:00.000Z", NOW)).toBe("overdue");
    expect(getDueStatus("2027-01-10T12:00:01.000Z", NOW)).toBe("due-soon");
    expect(
      getDueStatus(new Date(NOW.getTime() + DUE_SOON_WINDOW_MS).toISOString(), NOW)
    ).toBe("due-soon");
    expect(
      getDueStatus(new Date(NOW.getTime() + DUE_SOON_WINDOW_MS + 1000).toISOString(), NOW)
    ).toBe("upcoming");
  });
});

describe("workspace permissions", () => {
  it("grants management to owners and admins and delete to owners only", () => {
    expect(getWorkspacePermissions("owner")).toEqual({
      canEditWorkspace: true,
      canManageAssignments: true,
      canRegenerateInvite: true,
      canExport: true,
      canDeleteWorkspace: true,
      canLeaveWorkspace: false,
    });
    expect(getWorkspacePermissions("admin")).toEqual({
      canEditWorkspace: true,
      canManageAssignments: true,
      canRegenerateInvite: true,
      canExport: true,
      canDeleteWorkspace: false,
      canLeaveWorkspace: true,
    });
    expect(getWorkspacePermissions("member")).toEqual({
      canEditWorkspace: false,
      canManageAssignments: false,
      canRegenerateInvite: false,
      canExport: false,
      canDeleteWorkspace: false,
      canLeaveWorkspace: true,
    });
    expect(getWorkspacePermissions(null)).toEqual({
      canEditWorkspace: false,
      canManageAssignments: false,
      canRegenerateInvite: false,
      canExport: false,
      canDeleteWorkspace: false,
      canLeaveWorkspace: false,
    });
  });

  it("exposes role guards and individual helpers", () => {
    expect(isWorkspaceRole("owner")).toBe(true);
    expect(isWorkspaceRole("admin")).toBe(true);
    expect(isWorkspaceRole("member")).toBe(true);
    expect(isWorkspaceRole("superadmin")).toBe(false);

    expect(canEditWorkspace("owner")).toBe(true);
    expect(canEditWorkspace("admin")).toBe(true);
    expect(canEditWorkspace("member")).toBe(false);
    expect(canManageAssignments("admin")).toBe(true);
    expect(canManageAssignments("member")).toBe(false);
    expect(canRegenerateInvite("owner")).toBe(true);
    expect(canRegenerateInvite("member")).toBe(false);
    expect(canExportWorkspace("admin")).toBe(true);
    expect(canExportWorkspace("member")).toBe(false);
    expect(canDeleteWorkspace("owner")).toBe(true);
    expect(canDeleteWorkspace("admin")).toBe(false);
    expect(canLeaveWorkspace("member")).toBe(true);
    expect(canLeaveWorkspace("admin")).toBe(true);
    expect(canLeaveWorkspace("owner")).toBe(false);
  });
});

describe("member aliases and opaque ids", () => {
  it("derives deterministic privacy-preserving aliases", () => {
    const expected = `Learner-${createHash("sha256").update("42").digest("hex").slice(0, 4)}`;
    expect(memberAlias("42")).toBe(expected);
    expect(memberAlias(42)).toBe(expected);
    expect(memberAlias("42")).toMatch(/^Learner-[0-9a-f]{4}$/);
    expect(memberAlias("43")).not.toBe(memberAlias("42"));
  });

  it("derives opaque per-workspace member ids", () => {
    const first = workspaceMemberId("ws-1", "42");
    expect(first).toMatch(/^[0-9a-f]{16}$/);
    expect(workspaceMemberId("ws-1", 42)).toBe(first);
    expect(workspaceMemberId("ws-2", "42")).not.toBe(first);
    expect(first).not.toContain("42");
  });

  it("sanitizes completed slugs and checks UUIDs", () => {
    expect(normalizeCompletedSlugs(["a", "a", "", " b ", 5, null])).toEqual(["a", "b"]);
    expect(normalizeCompletedSlugs(null)).toEqual([]);
    expect(isUuidString("00000000-0000-4000-8000-000000000000")).toBe(true);
    expect(isUuidString("not-a-uuid")).toBe(false);
    expect(isUuidString(123)).toBe(false);
  });
});

describe("workspace analytics", () => {
  function sampleInput(): WorkspaceAnalyticsInput {
    return {
      now: NOW,
      members: [
        makeMember("m1", "Learner-aaaa", {
          role: "owner",
          joinedAt: "2027-01-01T00:00:00.000Z",
          completedSlugs: ["reactcosmos", "jsviz", "extra-topic", "reactcosmos"],
          isSelf: true,
        }),
        makeMember("m2", "Learner-bbbb", {
          joinedAt: "2027-01-02T00:00:00.000Z",
          completedSlugs: ["reactcosmos"],
        }),
        makeMember("m3", "Learner-cccc", {
          joinedAt: "2027-01-03T00:00:00.000Z",
          completedSlugs: [],
        }),
      ],
      assignments: [
        makeAssignment("a1", "React basics", {
          topicSlugs: ["reactcosmos", "jsviz"],
          dueAt: "2027-01-12T12:00:00.000Z",
        }),
        makeAssignment("a2", "JS deep dive", {
          topicSlugs: ["jsviz"],
          dueAt: "2027-01-09T12:00:00.000Z",
        }),
        makeAssignment("a3", "Open practice", {
          topicSlugs: ["css-cosmos"],
          dueAt: null,
        }),
      ],
    };
  }

  it("computes member, assignment, and overall completion", () => {
    const analytics = computeWorkspaceAnalytics(sampleInput());

    expect(analytics.memberCount).toBe(3);
    expect(analytics.assignmentCount).toBe(3);
    expect(analytics.totalCompletions).toBe(2);
    expect(analytics.totalPossibleCompletions).toBe(9);
    expect(analytics.overallCompletionPercent).toBe(22);

    expect(analytics.members.map((member) => member.memberId)).toEqual(["m1", "m2", "m3"]);
    const [m1, m2, m3] = analytics.members;
    expect(m1).toMatchObject({
      alias: "Learner-aaaa",
      role: "owner",
      isSelf: true,
      completedTopicsCount: 3,
      assignmentsCompletedCount: 2,
      assignmentsTotalCount: 3,
      completionPercent: 67,
    });
    expect(m1?.assignmentResults).toEqual([
      { assignmentId: "a1", completed: true, completedTopics: 2, topicCount: 2, percent: 100 },
      { assignmentId: "a2", completed: true, completedTopics: 1, topicCount: 1, percent: 100 },
      { assignmentId: "a3", completed: false, completedTopics: 0, topicCount: 1, percent: 0 },
    ]);
    expect(m2).toMatchObject({
      completedTopicsCount: 1,
      assignmentsCompletedCount: 0,
      completionPercent: 0,
    });
    expect(m2?.assignmentResults[0]).toEqual({
      assignmentId: "a1",
      completed: false,
      completedTopics: 1,
      topicCount: 2,
      percent: 50,
    });
    expect(m3).toMatchObject({
      isSelf: false,
      completedTopicsCount: 0,
      assignmentsCompletedCount: 0,
      completionPercent: 0,
    });

    expect(analytics.assignments.map((assignment) => assignment.id)).toEqual(["a1", "a2", "a3"]);
    expect(analytics.assignments[0]).toMatchObject({
      id: "a1",
      memberCount: 3,
      completedCount: 1,
      percent: 33,
      dueStatus: "due-soon",
      dueAt: "2027-01-12T12:00:00.000Z",
    });
    expect(analytics.assignments[1]).toMatchObject({
      id: "a2",
      completedCount: 1,
      percent: 33,
      dueStatus: "overdue",
    });
    expect(analytics.assignments[2]).toMatchObject({
      id: "a3",
      completedCount: 0,
      percent: 0,
      dueStatus: "none",
      dueAt: null,
    });

    expect(analytics.dueSummary).toEqual({
      upcomingCount: 1,
      dueSoonCount: 1,
      overdueCount: 1,
      nextDueAt: "2027-01-12T12:00:00.000Z",
    });
  });

  it("sorts the private leaderboard by completed assignments, join date, then alias", () => {
    const analytics = computeWorkspaceAnalytics(sampleInput());
    expect(analytics.leaderboard).toEqual([
      {
        rank: 1,
        memberId: "m1",
        alias: "Learner-aaaa",
        role: "owner",
        joinedAt: "2027-01-01T00:00:00.000Z",
        isSelf: true,
        completedTopicsCount: 3,
        assignmentsCompletedCount: 2,
        completionPercent: 67,
      },
      {
        rank: 2,
        memberId: "m2",
        alias: "Learner-bbbb",
        role: "member",
        joinedAt: "2027-01-02T00:00:00.000Z",
        isSelf: false,
        completedTopicsCount: 1,
        assignmentsCompletedCount: 0,
        completionPercent: 0,
      },
      {
        rank: 3,
        memberId: "m3",
        alias: "Learner-cccc",
        role: "member",
        joinedAt: "2027-01-03T00:00:00.000Z",
        isSelf: false,
        completedTopicsCount: 0,
        assignmentsCompletedCount: 0,
        completionPercent: 0,
      },
    ]);

    const tied = computeWorkspaceAnalytics({
      now: NOW,
      members: [
        makeMember("z", "Learner-zzzz", { joinedAt: "2027-01-02T00:00:00.000Z" }),
        makeMember("b", "Learner-aaaa", { joinedAt: "2027-01-02T00:00:00.000Z" }),
        makeMember("early", "Learner-zzzz", { joinedAt: "2027-01-01T00:00:00.000Z" }),
      ],
      assignments: [],
    });
    expect(tied.leaderboard.map((entry) => entry.memberId)).toEqual(["early", "b", "z"]);
    expect(tied.leaderboard.map((entry) => entry.rank)).toEqual([1, 2, 3]);
  });

  it("handles no assignments and empty completed sets", () => {
    const analytics = computeWorkspaceAnalytics({
      now: NOW,
      members: [
        makeMember("m1", "Learner-bbbb", {
          role: "owner",
          joinedAt: "2027-01-01T00:00:00.000Z",
        }),
        makeMember("m2", "Learner-aaaa", {
          joinedAt: "2027-01-02T00:00:00.000Z",
        }),
      ],
      assignments: [],
    });

    expect(analytics.memberCount).toBe(2);
    expect(analytics.assignmentCount).toBe(0);
    expect(analytics.overallCompletionPercent).toBe(0);
    expect(analytics.totalCompletions).toBe(0);
    expect(analytics.totalPossibleCompletions).toBe(0);
    expect(analytics.dueSummary).toEqual({
      upcomingCount: 0,
      dueSoonCount: 0,
      overdueCount: 0,
      nextDueAt: null,
    });
    expect(analytics.assignments).toEqual([]);
    for (const member of analytics.members) {
      expect(member.assignmentResults).toEqual([]);
      expect(member.assignmentsTotalCount).toBe(0);
      expect(member.assignmentsCompletedCount).toBe(0);
      expect(member.completionPercent).toBe(0);
    }
    expect(analytics.leaderboard.map((entry) => entry.memberId)).toEqual(["m1", "m2"]);
  });

  it("handles unknown slugs, duplicate topics, empty-topic assignments, and zero members", () => {
    const analytics = computeWorkspaceAnalytics({
      now: NOW,
      members: [
        makeMember("m1", "Learner-0001", {
          completedSlugs: ["unknown-topic", "unknown-topic", ""],
        }),
        makeMember("m2", "Learner-0002", { completedSlugs: ["reactcosmos"] }),
      ],
      assignments: [
        makeAssignment("dup", "Duplicated topic list", {
          topicSlugs: ["reactcosmos", "reactcosmos"],
        }),
        makeAssignment("unknown", "Unknown topic", {
          topicSlugs: ["unknown-topic"],
        }),
        makeAssignment("empty", "No topics", { topicSlugs: [] }),
      ],
    });

    expect(analytics.members[0]).toMatchObject({
      completedTopicsCount: 1,
      assignmentsCompletedCount: 1,
    });
    expect(analytics.members[0]?.assignmentResults).toEqual([
      { assignmentId: "dup", completed: false, completedTopics: 0, topicCount: 1, percent: 0 },
      { assignmentId: "unknown", completed: true, completedTopics: 1, topicCount: 1, percent: 100 },
      { assignmentId: "empty", completed: false, completedTopics: 0, topicCount: 0, percent: 0 },
    ]);
    expect(analytics.members[1]?.assignmentResults[0]).toMatchObject({
      completed: true,
      completedTopics: 1,
      topicCount: 1,
      percent: 100,
    });
    expect(analytics.assignments[0]).toMatchObject({ completedCount: 1, percent: 50 });
    expect(analytics.assignments[1]).toMatchObject({ completedCount: 1, percent: 50 });
    expect(analytics.assignments[2]).toMatchObject({ completedCount: 0, percent: 0 });
    expect(analytics.overallCompletionPercent).toBe(33);

    const empty = computeWorkspaceAnalytics({
      now: NOW,
      members: [],
      assignments: [makeAssignment("a1", "Solo", { topicSlugs: ["reactcosmos"] })],
    });
    expect(empty.memberCount).toBe(0);
    expect(empty.overallCompletionPercent).toBe(0);
    expect(empty.members).toEqual([]);
    expect(empty.leaderboard).toEqual([]);
    expect(empty.assignments[0]).toMatchObject({
      memberCount: 0,
      completedCount: 0,
      percent: 0,
    });
  });
});

describe("workspace CSV export", () => {
  function csvInput(): WorkspaceAnalyticsInput {
    return {
      now: NOW,
      members: [
        makeMember("m1", "Learner-aaaa", {
          role: "owner",
          joinedAt: "2027-01-01T00:00:00.000Z",
          completedSlugs: ["reactcosmos", "jsviz", "extra"],
        }),
        makeMember("m2", "Learner-bbbb", {
          joinedAt: "2027-01-02T00:00:00.000Z",
          completedSlugs: ["reactcosmos"],
        }),
      ],
      assignments: [
        makeAssignment("a1", "React basics", {
          topicSlugs: ["reactcosmos"],
          dueAt: "2027-01-12T12:00:00.000Z",
        }),
        makeAssignment("a2", '=HYPERLINK("http://evil","click")', {
          topicSlugs: ["jsviz"],
          dueAt: null,
        }),
        makeAssignment("a3", 'Comma, "quotes"\nnewline', {
          topicSlugs: ["css-cosmos"],
          dueAt: "2027-01-20T00:00:00.000Z",
        }),
        makeAssignment("a4", "-2+3 @SUM(A1)", {
          topicSlugs: ["css-cosmos"],
          dueAt: null,
        }),
      ],
    };
  }

  it("escapes CSV cells and prefixes formula-injection payloads", () => {
    expect(escapeCsvCell("plain")).toBe("plain");
    expect(escapeCsvCell("a,b")).toBe('"a,b"');
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvCell("line1\nline2")).toBe('"line1\nline2"');
    expect(escapeCsvCell("=1+1")).toBe("'=1+1");
    expect(escapeCsvCell("+cmd")).toBe("'+cmd");
    expect(escapeCsvCell("-1+1")).toBe("'-1+1");
    expect(escapeCsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(escapeCsvCell("\t=1")).toBe("'\t=1");
    expect(escapeCsvCell("=SUM(A1,A2)")).toBe('"\'=SUM(A1,A2)"');
  });

  it("builds a CRLF CSV with alias-only rows and safe per-assignment columns", () => {
    const csv = buildWorkspaceCsv(csvInput());
    expect(csv.endsWith("\r\n")).toBe(true);
    expect(csv).not.toContain("\n\n");
    expect(csv).not.toMatch(/[^\r]\n/);

    const lines = csv.split("\r\n");
    expect(lines[lines.length - 1]).toBe("");
    const rows = lines.slice(0, -1);
    expect(rows).toHaveLength(3);

    const expectedHeader = [
      "Member",
      "Role",
      "Completed topics",
      "Assignments completed",
      "Overall %",
      "React basics (due 2027-01-12)",
      '=HYPERLINK("http://evil","click") (due no due date)',
      'Comma, "quotes" newline (due 2027-01-20)',
      "-2+3 @SUM(A1) (due no due date)",
    ]
      .map(escapeCsvCell)
      .join(",");
    expect(rows[0]).toBe(expectedHeader);
    expect(rows[0]).toContain(`"'=HYPERLINK(""http://evil"",""click"") (due no due date)"`);
    expect(rows[0]).toContain(`'-2+3 @SUM(A1) (due no due date)`);
    expect(rows[0]).not.toContain("email");

    expect(rows[1]).toBe(
      "Learner-aaaa,owner,3,2 / 4,50%,Completed,Completed,Pending,Pending"
    );
    expect(rows[2]).toBe(
      "Learner-bbbb,member,1,1 / 4,25%,Completed,Pending,Pending,Pending"
    );
    expect(csv).not.toContain("Learner-bbbb@");
  });

  it("exports header-only tables for empty assignments or zero members", () => {
    const noAssignments = buildWorkspaceCsv({
      now: NOW,
      members: [
        makeMember("m1", "Learner-aaaa", { completedSlugs: ["reactcosmos"] }),
      ],
      assignments: [],
    });
    const noAssignmentRows = noAssignments.split("\r\n").slice(0, -1);
    expect(noAssignmentRows).toHaveLength(2);
    expect(noAssignmentRows[0]).toBe(
      "Member,Role,Completed topics,Assignments completed,Overall %"
    );
    expect(noAssignmentRows[1]).toBe("Learner-aaaa,member,1,0 / 0,0%");

    const noMembers = buildWorkspaceCsv({
      now: NOW,
      members: [],
      assignments: [makeAssignment("a1", "Solo")],
    });
    const noMemberRows = noMembers.split("\r\n").slice(0, -1);
    expect(noMemberRows).toHaveLength(1);
    expect(noMemberRows[0]).toBe(
      "Member,Role,Completed topics,Assignments completed,Overall %,Solo (due no due date)"
    );
  });

  it("builds safe attachment filenames and export metadata", () => {
    expect(buildWorkspaceCsvFilename("CS 101 — Fall 2026")).toBe(
      "workspace-cs-101-fall-2026.csv"
    );
    expect(buildWorkspaceCsvFilename("../../etc/passwd")).toBe(
      "workspace-etc-passwd.csv"
    );
    expect(buildWorkspaceCsvFilename("Café & Algorithms")).toBe(
      "workspace-cafe-algorithms.csv"
    );
    expect(buildWorkspaceCsvFilename("!!!")).toBe("workspace.csv");
    expect(buildWorkspaceCsvFilename("a".repeat(200))).toBe(
      `workspace-${"a".repeat(48)}.csv`
    );

    const exported = buildWorkspaceCsvExport("CS 101", csvInput());
    expect(exported.filename).toBe("workspace-cs-101.csv");
    expect(exported.rowCount).toBe(2);
    expect(exported.csv).toBe(buildWorkspaceCsv(csvInput()));
  });
});
