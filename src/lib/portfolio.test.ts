import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { DomainKey } from "@/data/domains";
import type { Topic } from "@/data/topics";
import {
  MAX_FEATURED_CERTIFICATES,
  MAX_MASTERY_TOP_TOPICS,
  MAX_REPORT_EXTERNAL_URL_LENGTH,
  MAX_REPORT_LINKS,
  MAX_REPORT_LINKS_TOTAL_LENGTH,
  MAX_REPORT_SHARE_TOKEN_LENGTH,
  MAX_REPORT_SHARE_URL_LENGTH,
  NOTES_SNIPPET_MAX_LENGTH,
  OPEN_BADGES_CONTEXT,
  buildBadgeAssertionPath,
  buildBadgeAssertionUrl,
  buildMasterySnapshot,
  buildOpenBadgeAssertion,
  buildPortfolioProjection,
  buildPortfolioPublicPath,
  buildPortfolioPublicUrl,
  buildPortfolioQrSvg,
  hashRecipientEmail,
  normalizeCertificateRow,
  normalizeHandle,
  normalizeOrigin,
  rowToPortfolioSettings,
  sanitizeFeaturedCertificateIds,
  sanitizeReportLinks,
  sha256Hex,
  validateBio,
  validateDisplayName,
  validateFeaturedCertificateIds,
  validateHandle,
  validateHeadline,
  validateNotesSnippet,
  validatePortfolioInput,
  validateReportLink,
  validateReportLinkUrl,
  validateReportLinks,
  type PortfolioCertificateRow,
  type PortfolioRow,
} from "./portfolio";

const CERT_A = "123e4567-e89b-42d3-a456-426614174000";
const CERT_B = "223e4567-e89b-42d3-a456-426614174001";
const CERT_C = "323e4567-e89b-42d3-a456-426614174002";
const CERT_D = "423e4567-e89b-42d3-a456-426614174003";
const SHARE_PATH = "/mock-interview/studio/report#r=AAAA";
const REMOTE_URL = "https://example.com/interview/report?id=42";
const NULL_CERT_IGNORED = {
  id: "not-a-uuid",
  title: "Ignored",
  completed_count: 10,
  issued_at: "2026-01-01T00:00:00.000Z",
} as PortfolioCertificateRow;

function makeTopic(
  slug: string,
  name: string,
  domain: DomainKey,
  overrides: Partial<Topic> = {}
): Topic {
  return {
    catalogId: 1,
    name,
    domain,
    shortDescription: `${name} description`,
    slug,
    status: "active",
    canonicalPath: `/${domain}/${slug}`,
    difficulty: "beginner",
    estimatedMinutes: 30,
    tags: [],
    prerequisites: [],
    related: [],
    ...overrides,
  };
}

const REGISTRY: readonly Topic[] = [
  makeTopic("fe-one", "Frontend One", "fullstack"),
  makeTopic("fe-two", "Frontend Two", "fullstack"),
  makeTopic("dsa-one", "DSA One", "dsa"),
  makeTopic("cs-one", "Core CS One", "corecs"),
  // Duplicate slugs are ignored by the snapshot builder.
  makeTopic("fe-one", "Duplicate Frontend", "fullstack"),
];

function makeRow(overrides: Partial<PortfolioRow> = {}): PortfolioRow {
  return {
    user_id: "987654321",
    handle: "ada-lovelace",
    display_name: "Ada Lovelace",
    headline: "Systems & algorithms explorer",
    bio: "I like understanding how machines work.\nLine two.",
    show_mastery: true,
    show_certificates: true,
    show_reports: true,
    show_notes: true,
    featured_certificate_ids: [CERT_B, CERT_A],
    report_links: [
      {
        title: "Backend mock interview",
        url: SHARE_PATH,
        score: "82/100",
        track: "Backend Engineer",
        date: "2026-12-01",
      },
    ],
    notes_snippet: "My note excerpt about caches.",
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-16T10:00:00.000Z",
    ...overrides,
  };
}

function makeCertRows(): PortfolioCertificateRow[] {
  return [
    {
      id: CERT_A,
      title: "CSCosmos Learning Certificate",
      completed_count: 12,
      issued_at: "2026-11-01T00:00:00.000Z",
      certificate_type: "completion",
      score: null,
      max_score: null,
      assessment_slug: null,
    },
    {
      id: CERT_B,
      title: "Core CS Foundations — Assessment",
      completed_count: 0,
      issued_at: "2026-12-05T12:00:00.000Z",
      certificate_type: "assessment",
      score: "9",
      max_score: 10,
      assessment_slug: "core-cs-foundations",
    },
    {
      id: CERT_C,
      title: "Unfeatured Certificate",
      completed_count: 10,
      issued_at: "2026-10-01T00:00:00.000Z",
      certificate_type: "completion",
    },
  ];
}

const VALID_INPUT = {
  handle: "  Ada-Lovelace ",
  displayName: "  Ada Lovelace  ",
  headline: "  Systems & algorithms explorer  ",
  bio: "Line one.\r\nLine two.",
  showMastery: true,
  showCertificates: true,
  showReports: true,
  showNotes: false,
  featuredCertificateIds: [CERT_B, CERT_A.toUpperCase(), CERT_B],
  reportLinks: [
    {
      label: "Backend mock",
      url: SHARE_PATH,
      score: " 82/100 ",
      track: "",
      date: "2026-12-01",
    },
    { title: "Remote report", url: "https://example.com/report" },
  ],
  notesSnippet: "  Some excerpt  ",
};

describe("handle normalization and validation", () => {
  it("normalizes by trimming and lowercasing", () => {
    expect(normalizeHandle("  Ada-Lovelace  ")).toBe("ada-lovelace");
    expect(normalizeHandle("MIXED")).toBe("mixed");
    expect(normalizeHandle(42)).toBe("");
    expect(normalizeHandle(null)).toBe("");
  });

  it("accepts 3-30 lowercase alphanumeric/hyphen handles without edge hyphens", () => {
    expect(validateHandle("ada")).toEqual({ ok: true, value: "ada" });
    expect(validateHandle("  Ada-01  ")).toEqual({ ok: true, value: "ada-01" });
    expect(validateHandle("a".repeat(30))).toEqual({ ok: true, value: "a".repeat(30) });
    expect(validateHandle("a-b-c")).toEqual({ ok: true, value: "a-b-c" });
    expect(validateHandle("123")).toEqual({ ok: true, value: "123" });
  });

  it("rejects bad shape, lengths, and edge hyphens", () => {
    expect(validateHandle("ab").ok).toBe(false);
    expect(validateHandle("a".repeat(31)).ok).toBe(false);
    expect(validateHandle("-abc").ok).toBe(false);
    expect(validateHandle("abc-").ok).toBe(false);
    expect(validateHandle("a_b").ok).toBe(false);
    expect(validateHandle("a b").ok).toBe(false);
    expect(validateHandle("café").ok).toBe(false);
    expect(validateHandle("").ok).toBe(false);
    expect(validateHandle(undefined).ok).toBe(false);
    expect(validateHandle(123).ok).toBe(false);
  });

  it("rejects reserved app routes and words case-insensitively", () => {
    const reserved = [
      "api",
      "login",
      "auth",
      "verify",
      "admin",
      "portfolio",
      "workspaces",
      "mastery",
      "assessments",
      "notes",
      "offline",
      "u",
      "about",
      "progress",
      "topics",
      "settings",
    ];
    for (const handle of reserved) {
      expect(validateHandle(handle).ok, handle).toBe(false);
      expect(validateHandle(handle.toUpperCase()).ok, handle).toBe(false);
    }
    expect(validateHandle("my-portfolio")).toEqual({ ok: true, value: "my-portfolio" });
  });
});

describe("text fields and visibility validation", () => {
  it("validates display names", () => {
    expect(validateDisplayName("  Ada Lovelace ")).toEqual({ ok: true, value: "Ada Lovelace" });
    expect(validateDisplayName("Al").ok).toBe(true);
    expect(validateDisplayName("A").ok).toBe(false);
    expect(validateDisplayName("a".repeat(80)).ok).toBe(true);
    expect(validateDisplayName("a".repeat(81)).ok).toBe(false);
    expect(validateDisplayName("Ada\nLovelace").ok).toBe(false);
    expect(validateDisplayName("Ada\u0000").ok).toBe(false);
    expect(validateDisplayName(12).ok).toBe(false);
  });

  it("validates optional headline, bio and notes limits", () => {
    expect(validateHeadline("")).toEqual({ ok: true, value: null });
    expect(validateHeadline(undefined)).toEqual({ ok: true, value: null });
    expect(validateHeadline("  hi  ")).toEqual({ ok: true, value: "hi" });
    expect(validateHeadline("a".repeat(120)).ok).toBe(true);
    expect(validateHeadline("a".repeat(121)).ok).toBe(false);
    expect(validateHeadline("line\nbreak").ok).toBe(false);

    expect(validateBio("Line one.\r\nLine two.\rLine three.")).toEqual({
      ok: true,
      value: "Line one.\nLine two.\nLine three.",
    });
    expect(validateBio("tab\tallowed").ok).toBe(true);
    expect(validateBio("bad\u0001char").ok).toBe(false);
    expect(validateBio("a".repeat(600)).ok).toBe(true);
    expect(validateBio("a".repeat(601)).ok).toBe(false);
    expect(validateBio(null)).toEqual({ ok: true, value: null });

    expect(validateNotesSnippet("a".repeat(NOTES_SNIPPET_MAX_LENGTH)).ok).toBe(true);
    expect(validateNotesSnippet("a".repeat(NOTES_SNIPPET_MAX_LENGTH + 1)).ok).toBe(false);
    expect(validateNotesSnippet("  \n ")).toEqual({ ok: true, value: null });
  });

  it("validates full portfolio input, defaults visibility and normalizes fields", () => {
    const result = validatePortfolioInput(VALID_INPUT);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toEqual({
      handle: "ada-lovelace",
      displayName: "Ada Lovelace",
      headline: "Systems & algorithms explorer",
      bio: "Line one.\nLine two.",
      showMastery: true,
      showCertificates: true,
      showReports: true,
      showNotes: false,
      featuredCertificateIds: [CERT_B, CERT_A],
      reportLinks: [
        {
          title: "Backend mock",
          url: SHARE_PATH,
          score: "82/100",
          date: "2026-12-01",
        },
        { title: "Remote report", url: "https://example.com/report" },
      ],
      notesSnippet: "Some excerpt",
    });

    const defaults = validatePortfolioInput({
      handle: "grace",
      displayName: "Grace Hopper",
    });
    expect(defaults.ok).toBe(true);
    if (defaults.ok) {
      expect(defaults.value).toMatchObject({
        showMastery: true,
        showCertificates: true,
        showReports: true,
        showNotes: false,
        headline: null,
        bio: null,
        notesSnippet: null,
        featuredCertificateIds: [],
        reportLinks: [],
      });
    }
  });

  it("rejects invalid portfolio input payloads", () => {
    expect(validatePortfolioInput(null).ok).toBe(false);
    expect(validatePortfolioInput([]).ok).toBe(false);
    expect(validatePortfolioInput({ ...VALID_INPUT, handle: "api" }).ok).toBe(false);
    expect(validatePortfolioInput({ ...VALID_INPUT, displayName: "" }).ok).toBe(false);
    expect(validatePortfolioInput({ ...VALID_INPUT, showNotes: "yes" }).ok).toBe(false);
    expect(validatePortfolioInput({ ...VALID_INPUT, reportLinks: "nope" }).ok).toBe(false);
    expect(validatePortfolioInput({ ...VALID_INPUT, notesSnippet: 42 }).ok).toBe(false);
  });

  it("maps snake_case database rows into settings safely", () => {
    const settings = rowToPortfolioSettings({
      handle: " Ada-Lovelace ",
      display_name: " Ada ",
      headline: "   ",
      bio: "  bio  ",
      show_mastery: false,
      show_certificates: true,
      show_reports: false,
      show_notes: true,
      featured_certificate_ids: [CERT_A.toUpperCase(), "bad-id", CERT_B, CERT_A],
      report_links: JSON.stringify([{ title: "Valid", url: SHARE_PATH }]),
      notes_snippet: "  note  ",
      updated_at: "2026-12-16T10:00:00.000Z",
    });
    expect(settings).toEqual({
      handle: "ada-lovelace",
      displayName: "Ada",
      headline: null,
      bio: "bio",
      showMastery: false,
      showCertificates: true,
      showReports: false,
      showNotes: true,
      featuredCertificateIds: [CERT_A, CERT_B],
      reportLinks: [{ title: "Valid", url: SHARE_PATH }],
      notesSnippet: "note",
    });
  });
});

describe("featured certificate IDs", () => {
  it("dedupes case-insensitively, preserves order and normalizes to lowercase", () => {
    expect(validateFeaturedCertificateIds([CERT_B, CERT_A.toUpperCase(), CERT_B, CERT_A])).toEqual({
      ok: true,
      value: [CERT_B, CERT_A],
    });
    expect(validateFeaturedCertificateIds(undefined)).toEqual({ ok: true, value: [] });
    expect(validateFeaturedCertificateIds(null)).toEqual({ ok: true, value: [] });
  });

  it("rejects invalid IDs, non-lists and more than six unique IDs", () => {
    expect(validateFeaturedCertificateIds("nope").ok).toBe(false);
    expect(validateFeaturedCertificateIds([123]).ok).toBe(false);
    expect(validateFeaturedCertificateIds(["not-a-uuid"]).ok).toBe(false);
    expect(validateFeaturedCertificateIds(["00000000-0000-0000-0000-000000000000"]).ok).toBe(false);

    const six = Array.from({ length: MAX_FEATURED_CERTIFICATES }, (_, index) => {
      const suffix = String(index + 1).padStart(2, "0");
      return `123e4567-e89b-42d3-a456-4266141740${suffix}`;
    });
    expect(validateFeaturedCertificateIds(six).ok).toBe(true);
    expect(validateFeaturedCertificateIds([...six, six[0]]).ok).toBe(true);
    const seven = [...six, "923e4567-e89b-42d3-a456-426614174099"];
    expect(validateFeaturedCertificateIds(seven).ok).toBe(false);
  });

  it("sanitizes stored IDs by dropping invalid entries and capping at six", () => {
    expect(
      sanitizeFeaturedCertificateIds([CERT_A, "bad", CERT_A.toUpperCase(), CERT_B])
    ).toEqual([CERT_A, CERT_B]);
    expect(sanitizeFeaturedCertificateIds('["bad"]')).toEqual([]);
    expect(sanitizeFeaturedCertificateIds(42)).toEqual([]);
  });
});

describe("report link validation", () => {
  it("accepts relative Mock Interview Studio share links and normalizes https URLs", () => {
    expect(validateReportLinkUrl(SHARE_PATH)).toEqual({ ok: true, value: SHARE_PATH });
    expect(validateReportLinkUrl(`  ${REMOTE_URL}  `)).toEqual({ ok: true, value: REMOTE_URL });
    expect(validateReportLinkUrl("https://example.com")).toEqual({
      ok: true,
      value: "https://example.com/",
    });
    expect(validateReportLinkUrl("https://example.com/report#section")).toEqual({
      ok: true,
      value: "https://example.com/report#section",
    });
  });

  it("rejects unsafe schemes, non-Studio relative paths, credentials and oversized URLs", () => {
    const rejects = [
      "javascript:alert(1)",
      "JAVASCRIPT:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "http://example.com/report",
      "//evil.example/report",
      "https://user:pass@example.com/report",
      "/other/path",
      "/mock-interview/studio/report",
      "/mock-interview/studio/report?r=AAAA",
      "/mock-interview/report#r=AAAA",
      "/mock-interview/studio/report#r=AAAA&x=1",
      "/mock-interview/studio/report#r=AA A",
      "/mock-interview/studio/report#r=AAAAA",
      `https://example.com/${"a".repeat(MAX_REPORT_EXTERNAL_URL_LENGTH)}`,
      "https://example.com/report with space",
      "https://example.com/report\nnewline",
      "",
      "   ",
    ];
    for (const value of rejects) {
      expect(validateReportLinkUrl(value).ok, JSON.stringify(value)).toBe(false);
    }
    expect(validateReportLinkUrl(42).ok).toBe(false);
    expect(validateReportLinkUrl(null).ok).toBe(false);

    const maxRelative = `/mock-interview/studio/report#r=${"A".repeat(
      MAX_REPORT_SHARE_TOKEN_LENGTH
    )}`;
    expect(maxRelative.length).toBe(MAX_REPORT_SHARE_URL_LENGTH);
    expect(validateReportLinkUrl(maxRelative).ok).toBe(true);
    expect(validateReportLinkUrl(`${maxRelative}A`).ok).toBe(false);
  });

  it("validates single links including title/label aliases and optional metadata", () => {
    expect(
      validateReportLink({
        label: "  Backend mock  ",
        url: SHARE_PATH,
        score: " 82/100 ",
        track: " Backend ",
        date: " 2026-12-01 ",
      })
    ).toEqual({
      ok: true,
      value: {
        title: "Backend mock",
        url: SHARE_PATH,
        score: "82/100",
        track: "Backend",
        date: "2026-12-01",
      },
    });

    expect(validateReportLink({ title: " Only title ", url: REMOTE_URL })).toEqual({
      ok: true,
      value: { title: "Only title", url: REMOTE_URL },
    });
    expect(validateReportLink({ title: "A", url: REMOTE_URL, track: "" })).toEqual({
      ok: true,
      value: { title: "A", url: REMOTE_URL },
    });

    expect(validateReportLink(null).ok).toBe(false);
    expect(validateReportLink([]).ok).toBe(false);
    expect(validateReportLink({ url: REMOTE_URL }).ok).toBe(false);
    expect(validateReportLink({ title: "   ", url: REMOTE_URL }).ok).toBe(false);
    expect(validateReportLink({ title: "a".repeat(81), url: REMOTE_URL }).ok).toBe(false);
    expect(validateReportLink({ title: "Line\nbreak", url: REMOTE_URL }).ok).toBe(false);
    expect(validateReportLink({ title: "Ok", url: REMOTE_URL, score: 82 }).ok).toBe(false);
    expect(validateReportLink({ title: "Ok", url: REMOTE_URL, score: "1".repeat(41) }).ok).toBe(
      false
    );
    expect(validateReportLink({ title: "Ok", url: REMOTE_URL, track: "t".repeat(61) }).ok).toBe(
      false
    );
    expect(validateReportLink({ title: "Ok", url: REMOTE_URL, date: "d".repeat(41) }).ok).toBe(
      false
    );
  });

  it("enforces list size, per-link errors and the total length cap", () => {
    expect(validateReportLinks(undefined)).toEqual({ ok: true, value: [] });
    expect(validateReportLinks("nope").ok).toBe(false);

    const three = Array.from({ length: MAX_REPORT_LINKS }, (_, index) => ({
      title: `Report ${index + 1}`,
      url: `https://example.com/${index + 1}`,
    }));
    expect(validateReportLinks(three).ok).toBe(true);
    expect(validateReportLinks([...three, { title: "Extra", url: REMOTE_URL }]).ok).toBe(false);

    const bad = validateReportLinks([{ title: "Ok", url: SHARE_PATH }, { title: "", url: REMOTE_URL }]);
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error).toContain("Report link 2");

    const big = Array.from({ length: MAX_REPORT_LINKS }, () => ({
      title: "Big report",
      url: `/mock-interview/studio/report#r=${"A".repeat(17_000)}`,
    }));
    expect(JSON.stringify(big).length).toBeGreaterThan(MAX_REPORT_LINKS_TOTAL_LENGTH);
    expect(validateReportLinks(big).ok).toBe(false);

    const twoBigOneSmall = [
      ...big.slice(0, 2),
      { title: "Small", url: SHARE_PATH },
    ];
    expect(validateReportLinks(twoBigOneSmall).ok).toBe(true);
  });

  it("sanitizes stored report links, dropping invalid entries and duplicates", () => {
    const raw = [
      { title: "Bad", url: "javascript:alert(1)" },
      { title: "Relative", url: SHARE_PATH },
      { title: "Duplicate", url: SHARE_PATH },
      { title: "Remote", url: REMOTE_URL },
      { title: "Third", url: "https://example.com/3" },
      { title: "Fourth", url: "https://example.com/4" },
    ];
    expect(sanitizeReportLinks(raw)).toEqual([
      { title: "Relative", url: SHARE_PATH },
      { title: "Remote", url: REMOTE_URL },
      { title: "Third", url: "https://example.com/3" },
    ]);
    expect(sanitizeReportLinks(JSON.stringify([{ title: "Parsed", url: SHARE_PATH }]))).toEqual([
      { title: "Parsed", url: SHARE_PATH },
    ]);
    expect(sanitizeReportLinks("{not json")).toEqual([]);
    expect(sanitizeReportLinks({})).toEqual([]);
  });
});

describe("certificate normalization", () => {
  it("maps completion certificates and hides assessment-only fields", () => {
    expect(
      normalizeCertificateRow({
        id: CERT_A.toUpperCase(),
        title: "  CSCosmos Learning Certificate ",
        completed_count: "12",
        issued_at: new Date("2026-11-01T00:00:00.000Z"),
        certificate_type: "completion",
        score: 9,
        max_score: 10,
        assessment_slug: "ignored",
      })
    ).toEqual({
      id: CERT_A,
      title: "CSCosmos Learning Certificate",
      certificateType: "completion",
      completedCount: 12,
      issuedAt: "2026-11-01T00:00:00.000Z",
      score: null,
      maxScore: null,
      scorePercent: null,
      assessmentSlug: null,
    });
  });

  it("maps assessment certificates with score, percentage and slug", () => {
    expect(
      normalizeCertificateRow({
        id: CERT_B,
        title: "Core CS Foundations — Assessment",
        completed_count: 0,
        issued_at: "2026-12-05T12:00:00.000Z",
        certificate_type: "assessment",
        score: "9",
        max_score: 10,
        assessment_slug: " core-cs-foundations ",
      })
    ).toEqual({
      id: CERT_B,
      title: "Core CS Foundations — Assessment",
      certificateType: "assessment",
      completedCount: 0,
      issuedAt: "2026-12-05T12:00:00.000Z",
      score: 9,
      maxScore: 10,
      scorePercent: 90,
      assessmentSlug: "core-cs-foundations",
    });

    const missingScore = normalizeCertificateRow({
      id: CERT_B,
      title: "Assessment",
      completed_count: 0,
      issued_at: "2026-12-05T12:00:00.000Z",
      certificate_type: "assessment",
      score: "abc",
      max_score: -1,
      assessment_slug: "   ",
    });
    expect(missingScore).toMatchObject({
      score: null,
      maxScore: null,
      scorePercent: null,
      assessmentSlug: null,
    });
  });

  it("rejects malformed certificate rows", () => {
    const base = {
      id: CERT_A,
      title: "Certificate",
      completed_count: 10,
      issued_at: "2026-01-01T00:00:00.000Z",
    };
    expect(normalizeCertificateRow({ ...base, id: "bad" })).toBeNull();
    expect(normalizeCertificateRow({ ...base, title: "  " })).toBeNull();
    expect(normalizeCertificateRow({ ...base, issued_at: "not-a-date" })).toBeNull();
    expect(normalizeCertificateRow({ ...base, completed_count: -1 })).toBeNull();
    expect(normalizeCertificateRow({ ...base, completed_count: "abc" })).toBeNull();
    expect(normalizeCertificateRow({ ...base, certificate_type: undefined })).toMatchObject({
      certificateType: "completion",
    });
  });
});

describe("mastery snapshot and public projection", () => {
  it("computes completed counts, domain breakdown and top topics from valid registry entries", () => {
    const snapshot = buildMasterySnapshot(
      ["fe-one", "cs-one", "unknown", "fe-one", 123 as unknown as string],
      REGISTRY
    );
    expect(snapshot.completedCount).toBe(2);
    expect(snapshot.totalTopics).toBe(4);
    expect(snapshot.percent).toBe(50);
    expect(snapshot.domains).toEqual([
      {
        domainKey: "fullstack",
        name: "Full Stack Development",
        color: "bg-blue-500",
        completed: 1,
        total: 2,
        percent: 50,
      },
      {
        domainKey: "dsa",
        name: "Data Structures & Algorithms",
        color: "bg-green-500",
        completed: 0,
        total: 1,
        percent: 0,
      },
      {
        domainKey: "corecs",
        name: "Core Computer Science",
        color: "bg-yellow-500",
        completed: 1,
        total: 1,
        percent: 100,
      },
    ]);
    expect(snapshot.topTopics).toEqual([
      {
        slug: "fe-one",
        name: "Frontend One",
        domain: "fullstack",
        domainName: "Full Stack Development",
        canonicalPath: "/fullstack/fe-one",
      },
      {
        slug: "cs-one",
        name: "Core CS One",
        domain: "corecs",
        domainName: "Core Computer Science",
        canonicalPath: "/corecs/cs-one",
      },
    ]);
  });

  it("limits top topics and handles empty or unknown completions", () => {
    const many = Array.from({ length: 12 }, (_, index) =>
      makeTopic(`topic-${index}`, `Topic ${index}`, "dsa")
    );
    const snapshot = buildMasterySnapshot(many.map((t) => t.slug), many);
    expect(snapshot.topTopics).toHaveLength(MAX_MASTERY_TOP_TOPICS);
    expect(snapshot.completedCount).toBe(12);

    const empty = buildMasterySnapshot(["nope"], many);
    expect(empty.completedCount).toBe(0);
    expect(empty.topTopics).toEqual([]);
    expect(empty.percent).toBe(0);
    expect(empty.domains[0]).toMatchObject({ completed: 0, total: 12, percent: 0 });
  });

  it("uses the real topic registry by default", () => {
    const snapshot = buildMasterySnapshot(["jsviz", "definitely-not-a-topic"]);
    expect(snapshot.completedCount).toBe(1);
    expect(snapshot.topTopics[0]).toMatchObject({
      slug: "jsviz",
      canonicalPath: "/fullstack/jsviz",
    });
  });

  it("applies visibility flags and preserves featured certificate order", () => {
    const row = makeRow({
      featured_certificate_ids: [CERT_B, "not-a-uuid", CERT_A, CERT_B, CERT_D],
    });
    const projection = buildPortfolioProjection({
      row,
      certificates: [...makeCertRows(), NULL_CERT_IGNORED],
      completedSlugs: ["fe-one", "cs-one"],
      registry: REGISTRY,
      origin: "https://cscosmos.vercel.app/",
    });

    expect(projection.handle).toBe("ada-lovelace");
    expect(projection.displayName).toBe("Ada Lovelace");
    expect(projection.publicPath).toBe("/u/ada-lovelace");
    expect(projection.publicUrl).toBe("https://cscosmos.vercel.app/u/ada-lovelace");
    expect(projection.visibility).toEqual({
      mastery: true,
      certificates: true,
      reports: true,
      notes: true,
    });

    expect(projection.certificates.map((cert) => cert.id)).toEqual([CERT_B, CERT_A]);
    const assessment = projection.certificates[0];
    expect(assessment).toMatchObject({
      certificateType: "assessment",
      score: 9,
      maxScore: 10,
      scorePercent: 90,
      assessmentSlug: "core-cs-foundations",
      verifyUrl: `/verify/certificate/${CERT_B}`,
      certificateUrl: `/certificate/${CERT_B}`,
      badgeUrl: `/api/portfolio/ada-lovelace/badge/${CERT_B}`,
    });
    const completion = projection.certificates[1];
    expect(completion).toMatchObject({
      certificateType: "completion",
      completedCount: 12,
      score: null,
      maxScore: null,
      scorePercent: null,
      verifyUrl: `/verify/certificate/${CERT_A}`,
      badgeUrl: `/api/portfolio/ada-lovelace/badge/${CERT_A}`,
    });

    expect(projection.mastery).toMatchObject({
      completedCount: 2,
      totalTopics: 4,
      percent: 50,
    });
    expect(projection.mastery?.topTopics.map((topic) => topic.slug)).toEqual(["fe-one", "cs-one"]);
    expect(projection.reports).toEqual([
      {
        title: "Backend mock interview",
        url: SHARE_PATH,
        score: "82/100",
        track: "Backend Engineer",
        date: "2026-12-01",
      },
    ]);
    expect(projection.notesSnippet).toBe("My note excerpt about caches.");
    expect(projection.updatedAt).toBe("2026-12-16T10:00:00.000Z");
  });

  it("never leaks email addresses, user ids or unknown certificate data", () => {
    const rowWithSecrets = {
      ...makeRow(),
      email: "secret-owner@example.com",
      user_id: "123456789",
    } as PortfolioRow;
    const certWithSecrets = makeCertRows().map((cert) => ({
      ...cert,
      email: "secret-owner@example.com",
      user_id: "123456789",
    }));
    const projection = buildPortfolioProjection({
      row: rowWithSecrets,
      certificates: certWithSecrets,
      completedSlugs: ["fe-one"],
      registry: REGISTRY,
      origin: "https://cscosmos.vercel.app",
    });
    const serialized = JSON.stringify(projection);
    expect(serialized).not.toContain("secret-owner@example.com");
    expect(serialized).not.toContain("123456789");
    expect(serialized).not.toContain("email");
    expect(serialized).not.toContain("user_id");
    expect(serialized).not.toContain("userId");
  });

  it("hides sections when visibility flags are off and sanitizes stored links", () => {
    const hidden = buildPortfolioProjection({
      row: makeRow({
        show_mastery: false,
        show_certificates: false,
        show_reports: false,
        show_notes: false,
      }),
      certificates: makeCertRows(),
      completedSlugs: ["fe-one"],
      registry: REGISTRY,
      origin: "https://cscosmos.vercel.app",
    });
    expect(hidden.visibility).toEqual({
      mastery: false,
      certificates: false,
      reports: false,
      notes: false,
    });
    expect(hidden.mastery).toBeNull();
    expect(hidden.certificates).toEqual([]);
    expect(hidden.reports).toEqual([]);
    expect(hidden.notesSnippet).toBeNull();

    const sanitized = buildPortfolioProjection({
      row: makeRow({
        report_links: [
          { title: "Unsafe", url: "javascript:alert(1)" },
          { title: "Safe", url: REMOTE_URL },
        ],
      }),
      certificates: makeCertRows(),
      completedSlugs: [],
      registry: REGISTRY,
    });
    expect(sanitized.reports).toEqual([{ title: "Safe", url: REMOTE_URL }]);
    expect(sanitized.publicPath).toBe("/u/ada-lovelace");
    expect(sanitized.publicUrl).toBe("/u/ada-lovelace");
    expect(sanitized.mastery).toMatchObject({ completedCount: 0, topTopics: [] });
  });

  it("handles an empty featured list without falling back to all certificates", () => {
    const projection = buildPortfolioProjection({
      row: makeRow({ featured_certificate_ids: [] }),
      certificates: makeCertRows(),
      completedSlugs: [],
      registry: REGISTRY,
    });
    expect(projection.certificates).toEqual([]);
  });
});

describe("public URL, badge URL and QR helpers", () => {
  it("builds portfolio and badge URLs with normalized handles and origins", () => {
    expect(normalizeOrigin(" https://cscosmos.vercel.app/// ")).toBe(
      "https://cscosmos.vercel.app"
    );
    expect(normalizeOrigin(null)).toBe("");
    expect(buildPortfolioPublicPath(" Ada ")).toBe("/u/ada");
    expect(buildPortfolioPublicUrl("https://cscosmos.vercel.app/", "Ada")).toBe(
      "https://cscosmos.vercel.app/u/ada"
    );
    expect(buildPortfolioPublicUrl("", "ada")).toBe("/u/ada");
    expect(buildBadgeAssertionPath("Ada", CERT_A.toUpperCase())).toBe(
      `/api/portfolio/ada/badge/${CERT_A}`
    );
    expect(buildBadgeAssertionUrl("https://cscosmos.vercel.app/", "ada", CERT_A)).toBe(
      `https://cscosmos.vercel.app/api/portfolio/ada/badge/${CERT_A}`
    );
  });

  it("renders a portfolio QR SVG for the public URL", () => {
    const svg = buildPortfolioQrSvg("https://cscosmos.vercel.app/u/ada");
    expect(svg).toContain("<svg ");
    expect(svg).toContain('role="img"');
    expect(svg).toContain("<title>QR code for CSCosmos skill portfolio</title>");
    expect(svg).toContain("<path d=\"M");
    expect(svg).toContain("</svg>");
  });
});

describe("Open Badges 2.0 assertions", () => {
  it("implements SHA-256 correctly against known vectors and node:crypto", () => {
    expect(sha256Hex("")).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
    );
    expect(sha256Hex("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
    const message = "Ada@Example.com — unicode ✓ ".repeat(10);
    expect(sha256Hex(message)).toBe(
      createHash("sha256").update(message, "utf8").digest("hex")
    );
    expect(hashRecipientEmail("  Ada@Example.COM ")).toBe(
      `sha256$${createHash("sha256").update("ada@example.com").digest("hex")}`
    );
    expect(() => hashRecipientEmail("   ")).toThrow(RangeError);
  });

  it("builds a complete assessment assertion with hashed recipient and no email leak", () => {
    const certificate = normalizeCertificateRow(makeCertRows()[1]);
    expect(certificate).not.toBeNull();
    if (!certificate) return;

    const assertion = buildOpenBadgeAssertion({
      origin: "https://cscosmos.vercel.app/",
      handle: "Ada-Lovelace",
      certificate,
      recipientEmail: "Ada@Example.COM",
    });

    const expectedIdentity = `sha256$${createHash("sha256")
      .update("ada@example.com")
      .digest("hex")}`;
    const verifyUrl = `https://cscosmos.vercel.app/verify/certificate/${CERT_B}`;
    const assertionUrl = `https://cscosmos.vercel.app/api/portfolio/ada-lovelace/badge/${CERT_B}`;

    expect(assertion).toEqual({
      "@context": OPEN_BADGES_CONTEXT,
      type: "Assertion",
      id: assertionUrl,
      recipient: {
        type: "email",
        hashed: true,
        identity: expectedIdentity,
      },
      issuedOn: "2026-12-05T12:00:00.000Z",
      badge: {
        type: "BadgeClass",
        id: `${assertionUrl}#badge`,
        name: "Core CS Foundations — Assessment",
        description:
          "Verified CSCosmos assessment credential for passing Core CS Foundations — Assessment with a recorded score of 9/10 (90%). Backed by the CSCosmos certificate registry; not a proctored exam.",
        image: "https://cscosmos.vercel.app/icons/512.png",
        criteria: {
          id: verifyUrl,
          narrative:
            "Pass the timed CSCosmos core-cs-foundations assessment and earn a recorded assessment certificate.",
        },
        issuer: {
          id: "https://cscosmos.vercel.app/",
          type: "Profile",
          name: "CSCosmos",
          url: "https://cscosmos.vercel.app",
        },
      },
      evidence: [
        {
          id: verifyUrl,
          narrative: "Verify this credential in the CSCosmos public registry.",
        },
      ],
      verification: { type: "hosted" },
    });

    const serialized = JSON.stringify(assertion);
    expect(serialized).not.toContain("Ada@Example.COM");
    expect(serialized).not.toContain("ada@example.com");
    expect(serialized.toLowerCase()).not.toContain("mailto:");
  });

  it("builds completion badge descriptions and criteria from completion counts", () => {
    const certificate = normalizeCertificateRow(makeCertRows()[0]);
    expect(certificate).not.toBeNull();
    if (!certificate) return;
    const assertion = buildOpenBadgeAssertion({
      origin: "https://cscosmos.vercel.app",
      handle: "ada",
      certificate,
      recipientEmail: "owner@example.com",
    });
    expect(assertion.badge.name).toBe("CSCosmos Learning Certificate");
    expect(assertion.badge.description).toContain("completing 12 curated computer science topics");
    expect(assertion.badge.description).not.toContain("score");
    expect(assertion.badge.criteria.narrative).toContain("12 curated CSCosmos learning topics");
    expect(assertion.badge.criteria.id).toBe(
      `https://cscosmos.vercel.app/verify/certificate/${CERT_A}`
    );
    expect(JSON.stringify(assertion)).not.toContain("owner@example.com");
  });

  it("rejects invalid origin, handle, certificate id, date and recipient email", () => {
    const certificate = normalizeCertificateRow(makeCertRows()[1]);
    if (!certificate) throw new Error("fixture error");
    const base = {
      origin: "https://cscosmos.vercel.app",
      handle: "ada",
      certificate,
      recipientEmail: "owner@example.com",
    };
    expect(() => buildOpenBadgeAssertion({ ...base, origin: "" })).toThrow(RangeError);
    expect(() => buildOpenBadgeAssertion({ ...base, origin: "javascript:alert(1)" })).toThrow(
      RangeError
    );
    expect(() => buildOpenBadgeAssertion({ ...base, origin: "not a url" })).toThrow(RangeError);
    expect(() => buildOpenBadgeAssertion({ ...base, handle: "api" })).toThrow(RangeError);
    expect(() =>
      buildOpenBadgeAssertion({ ...base, certificate: { ...certificate, id: "bad" } })
    ).toThrow(RangeError);
    expect(() =>
      buildOpenBadgeAssertion({
        ...base,
        certificate: { ...certificate, issuedAt: "not-a-date" },
      })
    ).toThrow(RangeError);
    expect(() => buildOpenBadgeAssertion({ ...base, recipientEmail: " " })).toThrow(RangeError);
    expect(() =>
      buildOpenBadgeAssertion({ ...base, certificate: { ...certificate, title: " " } })
    ).toThrow(RangeError);
  });
});
