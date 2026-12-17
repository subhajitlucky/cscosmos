import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_TIMER_DURATION_SECONDS,
  DISPLAY_NAME_MAX_LENGTH,
  MESSAGE_BODY_MAX_LENGTH,
  PRESENCE_ACTIVE_MS,
  RECENT_ROOMS_CAP,
  RECENT_ROOMS_STORAGE_KEY,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  ROOM_MAX_MESSAGES,
  ROOM_NAME_MAX_LENGTH,
  ROOM_TTL_HOURS,
  applyTimerAction,
  computeRoomExpiryIso,
  computeTimer,
  countActiveMembers,
  deriveTopicTitleFromPath,
  filterActiveMembers,
  formatTimerClock,
  generateRoomCode,
  getRegistryTopicByPath,
  getStepLabel,
  getStudyRoomTopicCatalog,
  getRoomRemainingMs,
  hashHostToken,
  isMemberActive,
  isRoomExpired,
  isUuidString,
  isValidRoomCode,
  looksLikeEmail,
  memberIdentityStorageKey,
  mergeMessages,
  nextMessageCursor,
  normalizeMemberId,
  normalizeRoomCode,
  parseMemberIdentity,
  parseMessageSince,
  parseRecentRooms,
  removeRecentRoom,
  resolveRoomTopic,
  resolveStepTarget,
  serializeMemberIdentity,
  serializeRecentRooms,
  sha256Hex,
  stripControlCharacters,
  timingSafeEqualHex,
  upsertRecentRoom,
  validateDisplayName,
  validateMessageBody,
  validateRoomName,
  validateStepCount,
  validateStepIndex,
  validateTimerDurationSeconds,
  validateTopicPath,
  verifyHostToken,
  type ChatMessage,
  type RecentRoom,
  type TimerState,
} from "./study-rooms";

const NOW = new Date("2027-03-01T12:00:00.000Z");

function bytesSource(length = 32, start = 0): (size: number) => Uint8Array {
  return (size) => {
    const out = new Uint8Array(Math.max(size, length));
    for (let index = 0; index < out.length; index += 1) {
      out[index] = (start + index) % 256;
    }
    return out;
  };
}

function message(id: number, overrides: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id,
    memberId: "member-1",
    displayName: "Ada",
    body: `Message ${id}`,
    createdAt: new Date(Date.parse(NOW.toISOString()) + id * 1000).toISOString(),
    ...overrides,
  };
}

function recentEntry(overrides: Partial<RecentRoom> = {}): RecentRoom {
  return {
    code: "ABCDEFGH",
    name: "Algorithms Crew",
    topicTitle: "Array Visualizer (Memory, Indexing)",
    topicPath: "/dsa/arrayviz",
    isHost: false,
    lastVisitedAt: NOW.toISOString(),
    ...overrides,
  };
}

describe("room codes", () => {
  it("generates deterministic unambiguous codes from a random byte source", () => {
    expect(generateRoomCode(bytesSource(16, 0))).toBe("ABCDEFGH");
    expect(generateRoomCode(bytesSource(16, 0), 10)).toBe("ABCDEFGHJK");
    expect(ROOM_CODE_LENGTH).toBe(8);
    expect(ROOM_CODE_ALPHABET).not.toMatch(/[IO01]/);
  });

  it("never emits ambiguous characters across every byte value", () => {
    for (let start = 0; start < 256; start += 1) {
      const code = generateRoomCode(bytesSource(32, start), 10);
      expect(code).toHaveLength(10);
      for (const char of code) {
        expect(ROOM_CODE_ALPHABET).toContain(char);
        expect("IO01").not.toContain(char);
      }
    }
  });

  it("rejects invalid code lengths and empty random sources", () => {
    expect(() => generateRoomCode(bytesSource(16, 0), 7)).toThrow();
    expect(() => generateRoomCode(bytesSource(16, 0), 11)).toThrow();
    expect(() => generateRoomCode(() => new Uint8Array(0))).toThrow();
  });

  it("normalizes and validates user-entered room codes", () => {
    expect(normalizeRoomCode("  abcd2345 ")).toBe("ABCD2345");
    expect(normalizeRoomCode("ABCD234567")).toBe("ABCD234567");
    expect(isValidRoomCode("abcdefgh")).toBe(true);
    expect(normalizeRoomCode("ABCD234")).toBeNull();
    expect(normalizeRoomCode("ABCD2345678")).toBeNull();
    expect(normalizeRoomCode("ABCDIO01")).toBeNull();
    expect(normalizeRoomCode("ABCD 2345")).toBeNull();
    expect(normalizeRoomCode("abcd-2345")).toBeNull();
    expect(normalizeRoomCode(12345678)).toBeNull();
    expect(normalizeRoomCode(null)).toBeNull();
  });
});

describe("room, display names, and messages", () => {
  it("validates room names from 1 to 60 characters", () => {
    expect(validateRoomName("  Focus Sprint  ")).toEqual({ ok: true, value: "Focus Sprint" });
    expect(validateRoomName("A")).toEqual({ ok: true, value: "A" });
    expect(validateRoomName("a".repeat(ROOM_NAME_MAX_LENGTH))).toEqual({
      ok: true,
      value: "a".repeat(ROOM_NAME_MAX_LENGTH),
    });
    expect(validateRoomName("a".repeat(ROOM_NAME_MAX_LENGTH + 1))).toMatchObject({ ok: false });
    expect(validateRoomName("   ")).toMatchObject({ ok: false });
    expect(validateRoomName("Line\nBreak")).toMatchObject({ ok: false });
    expect(validateRoomName("bad\u0000name")).toMatchObject({ ok: false });
    expect(validateRoomName("zero\u200bwidth")).toMatchObject({ ok: false });
    expect(validateRoomName(42)).toMatchObject({ ok: false });
  });

  it("sanitizes display names and rejects emails", () => {
    expect(validateDisplayName("  Ada   Lovelace  ")).toEqual({ ok: true, value: "Ada Lovelace" });
    expect(validateDisplayName("Ada\nLovelace")).toEqual({ ok: true, value: "Ada Lovelace" });
    expect(validateDisplayName("Ada\u0007Lovelace")).toEqual({ ok: true, value: "Ada Lovelace" });
    expect(validateDisplayName("Ada\u200bLovelace")).toEqual({ ok: true, value: "AdaLovelace" });
    expect(validateDisplayName("@ada")).toEqual({ ok: true, value: "@ada" });
    expect(validateDisplayName("a".repeat(DISPLAY_NAME_MAX_LENGTH))).toMatchObject({ ok: true });
    expect(validateDisplayName("a".repeat(DISPLAY_NAME_MAX_LENGTH + 1))).toMatchObject({ ok: false });
    expect(validateDisplayName(" \u0000 ")).toMatchObject({ ok: false });
    expect(validateDisplayName("ada@example.com")).toMatchObject({ ok: false });
    expect(validateDisplayName("mail me at ada@example.com")).toMatchObject({ ok: false });
    expect(validateDisplayName(null)).toMatchObject({ ok: false });
  });

  it("normalizes message bodies with newlines and strips controls", () => {
    expect(validateMessageBody("  Hello\r\nworld  ")).toEqual({ ok: true, value: "Hello\nworld" });
    expect(validateMessageBody("line 1\nline 2\tend")).toEqual({
      ok: true,
      value: "line 1\nline 2\tend",
    });
    expect(validateMessageBody("bad\u0007bell")).toEqual({ ok: true, value: "badbell" });
    expect(validateMessageBody("a".repeat(MESSAGE_BODY_MAX_LENGTH))).toMatchObject({ ok: true });
    expect(validateMessageBody("a".repeat(MESSAGE_BODY_MAX_LENGTH + 1))).toMatchObject({ ok: false });
    expect(validateMessageBody("   \n\t ")).toMatchObject({ ok: false });
    expect(validateMessageBody("\u0000\u0007")).toMatchObject({ ok: false });
    expect(validateMessageBody(42)).toMatchObject({ ok: false });
  });

  it("detects email-like strings and strips control characters", () => {
    expect(looksLikeEmail("ada@example.com")).toBe(true);
    expect(looksLikeEmail("@ada")).toBe(false);
    expect(looksLikeEmail("Ada Lovelace")).toBe(false);
    expect(stripControlCharacters("a\u0000b\u202ec\u200bd\u000ae")).toBe("abcd\ne");
  });
});

describe("topic validation and registry resolution", () => {
  it("accepts safe local topic paths and rejects unsafe shapes", () => {
    expect(validateTopicPath("/fullstack/reactcosmos")).toEqual({
      ok: true,
      value: "/fullstack/reactcosmos",
    });
    expect(validateTopicPath("/custom/my-notes_2")).toEqual({
      ok: true,
      value: "/custom/my-notes_2",
    });
    expect(validateTopicPath("fullstack/reactcosmos")).toMatchObject({ ok: false });
    expect(validateTopicPath("https://example.com/topic")).toMatchObject({ ok: false });
    expect(validateTopicPath("//example.com/topic")).toMatchObject({ ok: false });
    expect(validateTopicPath("/a//b")).toMatchObject({ ok: false });
    expect(validateTopicPath("/a\\b")).toMatchObject({ ok: false });
    expect(validateTopicPath("/a b")).toMatchObject({ ok: false });
    expect(validateTopicPath("/a/\u0007b")).toMatchObject({ ok: false });
    expect(validateTopicPath("/a/../b")).toMatchObject({ ok: false });
    expect(validateTopicPath("/trailing/")).toMatchObject({ ok: false });
    expect(validateTopicPath("/")).toMatchObject({ ok: false });
    expect(validateTopicPath(`/${"a".repeat(200)}`)).toMatchObject({ ok: false });
    expect(validateTopicPath(123)).toMatchObject({ ok: false });
  });

  it("resolves registry topics to canonical titles, paths, and domains", () => {
    const result = resolveRoomTopic({
      topicPath: "/fullstack/reactcosmos",
      topicTitle: "My custom title",
      topicDomain: "something-else",
    });
    expect(result).toEqual({
      ok: true,
      value: {
        topicPath: "/fullstack/reactcosmos",
        topicTitle: "React Visualizer (Hooks, Reconciliation)",
        topicDomain: "fullstack",
        topicSlug: "reactcosmos",
        isKnownTopic: true,
        status: "active",
      },
    });
    expect(getRegistryTopicByPath("/fullstack/reactcosmos")).toMatchObject({
      slug: "reactcosmos",
      name: "React Visualizer (Hooks, Reconciliation)",
    });
    expect(getRegistryTopicByPath("/not/a/real/topic")).toBeNull();
  });

  it("supports custom topic paths with derived or provided titles", () => {
    const derived = resolveRoomTopic({ topicPath: "/custom/my-notes" });
    expect(derived).toEqual({
      ok: true,
      value: {
        topicPath: "/custom/my-notes",
        topicTitle: "My Notes",
        topicDomain: null,
        topicSlug: null,
        isKnownTopic: false,
        status: null,
      },
    });

    const provided = resolveRoomTopic({
      topicPath: "/custom/graph-theory",
      topicTitle: "  Graph Theory  ",
      topicDomain: "  Math  ",
    });
    expect(provided).toMatchObject({
      ok: true,
      value: {
        topicTitle: "Graph Theory",
        topicDomain: "math",
        isKnownTopic: false,
      },
    });

    const blankTitle = resolveRoomTopic({
      topicPath: "/custom/dp-drills",
      topicTitle: "   ",
    });
    expect(blankTitle).toMatchObject({ ok: true, value: { topicTitle: "Dp Drills" } });

    expect(resolveRoomTopic({ topicPath: "/custom/x", topicTitle: "Bad\nTitle" })).toMatchObject({
      ok: false,
    });
    expect(resolveRoomTopic({ topicPath: "/custom/x", topicDomain: "bad domain!" })).toMatchObject({
      ok: false,
    });
    expect(resolveRoomTopic({ topicPath: "/custom/x", topicTitle: "a".repeat(121) })).toMatchObject({
      ok: false,
    });
  });

  it("derives readable titles from path segments", () => {
    expect(deriveTopicTitleFromPath("/custom/my-notes")).toBe("My Notes");
    expect(deriveTopicTitleFromPath("/custom/foo_bar.baz")).toBe("Foo Bar Baz");
    expect(deriveTopicTitleFromPath("/custom/AlreadyCased")).toBe("AlreadyCased");
    expect(deriveTopicTitleFromPath("/")).toBe("Study Topic");
  });

  it("exposes a trimmed active topic catalog for the lobby picker", () => {
    const catalog = getStudyRoomTopicCatalog();
    expect(catalog.length).toBeGreaterThan(0);
    expect(new Set(catalog.map((entry) => entry.slug)).size).toBe(catalog.length);
    const react = catalog.find((entry) => entry.slug === "reactcosmos");
    expect(react).toEqual({
      slug: "reactcosmos",
      name: "React Visualizer (Hooks, Reconciliation)",
      canonicalPath: "/fullstack/reactcosmos",
      domain: "fullstack",
      domainName: "Full Stack Development",
    });
    for (const entry of catalog) {
      expect(entry.canonicalPath.startsWith("/")).toBe(true);
      expect(validateTopicPath(entry.canonicalPath).ok).toBe(true);
    }
  });
});

describe("steps", () => {
  it("validates step counts and indexes", () => {
    expect(validateStepCount(1)).toEqual({ ok: true, value: 1 });
    expect(validateStepCount(20)).toEqual({ ok: true, value: 20 });
    expect(validateStepCount(0)).toMatchObject({ ok: false });
    expect(validateStepCount(21)).toMatchObject({ ok: false });
    expect(validateStepCount(2.5)).toMatchObject({ ok: false });
    expect(validateStepCount("5")).toMatchObject({ ok: false });

    expect(validateStepIndex(0, 5)).toEqual({ ok: true, value: 0 });
    expect(validateStepIndex(4, 5)).toEqual({ ok: true, value: 4 });
    expect(validateStepIndex(5, 5)).toMatchObject({ ok: false });
    expect(validateStepIndex(-1, 5)).toMatchObject({ ok: false });
    expect(validateStepIndex(1.5, 5)).toMatchObject({ ok: false });
  });

  it("resolves absolute and relative step actions with clamping", () => {
    expect(resolveStepTarget(2, 5, { stepIndex: 4 })).toEqual({ ok: true, value: 4 });
    expect(resolveStepTarget(2, 5, { stepIndex: 5 })).toMatchObject({ ok: false });
    expect(resolveStepTarget(2, 5, { delta: 1 })).toEqual({ ok: true, value: 3 });
    expect(resolveStepTarget(0, 5, { delta: -1 })).toEqual({ ok: true, value: 0 });
    expect(resolveStepTarget(4, 5, { delta: 1 })).toEqual({ ok: true, value: 4 });
    expect(resolveStepTarget(2, 5, { delta: 1.5 })).toMatchObject({ ok: false });
    expect(resolveStepTarget(2, 5, { delta: 50 })).toMatchObject({ ok: false });
    expect(resolveStepTarget(2, 5, {})).toMatchObject({ ok: false });
    expect(resolveStepTarget(99, 5, { delta: -1 })).toEqual({ ok: true, value: 3 });
  });

  it("labels steps for common session lengths", () => {
    expect(getStepLabel(0, 4)).toBe("Overview");
    expect(getStepLabel(3, 4)).toBe("Recap");
    expect(getStepLabel(2, 5)).toBe("Practice");
    expect(getStepLabel(1, 3)).toBe("Explore");
    expect(getStepLabel(4, 8)).toBe("Step 5");
    expect(getStepLabel(99, 10)).toBe("Step 10");
  });
});

describe("timer computation and actions", () => {
  const baseState: TimerState = {
    running: false,
    startedAt: null,
    remainingSeconds: DEFAULT_TIMER_DURATION_SECONDS,
    durationSeconds: DEFAULT_TIMER_DURATION_SECONDS,
  };

  it("validates timer durations from 5 to 180 minutes", () => {
    expect(validateTimerDurationSeconds(300)).toEqual({ ok: true, value: 300 });
    expect(validateTimerDurationSeconds(10800)).toEqual({ ok: true, value: 10800 });
    expect(validateTimerDurationSeconds(299)).toMatchObject({ ok: false });
    expect(validateTimerDurationSeconds(10801)).toMatchObject({ ok: false });
    expect(validateTimerDurationSeconds(900.5)).toMatchObject({ ok: false });
    expect(validateTimerDurationSeconds("900")).toMatchObject({ ok: false });
  });

  it("computes ready, paused, running, and done timer states", () => {
    expect(computeTimer(baseState, NOW)).toMatchObject({
      remainingSeconds: 1500,
      elapsedSeconds: 0,
      expired: false,
      status: "ready",
    });

    expect(
      computeTimer({ running: false, startedAt: null, remainingSeconds: 900, durationSeconds: 1500 }, NOW)
    ).toMatchObject({ remainingSeconds: 900, elapsedSeconds: 600, expired: false, status: "paused" });

    const running = computeTimer(
      {
        running: true,
        startedAt: new Date(NOW.getTime() - 125_400).toISOString(),
        remainingSeconds: 1500,
        durationSeconds: 1500,
      },
      NOW
    );
    expect(running).toMatchObject({
      remainingSeconds: 1375,
      elapsedSeconds: 125,
      expired: false,
      status: "running",
    });
  });

  it("clamps expired and future-skewed timers safely", () => {
    const expired = computeTimer(
      {
        running: true,
        startedAt: new Date(NOW.getTime() - 2_000_000).toISOString(),
        remainingSeconds: 1500,
        durationSeconds: 1500,
      },
      NOW
    );
    expect(expired).toMatchObject({
      remainingSeconds: 0,
      elapsedSeconds: 1500,
      expired: true,
      status: "done",
    });

    const future = computeTimer(
      {
        running: true,
        startedAt: new Date(NOW.getTime() + 60_000).toISOString(),
        remainingSeconds: 1500,
        durationSeconds: 1500,
      },
      NOW
    );
    expect(future).toMatchObject({ remainingSeconds: 1500, status: "running" });

    const pausedZero = computeTimer(
      { running: false, startedAt: null, remainingSeconds: 0, durationSeconds: 1500 },
      NOW
    );
    expect(pausedZero).toMatchObject({ status: "done", expired: true, remainingSeconds: 0 });
  });

  it("formats mm:ss clocks including long blocks", () => {
    expect(formatTimerClock(0)).toBe("00:00");
    expect(formatTimerClock(5)).toBe("00:05");
    expect(formatTimerClock(59)).toBe("00:59");
    expect(formatTimerClock(60)).toBe("01:00");
    expect(formatTimerClock(1500)).toBe("25:00");
    expect(formatTimerClock(3661)).toBe("61:01");
    expect(formatTimerClock(10800)).toBe("180:00");
    expect(formatTimerClock(-20)).toBe("00:00");
    expect(formatTimerClock(Number.NaN)).toBe("00:00");
  });

  it("starts, pauses, resumes, resets, sets, and adjusts timer state", () => {
    const started = applyTimerAction(baseState, { type: "start" }, NOW);
    expect(started).toEqual({
      running: true,
      startedAt: NOW.toISOString(),
      remainingSeconds: 1500,
      durationSeconds: 1500,
    });

    const tenMinutesLater = new Date(NOW.getTime() + 600_000);
    const paused = applyTimerAction(started, { type: "pause" }, tenMinutesLater);
    expect(paused).toEqual({
      running: false,
      startedAt: null,
      remainingSeconds: 900,
      durationSeconds: 1500,
    });

    const resumed = applyTimerAction(paused, { type: "start" }, tenMinutesLater);
    expect(resumed).toEqual({
      running: true,
      startedAt: tenMinutesLater.toISOString(),
      remainingSeconds: 900,
      durationSeconds: 1500,
    });

    const pausedAgain = applyTimerAction(resumed, { type: "pause" }, new Date(tenMinutesLater.getTime() + 300_000));
    expect(pausedAgain.remainingSeconds).toBe(600);

    const reset = applyTimerAction(pausedAgain, { type: "reset" }, tenMinutesLater);
    expect(reset).toEqual({
      running: false,
      startedAt: null,
      remainingSeconds: 1500,
      durationSeconds: 1500,
    });

    const set = applyTimerAction(started, { type: "set", durationSeconds: 3000 }, tenMinutesLater);
    expect(set).toEqual({
      running: false,
      startedAt: null,
      remainingSeconds: 3000,
      durationSeconds: 3000,
    });
  });

  it("keeps running transitions idempotent and restarts finished blocks", () => {
    const started = applyTimerAction(baseState, { type: "start" }, NOW);
    const restarted = applyTimerAction(started, { type: "start" }, new Date(NOW.getTime() + 5000));
    expect(restarted.startedAt).toBe(started.startedAt);

    const finished = applyTimerAction(started, { type: "pause" }, new Date(NOW.getTime() + 10_000_000));
    expect(finished).toEqual({
      running: false,
      startedAt: null,
      remainingSeconds: 0,
      durationSeconds: 1500,
    });

    const again = applyTimerAction(finished, { type: "start" }, NOW);
    expect(again).toEqual({
      running: true,
      startedAt: NOW.toISOString(),
      remainingSeconds: 1500,
      durationSeconds: 1500,
    });

    const fromDoneRunning = {
      running: true,
      startedAt: new Date(NOW.getTime() - 2_000_000).toISOString(),
      remainingSeconds: 1500,
      durationSeconds: 1500,
    };
    expect(applyTimerAction(fromDoneRunning, { type: "start" }, NOW).remainingSeconds).toBe(1500);
  });

  it("handles pause on ready timers and non-finite set durations", () => {
    expect(applyTimerAction(baseState, { type: "pause" }, NOW)).toEqual({
      running: false,
      startedAt: null,
      remainingSeconds: 1500,
      durationSeconds: 1500,
    });
    expect(
      applyTimerAction(baseState, { type: "set", durationSeconds: Number.NaN }, NOW)
    ).toEqual({
      running: false,
      startedAt: null,
      remainingSeconds: 1500,
      durationSeconds: 1500,
    });
  });

  it("adjusts timers by delta with bounds and expiration", () => {
    const running: TimerState = {
      running: true,
      startedAt: new Date(NOW.getTime() - 100_000).toISOString(),
      remainingSeconds: 1500,
      durationSeconds: 1500,
    };
    const plus = applyTimerAction(running, { type: "adjust", deltaSeconds: 300 }, NOW);
    // 100s elapsed from 1500 => 1400 remaining, then +300 => 1700 clamped to duration.
    expect(plus).toEqual({
      running: true,
      startedAt: NOW.toISOString(),
      remainingSeconds: 1500,
      durationSeconds: 1500,
    });

    const paused: TimerState = {
      running: false,
      startedAt: null,
      remainingSeconds: 200,
      durationSeconds: 1500,
    };
    expect(applyTimerAction(paused, { type: "adjust", deltaSeconds: -300 }, NOW)).toEqual({
      running: false,
      startedAt: null,
      remainingSeconds: 0,
      durationSeconds: 1500,
    });
    expect(applyTimerAction(paused, { type: "adjust", deltaSeconds: 300 }, NOW)).toEqual({
      running: false,
      startedAt: null,
      remainingSeconds: 500,
      durationSeconds: 1500,
    });
  });
});

describe("presence", () => {
  it("treats members seen within 15 seconds as active", () => {
    expect(PRESENCE_ACTIVE_MS).toBe(15_000);
    expect(isMemberActive(new Date(NOW.getTime() - 0), NOW)).toBe(true);
    expect(isMemberActive(new Date(NOW.getTime() - 14_999).toISOString(), NOW)).toBe(true);
    expect(isMemberActive(new Date(NOW.getTime() - 15_000).toISOString(), NOW)).toBe(false);
    expect(isMemberActive(new Date(NOW.getTime() - 60_000).toISOString(), NOW)).toBe(false);
    expect(isMemberActive(null, NOW)).toBe(false);
    expect(isMemberActive("not-a-date", NOW)).toBe(false);
    expect(isMemberActive(new Date(NOW.getTime() + 2_000).toISOString(), NOW)).toBe(true);
  });

  it("filters and counts active members", () => {
    const members = [
      { id: "a", lastSeenAt: new Date(NOW.getTime() - 1_000).toISOString() },
      { id: "b", lastSeenAt: new Date(NOW.getTime() - 30_000).toISOString() },
      { id: "c", lastSeenAt: new Date(NOW.getTime() - 5_000) },
    ];
    expect(filterActiveMembers(members, NOW).map((member) => member.id)).toEqual(["a", "c"]);
    expect(countActiveMembers(members, NOW)).toBe(2);
    expect(countActiveMembers(members, NOW, 60_000)).toBe(3);
  });
});

describe("message cursors", () => {
  it("merges, dedupes, sorts, and caps messages by id", () => {
    const merged = mergeMessages(
      [message(3), message(1)],
      [message(2), message(3, { body: "Updated 3" }), message(1)],
      10
    );
    expect(merged.map((item) => item.id)).toEqual([1, 2, 3]);
    expect(merged.find((item) => item.id === 3)?.body).toBe("Updated 3");

    const capped = mergeMessages([], [message(5), message(2), message(9), message(7)], 2);
    expect(capped.map((item) => item.id)).toEqual([7, 9]);
    expect(mergeMessages([message(1)], [message(2)], 0)).toEqual([]);
    expect(mergeMessages([message(1)], [], 5)).toHaveLength(1);
  });

  it("computes cursors and parses since parameters", () => {
    expect(nextMessageCursor(0, [message(4), message(9), message(2)])).toBe(9);
    expect(nextMessageCursor(12, [message(4), message(9)])).toBe(12);
    expect(nextMessageCursor(Number.NaN, [])).toBe(0);

    expect(parseMessageSince("0")).toBe(0);
    expect(parseMessageSince("42")).toBe(42);
    expect(parseMessageSince(" 7 ")).toBe(7);
    expect(parseMessageSince("")).toBeNull();
    expect(parseMessageSince("-1")).toBeNull();
    expect(parseMessageSince("1.5")).toBeNull();
    expect(parseMessageSince("abc")).toBeNull();
    expect(parseMessageSince(undefined)).toBeNull();
    expect(parseMessageSince(12)).toBe(12);
  });
});

describe("recent rooms and local storage helpers", () => {
  it("uses the versioned storage keys and caps recent rooms at 10", () => {
    expect(RECENT_ROOMS_STORAGE_KEY).toBe("cscosmos:study-rooms:recent:v1");
    expect(RECENT_ROOMS_CAP).toBe(10);
    expect(memberIdentityStorageKey("abcd2345")).toBe(
      "cscosmos:study-rooms:member:v1:ABCD2345"
    );
  });

  it("parses recent rooms safely, sanitizing bad data", () => {
    expect(parseRecentRooms(null)).toEqual([]);
    expect(parseRecentRooms("{not json")).toEqual([]);
    expect(parseRecentRooms(JSON.stringify({ nope: true }))).toEqual([]);
    expect(
      parseRecentRooms(
        JSON.stringify([
          null,
          { code: "BAD" },
          { code: "abcd2345", name: "  Focus  ", topicTitle: "T", topicPath: "https://bad", lastVisitedAt: NOW.toISOString() },
          { code: "ABCD2345", name: "Duplicate" },
        ])
      )
    ).toEqual([
      {
        code: "ABCD2345",
        name: "Focus",
        topicTitle: "T",
        topicPath: "/",
        isHost: false,
        lastVisitedAt: NOW.toISOString(),
      },
    ]);
  });

  it("upserts, removes, and round-trips recent rooms with host tokens", () => {
    let rooms: RecentRoom[] = [];
    for (let index = 0; index < 12; index += 1) {
      const code = `ABCDEFG${ROOM_CODE_ALPHABET[index]}`;
      rooms = upsertRecentRoom(rooms, {
        code,
        name: `Room ${index}`,
        topicTitle: "Topic",
        topicPath: "/dsa/arrayviz",
        lastVisitedAt: new Date(NOW.getTime() + index * 1000).toISOString(),
      });
    }
    expect(rooms).toHaveLength(10);
    expect(rooms[0]?.code).toBe("ABCDEFGM");
    expect(rooms[9]?.code).toBe("ABCDEFGC");

    const hostToken = "host-token-abcdefghijklmnopqrstuvwxyz012345";
    rooms = upsertRecentRoom(rooms, {
      code: "abcdefgm",
      name: "Renamed Room",
      topicTitle: "Arrays",
      topicPath: "/dsa/arrayviz",
      isHost: true,
      hostToken,
      memberId: "123e4567-e89b-42d3-a456-426614174000",
      displayName: "Ada",
      lastVisitedAt: new Date(NOW.getTime() + 50_000).toISOString(),
    });
    expect(rooms).toHaveLength(10);
    expect(rooms[0]).toMatchObject({
      code: "ABCDEFGM",
      name: "Renamed Room",
      isHost: true,
      hostToken,
      displayName: "Ada",
    });

    const serialized = serializeRecentRooms(rooms);
    expect(parseRecentRooms(serialized)).toEqual(rooms);
    expect(removeRecentRoom(rooms, "abcdefgm")).toHaveLength(9);
    expect(removeRecentRoom(rooms, "abcdefgm").some((room) => room.code === "ABCDEFGM")).toBe(false);
  });

  it("validates per-room member identities", () => {
    const identity = {
      memberId: "123E4567-E89B-42D3-A456-426614174000",
      displayName: "  Ada  ",
    };
    const raw = serializeMemberIdentity(identity as { memberId: string; displayName: string });
    expect(parseMemberIdentity(raw)).toEqual({
      memberId: "123e4567-e89b-42d3-a456-426614174000",
      displayName: "Ada",
    });
    expect(parseMemberIdentity(null)).toBeNull();
    expect(parseMemberIdentity("not json")).toBeNull();
    expect(parseMemberIdentity(JSON.stringify({ memberId: "nope", displayName: "Ada" }))).toBeNull();
    expect(
      parseMemberIdentity(
        JSON.stringify({ memberId: "123e4567-e89b-42d3-a456-426614174000", displayName: "a@b.co" })
      )
    ).toBeNull();
  });
});

describe("expiry and identifiers", () => {
  it("computes 48-hour room expiry and checks expiration boundaries", () => {
    const expiresAt = computeRoomExpiryIso(NOW);
    expect(ROOM_TTL_HOURS).toBe(48);
    expect(expiresAt).toBe("2027-03-03T12:00:00.000Z");
    expect(isRoomExpired(expiresAt, NOW)).toBe(false);
    expect(isRoomExpired(expiresAt, new Date(NOW.getTime() + 48 * 3600 * 1000 - 1))).toBe(false);
    expect(isRoomExpired(expiresAt, new Date(NOW.getTime() + 48 * 3600 * 1000))).toBe(true);
    expect(isRoomExpired("bad-date", NOW)).toBe(true);
    expect(isRoomExpired(null, NOW)).toBe(true);
    expect(getRoomRemainingMs(expiresAt, NOW)).toBe(48 * 3600 * 1000);
    expect(getRoomRemainingMs(expiresAt, new Date(NOW.getTime() + 49 * 3600 * 1000))).toBe(0);
  });

  it("validates and normalizes UUID member ids", () => {
    expect(isUuidString("123e4567-e89b-42d3-a456-426614174000")).toBe(true);
    expect(isUuidString("123E4567-E89B-42D3-A456-426614174000")).toBe(true);
    expect(isUuidString("not-a-uuid")).toBe(false);
    expect(isUuidString(` ${"123e4567-e89b-42d3-a456-426614174000"} `)).toBe(true);
    expect(normalizeMemberId(" 123E4567-E89B-42D3-A456-426614174000 ")).toBe(
      "123e4567-e89b-42d3-a456-426614174000"
    );
    expect(normalizeMemberId("abc")).toBeNull();
    expect(normalizeMemberId(null)).toBeNull();
  });
});

describe("host token hashing", () => {
  it("hashes tokens with SHA-256 and verifies them timing-safely", async () => {
    expect(await sha256Hex("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
    const token = "s3cret-host-token-value";
    const hash = await hashHostToken(token);
    expect(hash).toBe(createHash("sha256").update(token).digest("hex"));
    expect(hash).toHaveLength(64);
    expect(await verifyHostToken(token, hash)).toBe(true);
    expect(await verifyHostToken("wrong-token", hash)).toBe(false);
    expect(await verifyHostToken("", hash)).toBe(false);
    expect(await verifyHostToken(token, "")).toBe(false);
    expect(await verifyHostToken(token, "not-a-hash")).toBe(false);
    expect(await verifyHostToken(token, hash.toUpperCase())).toBe(true);
  });

  it("compares hex digests without early exit mismatches", () => {
    const a = "a".repeat(64);
    const b = "a".repeat(63) + "b";
    expect(timingSafeEqualHex(a, a)).toBe(true);
    expect(timingSafeEqualHex(a, b)).toBe(false);
    expect(timingSafeEqualHex(a, "a".repeat(63))).toBe(false);
    expect(timingSafeEqualHex("", "")).toBe(false);
  });
});

describe("constants", () => {
  it("exports expected caps and limits", () => {
    expect(ROOM_MAX_MESSAGES).toBe(300);
    expect(ROOM_TTL_HOURS).toBe(48);
  });
});
