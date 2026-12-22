import { domains, type DomainKey } from "@/data/domains";
import { topics, type Topic } from "@/data/topics";
import { renderQrSvg, type QrSvgOptions } from "./qr";

/**
 * Public Skill Portfolio — pure, SSR-safe helpers.
 *
 * Kept free of Node-only imports so validation, projection and URL helpers can
 * be shared by API routes, server components and the client editor.
 */

/* -------------------------------------------------------------------------- */
/*  Constants & types                                                         */
/* -------------------------------------------------------------------------- */

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

export const HANDLE_MIN_LENGTH = 3;
export const HANDLE_MAX_LENGTH = 30;
export const DISPLAY_NAME_MIN_LENGTH = 2;
export const DISPLAY_NAME_MAX_LENGTH = 80;
export const HEADLINE_MAX_LENGTH = 120;
export const BIO_MAX_LENGTH = 600;
export const NOTES_SNIPPET_MAX_LENGTH = 1200;
export const MAX_FEATURED_CERTIFICATES = 6;
export const MAX_REPORT_LINKS = 3;
export const REPORT_LINK_TITLE_MAX_LENGTH = 80;
export const REPORT_LINK_SCORE_MAX_LENGTH = 40;
export const REPORT_LINK_TRACK_MAX_LENGTH = 60;
export const REPORT_LINK_DATE_MAX_LENGTH = 40;
export const MAX_REPORT_SHARE_TOKEN_LENGTH = 18_000;
export const MAX_REPORT_SHARE_URL_LENGTH =
  "/mock-interview/studio/report#r=".length + MAX_REPORT_SHARE_TOKEN_LENGTH;
export const MAX_REPORT_EXTERNAL_URL_LENGTH = 2048;
export const MAX_REPORT_LINKS_TOTAL_LENGTH = 48_000;
export const MAX_MASTERY_TOP_TOPICS = 8;

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Handles that collide with app routes, reserved paths, or role names. */
export const RESERVED_HANDLES: ReadonlySet<string> = new Set([
  "_next",
  "about",
  "accessibility",
  "account",
  "admin",
  "api",
  "assessments",
  "assets",
  "auth",
  "billing",
  "blog",
  "bookmarks",
  "careers",
  "cdn",
  "certificate",
  "certificates",
  "changelog",
  "contact",
  "cscosmos",
  "developers",
  "docs",
  "embed",
  "exercises",
  "favicon",
  "fonts",
  "help",
  "icon",
  "images",
  "img",
  "interview",
  "learn",
  "leaderboard",
  "login",
  "logout",
  "mail",
  "manifest",
  "mastery",
  "mock-interview",
  "new",
  "notes",
  "null",
  "offline",
  "og",
  "portfolio",
  "pricing",
  "privacy",
  "progress",
  "public",
  "review",
  "roadmap",
  "robots",
  "root",
  "security",
  "settings",
  "signin",
  "signout",
  "signup",
  "sitemap",
  "static",
  "status",
  "support",
  "system",
  "terms",
  "topics",
  "tutor",
  "u",
  "undefined",
  "verify",
  "workspaces",
  "www",
  // Absorbed engine and curriculum routes.
  "aicosmos",
  "aimathviz",
  "apiviz",
  "arrayviz",
  "authviz",
  "blockchainviz",
  "browseruniverse",
  "c-programming",
  "cloudcosmos",
  "computer-architecture",
  "consensusviz",
  "crossplatformviz",
  "cryptviz",
  "css-cosmos",
  "dbms",
  "digital-logic",
  "dockercosmos",
  "evminternals",
  "fastapicosmos",
  "fundamentals-of-it",
  "gitcosmos",
  "golangviz",
  "html-cosmos",
  "jsviz",
  "k8scosmos",
  "lldcosmos",
  "loadbalancing",
  "memory-allocators",
  "merkletreeviz",
  "microservicesviz",
  "ml-ai-engineering",
  "mongocosmos",
  "mqviz",
  "nextjscosmos",
  "nodecosmos",
  "operating-systems",
  "patriciatrie",
  "program-cosmos",
  "ptopblockchain",
  "reactcosmos",
  "redisviz",
  "rustviz",
  "solidityviz",
  "sqlcosmos",
  "stringalgoviz",
  "sveltecosmos",
  "synccosmos",
  "systemdesignviz",
  "tailwindcosmos",
  "tsviz",
  "vuecosmos",
  "wasmcosmos",
  "webprotocols",
  "websecurity",
  "xrcosmos",
]);

export interface PortfolioReportLink {
  title: string;
  url: string;
  score?: string;
  track?: string;
  date?: string;
}

export interface PortfolioSettings {
  handle: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  showMastery: boolean;
  showCertificates: boolean;
  showReports: boolean;
  showNotes: boolean;
  featuredCertificateIds: string[];
  reportLinks: PortfolioReportLink[];
  notesSnippet: string | null;
}

/** Snake-case row shape returned by cscosmos_portfolios. */
export interface PortfolioRow {
  user_id?: string | number;
  handle: string;
  display_name: string;
  headline: string | null;
  bio: string | null;
  show_mastery: boolean;
  show_certificates: boolean;
  show_reports: boolean;
  show_notes: boolean;
  featured_certificate_ids: string[] | null;
  report_links: unknown;
  notes_snippet: string | null;
  created_at?: Date | string | null;
  updated_at?: Date | string | null;
}

export interface PortfolioCertificateRow {
  id: string;
  title: string;
  completed_count: number | string | null;
  issued_at: Date | string;
  certificate_type?: string | null;
  score?: number | string | null;
  max_score?: number | string | null;
  assessment_slug?: string | null;
}

export type PortfolioCertificateType = "completion" | "assessment";

export interface NormalizedCertificate {
  id: string;
  title: string;
  certificateType: PortfolioCertificateType;
  completedCount: number;
  issuedAt: string;
  score: number | null;
  maxScore: number | null;
  scorePercent: number | null;
  assessmentSlug: string | null;
}

export interface ProjectionCertificate extends NormalizedCertificate {
  verifyUrl: string;
  certificateUrl: string;
  /** Hosted Open Badge assertion URL (relative, no-store JSON). */
  badgeUrl: string;
}

export interface MasteryDomainBreakdown {
  domainKey: DomainKey;
  name: string;
  color: string;
  completed: number;
  total: number;
  percent: number;
}

export interface MasteryTopTopic {
  slug: string;
  name: string;
  domain: DomainKey;
  domainName: string;
  canonicalPath: string;
}

export interface MasterySnapshot {
  completedCount: number;
  totalTopics: number;
  percent: number;
  domains: MasteryDomainBreakdown[];
  topTopics: MasteryTopTopic[];
}

export interface PortfolioVisibility {
  mastery: boolean;
  certificates: boolean;
  reports: boolean;
  notes: boolean;
}

export interface PublicPortfolio {
  handle: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  publicPath: string;
  publicUrl: string;
  visibility: PortfolioVisibility;
  certificates: ProjectionCertificate[];
  mastery: MasterySnapshot | null;
  reports: PortfolioReportLink[];
  notesSnippet: string | null;
  updatedAt: string | null;
}

export interface BuildPortfolioProjectionInput {
  row: PortfolioRow;
  certificates?: readonly PortfolioCertificateRow[];
  completedSlugs?: readonly string[];
  registry?: readonly Topic[];
  origin?: string;
}

/* -------------------------------------------------------------------------- */
/*  Handle normalization & validation                                         */
/* -------------------------------------------------------------------------- */

export function normalizeHandle(raw: unknown): string {
  return typeof raw === "string" ? raw.trim().toLowerCase() : "";
}

export function validateHandle(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: "Handle is required." };
  }
  const handle = normalizeHandle(raw);
  if (!handle) {
    return { ok: false, error: "Handle is required." };
  }
  if (handle.length < HANDLE_MIN_LENGTH) {
    return { ok: false, error: `Handle must be at least ${HANDLE_MIN_LENGTH} characters.` };
  }
  if (handle.length > HANDLE_MAX_LENGTH) {
    return { ok: false, error: `Handle must be ${HANDLE_MAX_LENGTH} characters or fewer.` };
  }
  if (!/^[a-z0-9-]+$/.test(handle)) {
    return {
      ok: false,
      error: "Handle can only use lowercase letters, numbers, and hyphens.",
    };
  }
  if (handle.startsWith("-") || handle.endsWith("-")) {
    return { ok: false, error: "Handle cannot start or end with a hyphen." };
  }
  if (RESERVED_HANDLES.has(handle)) {
    return { ok: false, error: "That handle is reserved. Try another one." };
  }
  return { ok: true, value: handle };
}

/* -------------------------------------------------------------------------- */
/*  Text field validation                                                     */
/* -------------------------------------------------------------------------- */

function hasDisallowedControlChars(value: string, allowMultiline: boolean): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code === 0x7f) return true;
    if (code < 0x20) {
      if (allowMultiline && (code === 0x0a || code === 0x09)) continue;
      return true;
    }
  }
  return false;
}

function normalizeMultiline(raw: string): string {
  return raw.replace(/\r\n?/g, "\n").trim();
}

function validateRequiredLine(
  raw: unknown,
  label: string,
  min: number,
  max: number
): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: `${label} must be text.` };
  }
  const value = raw.trim();
  if (hasDisallowedControlChars(value, false)) {
    return { ok: false, error: `${label} must be a single line without control characters.` };
  }
  if (value.length < min) {
    return { ok: false, error: `${label} must be at least ${min} characters.` };
  }
  if (value.length > max) {
    return { ok: false, error: `${label} must be ${max} characters or fewer.` };
  }
  return { ok: true, value };
}

function validateOptionalLine(
  raw: unknown,
  label: string,
  max: number
): ValidationResult<string | null> {
  if (raw === undefined || raw === null) return { ok: true, value: null };
  if (typeof raw !== "string") {
    return { ok: false, error: `${label} must be text.` };
  }
  const value = raw.trim();
  if (!value) return { ok: true, value: null };
  if (hasDisallowedControlChars(value, false)) {
    return { ok: false, error: `${label} must be a single line without control characters.` };
  }
  if (value.length > max) {
    return { ok: false, error: `${label} must be ${max} characters or fewer.` };
  }
  return { ok: true, value };
}

function validateOptionalMultiline(
  raw: unknown,
  label: string,
  max: number
): ValidationResult<string | null> {
  if (raw === undefined || raw === null) return { ok: true, value: null };
  if (typeof raw !== "string") {
    return { ok: false, error: `${label} must be text.` };
  }
  const value = normalizeMultiline(raw);
  if (!value) return { ok: true, value: null };
  if (hasDisallowedControlChars(value, true)) {
    return { ok: false, error: `${label} contains unsupported control characters.` };
  }
  if (value.length > max) {
    return { ok: false, error: `${label} must be ${max} characters or fewer.` };
  }
  return { ok: true, value };
}

export function validateDisplayName(raw: unknown): ValidationResult<string> {
  return validateRequiredLine(
    raw,
    "Display name",
    DISPLAY_NAME_MIN_LENGTH,
    DISPLAY_NAME_MAX_LENGTH
  );
}

export function validateHeadline(raw: unknown): ValidationResult<string | null> {
  return validateOptionalLine(raw, "Headline", HEADLINE_MAX_LENGTH);
}

export function validateBio(raw: unknown): ValidationResult<string | null> {
  return validateOptionalMultiline(raw, "Bio", BIO_MAX_LENGTH);
}

export function validateNotesSnippet(raw: unknown): ValidationResult<string | null> {
  return validateOptionalMultiline(raw, "Notes excerpt", NOTES_SNIPPET_MAX_LENGTH);
}

/* -------------------------------------------------------------------------- */
/*  Featured certificate IDs                                                  */
/* -------------------------------------------------------------------------- */

function normalizeFeaturedIds(raw: unknown): ValidationResult<string[]> {
  if (raw === undefined || raw === null) return { ok: true, value: [] };
  if (!Array.isArray(raw)) {
    return { ok: false, error: "Featured certificates must be a list of certificate IDs." };
  }
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") {
      return { ok: false, error: "Featured certificates must be valid certificate IDs." };
    }
    const normalized = item.trim().toLowerCase();
    if (!UUID_PATTERN.test(normalized)) {
      return { ok: false, error: "Featured certificates must be valid certificate IDs." };
    }
    if (!seen.has(normalized)) {
      seen.add(normalized);
      ids.push(normalized);
    }
  }
  if (ids.length > MAX_FEATURED_CERTIFICATES) {
    return {
      ok: false,
      error: `Choose up to ${MAX_FEATURED_CERTIFICATES} featured certificates.`,
    };
  }
  return { ok: true, value: ids };
}

export function validateFeaturedCertificateIds(raw: unknown): ValidationResult<string[]> {
  return normalizeFeaturedIds(raw);
}

/** Silently keeps valid, deduped IDs from stored data (max 6). */
export function sanitizeFeaturedCertificateIds(raw: unknown): string[] {
  let value = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value) as unknown;
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const normalized = item.trim().toLowerCase();
    if (!UUID_PATTERN.test(normalized) || seen.has(normalized)) continue;
    seen.add(normalized);
    ids.push(normalized);
    if (ids.length >= MAX_FEATURED_CERTIFICATES) break;
  }
  return ids;
}

/* -------------------------------------------------------------------------- */
/*  Report links                                                              */
/* -------------------------------------------------------------------------- */

const REPORT_SHARE_URL_REGEX = /^\/mock-interview\/studio\/report#r=([A-Za-z0-9_-]+)$/;

function hasWhitespaceOrControlChars(value: string): boolean {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (code <= 0x20 || (code >= 0x7f && code <= 0x9f)) return true;
    if (/\s/.test(character)) return true;
  }
  return false;
}

export function validateReportLinkUrl(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: "Report URL is required." };
  }
  const value = raw.trim();
  if (!value) {
    return { ok: false, error: "Report URL is required." };
  }
  if (hasWhitespaceOrControlChars(value)) {
    return { ok: false, error: "Report URL cannot contain spaces or control characters." };
  }
  if (value.length > MAX_REPORT_SHARE_URL_LENGTH) {
    return {
      ok: false,
      error: `Report URL must be ${MAX_REPORT_SHARE_URL_LENGTH} characters or fewer.`,
    };
  }

  if (value.startsWith("/")) {
    const match = REPORT_SHARE_URL_REGEX.exec(value);
    if (!match) {
      return {
        ok: false,
        error:
          "Relative report URLs must be Mock Interview Studio share links (/mock-interview/studio/report#r=…).",
      };
    }
    const token = match[1] ?? "";
    if (token.length > MAX_REPORT_SHARE_TOKEN_LENGTH || token.length % 4 === 1) {
      return { ok: false, error: "Report share link is not a valid encoded report." };
    }
    return { ok: true, value };
  }

  if (!/^https:\/\//i.test(value)) {
    return {
      ok: false,
      error: "Report URLs must be Mock Interview Studio share links or https:// URLs.",
    };
  }
  if (value.length > MAX_REPORT_EXTERNAL_URL_LENGTH) {
    return {
      ok: false,
      error: `External report URLs must be ${MAX_REPORT_EXTERNAL_URL_LENGTH} characters or fewer.`,
    };
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, error: "Report URL is not a valid https:// URL." };
  }
  if (parsed.protocol !== "https:") {
    return { ok: false, error: "Only https:// report URLs are allowed." };
  }
  if (!parsed.hostname) {
    return { ok: false, error: "Report URL must include a hostname." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "Report URLs cannot include a username or password." };
  }
  return { ok: true, value: parsed.href };
}

export function validateReportLink(raw: unknown): ValidationResult<PortfolioReportLink> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Report link must be an object." };
  }
  const record = raw as Record<string, unknown>;
  const rawTitle =
    record.title !== undefined && record.title !== null ? record.title : record.label;
  const titleResult = validateRequiredLine(rawTitle, "Report title", 1, REPORT_LINK_TITLE_MAX_LENGTH);
  if (!titleResult.ok) return titleResult;

  const urlResult = validateReportLinkUrl(record.url);
  if (!urlResult.ok) return urlResult;

  const scoreResult = validateOptionalLine(
    record.score,
    "Report score",
    REPORT_LINK_SCORE_MAX_LENGTH
  );
  if (!scoreResult.ok) return scoreResult;
  const trackResult = validateOptionalLine(
    record.track,
    "Report track",
    REPORT_LINK_TRACK_MAX_LENGTH
  );
  if (!trackResult.ok) return trackResult;
  const dateResult = validateOptionalLine(record.date, "Report date", REPORT_LINK_DATE_MAX_LENGTH);
  if (!dateResult.ok) return dateResult;

  const value: PortfolioReportLink = { title: titleResult.value, url: urlResult.value };
  if (scoreResult.value) value.score = scoreResult.value;
  if (trackResult.value) value.track = trackResult.value;
  if (dateResult.value) value.date = dateResult.value;
  return { ok: true, value };
}

export function validateReportLinks(raw: unknown): ValidationResult<PortfolioReportLink[]> {
  if (raw === undefined || raw === null) return { ok: true, value: [] };
  if (!Array.isArray(raw)) {
    return { ok: false, error: "Report links must be a list." };
  }
  if (raw.length > MAX_REPORT_LINKS) {
    return { ok: false, error: `Add up to ${MAX_REPORT_LINKS} report links.` };
  }
  const links: PortfolioReportLink[] = [];
  for (let index = 0; index < raw.length; index += 1) {
    const result = validateReportLink(raw[index]);
    if (!result.ok) {
      return { ok: false, error: `Report link ${index + 1}: ${result.error}` };
    }
    links.push(result.value);
  }
  if (JSON.stringify(links).length > MAX_REPORT_LINKS_TOTAL_LENGTH) {
    return {
      ok: false,
      error: "Report links are too large in total. Remove or shorten a link and try again.",
    };
  }
  return { ok: true, value: links };
}

/** Drops malformed stored report links instead of throwing; preserves order. */
export function sanitizeReportLinks(raw: unknown): PortfolioReportLink[] {
  let value = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value) as unknown;
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];
  const links: PortfolioReportLink[] = [];
  for (const item of value) {
    const result = validateReportLink(item);
    if (!result.ok) continue;
    if (links.some((existing) => existing.url === result.value.url)) continue;
    const candidate = [...links, result.value];
    if (JSON.stringify(candidate).length > MAX_REPORT_LINKS_TOTAL_LENGTH) break;
    links.push(result.value);
    if (links.length >= MAX_REPORT_LINKS) break;
  }
  return links;
}

/* -------------------------------------------------------------------------- */
/*  Full settings validation & row mapping                                    */
/* -------------------------------------------------------------------------- */

function validateVisibilityFlag(
  raw: unknown,
  label: string,
  fallback: boolean
): ValidationResult<boolean> {
  if (raw === undefined || raw === null) return { ok: true, value: fallback };
  if (typeof raw !== "boolean") {
    return { ok: false, error: `${label} must be true or false.` };
  }
  return { ok: true, value: raw };
}

export function validatePortfolioInput(raw: unknown): ValidationResult<PortfolioSettings> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Invalid portfolio settings." };
  }
  const record = raw as Record<string, unknown>;

  const handleResult = validateHandle(record.handle);
  if (!handleResult.ok) return handleResult;

  const displayNameResult = validateDisplayName(record.displayName);
  if (!displayNameResult.ok) return displayNameResult;

  const headlineResult = validateHeadline(record.headline);
  if (!headlineResult.ok) return headlineResult;

  const bioResult = validateBio(record.bio);
  if (!bioResult.ok) return bioResult;

  const notesResult = validateNotesSnippet(record.notesSnippet);
  if (!notesResult.ok) return notesResult;

  const featuredResult = validateFeaturedCertificateIds(record.featuredCertificateIds);
  if (!featuredResult.ok) return featuredResult;

  const reportLinksResult = validateReportLinks(record.reportLinks);
  if (!reportLinksResult.ok) return reportLinksResult;

  const masteryResult = validateVisibilityFlag(record.showMastery, "Show mastery", true);
  if (!masteryResult.ok) return masteryResult;
  const certificatesResult = validateVisibilityFlag(
    record.showCertificates,
    "Show certificates",
    true
  );
  if (!certificatesResult.ok) return certificatesResult;
  const reportsResult = validateVisibilityFlag(record.showReports, "Show reports", true);
  if (!reportsResult.ok) return reportsResult;
  const notesVisibilityResult = validateVisibilityFlag(record.showNotes, "Show notes", false);
  if (!notesVisibilityResult.ok) return notesVisibilityResult;

  return {
    ok: true,
    value: {
      handle: handleResult.value,
      displayName: displayNameResult.value,
      headline: headlineResult.value,
      bio: bioResult.value,
      showMastery: masteryResult.value,
      showCertificates: certificatesResult.value,
      showReports: reportsResult.value,
      showNotes: notesVisibilityResult.value,
      featuredCertificateIds: featuredResult.value,
      reportLinks: reportLinksResult.value,
      notesSnippet: notesResult.value,
    },
  };
}

function trimOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function multilineOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = normalizeMultiline(value);
  return normalized ? normalized : null;
}

export function rowToPortfolioSettings(row: PortfolioRow): PortfolioSettings {
  return {
    handle: normalizeHandle(row.handle),
    displayName: typeof row.display_name === "string" ? row.display_name.trim() : "",
    headline: trimOrNull(row.headline),
    bio: multilineOrNull(row.bio),
    showMastery: typeof row.show_mastery === "boolean" ? row.show_mastery : true,
    showCertificates: typeof row.show_certificates === "boolean" ? row.show_certificates : true,
    showReports: typeof row.show_reports === "boolean" ? row.show_reports : true,
    showNotes: typeof row.show_notes === "boolean" ? row.show_notes : false,
    featuredCertificateIds: sanitizeFeaturedCertificateIds(row.featured_certificate_ids),
    reportLinks: sanitizeReportLinks(row.report_links),
    notesSnippet: multilineOrNull(row.notes_snippet),
  };
}

/* -------------------------------------------------------------------------- */
/*  Certificate normalization                                                 */
/* -------------------------------------------------------------------------- */

function parseOptionalInteger(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0) return null;
  return parsed;
}

export function normalizeCertificateRow(
  row: PortfolioCertificateRow
): NormalizedCertificate | null {
  if (!row || typeof row !== "object") return null;
  const id = typeof row.id === "string" ? row.id.trim().toLowerCase() : "";
  if (!UUID_PATTERN.test(id)) return null;

  const title = typeof row.title === "string" ? row.title.trim() : "";
  if (!title) return null;

  const issued = row.issued_at instanceof Date ? row.issued_at : new Date(row.issued_at);
  if (Number.isNaN(issued.getTime())) return null;

  const completedRaw =
    typeof row.completed_count === "number"
      ? row.completed_count
      : typeof row.completed_count === "string" && row.completed_count.trim() !== ""
        ? Number(row.completed_count)
        : Number.NaN;
  if (!Number.isFinite(completedRaw) || completedRaw < 0) return null;
  const completedCount = Math.trunc(completedRaw);

  const certificateType: PortfolioCertificateType =
    row.certificate_type === "assessment" ? "assessment" : "completion";
  const score = certificateType === "assessment" ? parseOptionalInteger(row.score) : null;
  const maxScore = certificateType === "assessment" ? parseOptionalInteger(row.max_score) : null;
  const scorePercent =
    score !== null && maxScore !== null && maxScore > 0
      ? Math.round((score / maxScore) * 100)
      : null;
  const assessmentSlug =
    certificateType === "assessment" &&
    typeof row.assessment_slug === "string" &&
    row.assessment_slug.trim().length > 0
      ? row.assessment_slug.trim()
      : null;

  return {
    id,
    title,
    certificateType,
    completedCount,
    issuedAt: issued.toISOString(),
    score,
    maxScore,
    scorePercent,
    assessmentSlug,
  };
}

/* -------------------------------------------------------------------------- */
/*  Public URL, badge & QR helpers                                            */
/* -------------------------------------------------------------------------- */

export function normalizeOrigin(origin: string | null | undefined): string {
  if (typeof origin !== "string") return "";
  return origin.trim().replace(/\/+$/g, "");
}

export function buildPortfolioPublicPath(handle: string): string {
  return `/u/${encodeURIComponent(normalizeHandle(handle))}`;
}

export function buildPortfolioPublicUrl(origin: string | null | undefined, handle: string): string {
  const base = normalizeOrigin(origin);
  return `${base}${buildPortfolioPublicPath(handle)}`;
}

export function buildBadgeAssertionPath(handle: string, certificateId: string): string {
  const normalizedId = typeof certificateId === "string" ? certificateId.trim().toLowerCase() : "";
  return `/api/portfolio/${encodeURIComponent(normalizeHandle(handle))}/badge/${encodeURIComponent(
    normalizedId
  )}`;
}

export function buildBadgeAssertionUrl(
  origin: string | null | undefined,
  handle: string,
  certificateId: string
): string {
  const base = normalizeOrigin(origin);
  return `${base}${buildBadgeAssertionPath(handle, certificateId)}`;
}

/** Render the QR code SVG for a portfolio's public URL. */
export function buildPortfolioQrSvg(publicUrl: string, options: QrSvgOptions = {}): string {
  return renderQrSvg(publicUrl, {
    title: "QR code for CSCosmos skill portfolio",
    ...options,
  });
}

/* -------------------------------------------------------------------------- */
/*  Mastery snapshot                                                          */
/* -------------------------------------------------------------------------- */

export function buildMasterySnapshot(
  completedSlugs: readonly string[] | null | undefined,
  registry: readonly Topic[] = topics
): MasterySnapshot {
  const uniqueTopics: Topic[] = [];
  const topicBySlug = new Map<string, Topic>();
  for (const topic of registry) {
    if (!topic || typeof topic.slug !== "string" || topicBySlug.has(topic.slug)) continue;
    topicBySlug.set(topic.slug, topic);
    uniqueTopics.push(topic);
  }

  const completedSet = new Set<string>();
  if (Array.isArray(completedSlugs)) {
    for (const slug of completedSlugs) {
      if (typeof slug === "string" && topicBySlug.has(slug)) completedSet.add(slug);
    }
  }

  const domainInfo = new Map<
    string,
    { domainKey: DomainKey; name: string; color: string; order: number }
  >();
  domains.forEach((domain, index) => {
    if (domainInfo.has(domain.domainKey)) return;
    domainInfo.set(domain.domainKey, {
      domainKey: domain.domainKey,
      name: domain.name,
      color: domain.color,
      order: index,
    });
  });

  const stats = new Map<string, { total: number; completed: number }>();
  const completedTopics: Topic[] = [];

  for (const topic of uniqueTopics) {
    if (!domainInfo.has(topic.domain)) {
      domainInfo.set(topic.domain, {
        domainKey: topic.domain,
        name: topic.domain,
        color: "bg-slate-500",
        order: domains.length + domainInfo.size,
      });
    }
    const current = stats.get(topic.domain) ?? { total: 0, completed: 0 };
    current.total += 1;
    if (completedSet.has(topic.slug)) {
      current.completed += 1;
      completedTopics.push(topic);
    }
    stats.set(topic.domain, current);
  }

  const domainBreakdown: MasteryDomainBreakdown[] = [...domainInfo.values()]
    .filter((info) => (stats.get(info.domainKey)?.total ?? 0) > 0)
    .sort((a, b) => a.order - b.order)
    .map((info) => {
      const stat = stats.get(info.domainKey) ?? { total: 0, completed: 0 };
      return {
        domainKey: info.domainKey,
        name: info.name,
        color: info.color,
        completed: stat.completed,
        total: stat.total,
        percent: stat.total > 0 ? Math.round((stat.completed / stat.total) * 100) : 0,
      };
    });

  const topTopics: MasteryTopTopic[] = completedTopics
    .slice(0, MAX_MASTERY_TOP_TOPICS)
    .map((topic) => ({
      slug: topic.slug,
      name: topic.name,
      domain: topic.domain,
      domainName: domainInfo.get(topic.domain)?.name ?? topic.domain,
      canonicalPath: topic.canonicalPath,
    }));

  const totalTopics = uniqueTopics.length;
  return {
    completedCount: completedSet.size,
    totalTopics,
    percent: totalTopics > 0 ? Math.round((completedSet.size / totalTopics) * 100) : 0,
    domains: domainBreakdown,
    topTopics,
  };
}

/* -------------------------------------------------------------------------- */
/*  Visibility projection                                                     */
/* -------------------------------------------------------------------------- */

function toIsoOrNull(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Apply visibility flags and compute the public portfolio payload. The result
 * never contains email addresses or user ids.
 */
export function buildPortfolioProjection(input: BuildPortfolioProjectionInput): PublicPortfolio {
  const settings = rowToPortfolioSettings(input.row);
  const base = normalizeOrigin(input.origin);
  const publicPath = buildPortfolioPublicPath(settings.handle);
  const publicUrl = `${base}${publicPath}`;

  const certificateById = new Map<string, NormalizedCertificate>();
  for (const certRow of input.certificates ?? []) {
    const normalized = normalizeCertificateRow(certRow);
    if (normalized && !certificateById.has(normalized.id)) {
      certificateById.set(normalized.id, normalized);
    }
  }

  const certificates: ProjectionCertificate[] = [];
  if (settings.showCertificates) {
    for (const id of settings.featuredCertificateIds) {
      const cert = certificateById.get(id);
      if (!cert) continue;
      certificates.push({
        ...cert,
        verifyUrl: `/verify/certificate/${encodeURIComponent(cert.id)}`,
        certificateUrl: `/certificate/${encodeURIComponent(cert.id)}`,
        badgeUrl: buildBadgeAssertionPath(settings.handle, cert.id),
      });
    }
  }

  const mastery = settings.showMastery
    ? buildMasterySnapshot(input.completedSlugs ?? [], input.registry ?? topics)
    : null;
  const reports = settings.showReports ? settings.reportLinks : [];
  const notesSnippet = settings.showNotes ? settings.notesSnippet : null;

  return {
    handle: settings.handle,
    displayName: settings.displayName,
    headline: settings.headline,
    bio: settings.bio,
    publicPath,
    publicUrl,
    visibility: {
      mastery: settings.showMastery,
      certificates: settings.showCertificates,
      reports: settings.showReports,
      notes: settings.showNotes,
    },
    certificates,
    mastery,
    reports,
    notesSnippet,
    updatedAt: toIsoOrNull(input.row.updated_at ?? null),
  };
}

/* -------------------------------------------------------------------------- */
/*  Open Badges 2.0 assertion                                                 */
/* -------------------------------------------------------------------------- */

export const OPEN_BADGES_CONTEXT = "https://w3id.org/openbadges/v2";

export interface OpenBadgeCertificate {
  id: string;
  title: string;
  certificateType: PortfolioCertificateType;
  completedCount: number;
  issuedAt: string;
  score: number | null;
  maxScore: number | null;
  assessmentSlug: string | null;
}

export interface OpenBadgeAssertionInput {
  origin: string;
  handle: string;
  certificate: OpenBadgeCertificate;
  recipientEmail: string;
}

export interface OpenBadgeAssertion {
  "@context": typeof OPEN_BADGES_CONTEXT;
  type: "Assertion";
  id: string;
  recipient: {
    type: "email";
    hashed: true;
    identity: string;
  };
  issuedOn: string;
  badge: {
    type: "BadgeClass";
    id: string;
    name: string;
    description: string;
    image: string;
    criteria: { id: string; narrative: string };
    issuer: { id: string; type: "Profile"; name: string; url: string };
  };
  evidence: Array<{ id: string; narrative: string }>;
  verification: { type: "hosted" };
}

function rotateRight(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** Pure synchronous SHA-256 over UTF-8 text, returned as lowercase hex. */
export function sha256Hex(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const bitLength = bytes.length * 8;
  const paddedLength = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLength);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 0x100000000), false);
  view.setUint32(paddedLength - 4, bitLength >>> 0, false);

  const hash = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 =
        (rotateRight(w[i - 15]!, 7) ^ rotateRight(w[i - 15]!, 18) ^ (w[i - 15]! >>> 3)) >>> 0;
      const s1 =
        (rotateRight(w[i - 2]!, 17) ^ rotateRight(w[i - 2]!, 19) ^ (w[i - 2]! >>> 10)) >>> 0;
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0;
    }

    let a = hash[0]!;
    let b = hash[1]!;
    let c = hash[2]!;
    let d = hash[3]!;
    let e = hash[4]!;
    let f = hash[5]!;
    let g = hash[6]!;
    let h = hash[7]!;

    for (let i = 0; i < 64; i += 1) {
      const s1 = (rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25)) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const temp1 = (h + s1 + ch + SHA256_K[i]! + w[i]!) >>> 0;
      const s0 = (rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (s0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    hash[0] = (hash[0]! + a) >>> 0;
    hash[1] = (hash[1]! + b) >>> 0;
    hash[2] = (hash[2]! + c) >>> 0;
    hash[3] = (hash[3]! + d) >>> 0;
    hash[4] = (hash[4]! + e) >>> 0;
    hash[5] = (hash[5]! + f) >>> 0;
    hash[6] = (hash[6]! + g) >>> 0;
    hash[7] = (hash[7]! + h) >>> 0;
  }

  let hex = "";
  for (let i = 0; i < hash.length; i += 1) {
    hex += hash[i]!.toString(16).padStart(8, "0");
  }
  return hex;
}

/** Open Badges 2.0 recipient identity: `sha256$<hex>` of the trimmed, lowercased email. */
export function hashRecipientEmail(email: string): string {
  if (typeof email !== "string" || email.trim() === "") {
    throw new RangeError("Recipient email is required.");
  }
  return `sha256$${sha256Hex(email.trim().toLowerCase())}`;
}

/**
 * Build an Open Badges 2.0 hosted assertion for a verified CSCosmos certificate.
 * The recipient email is only used to derive the hashed identity and never
 * appears in the returned object.
 */
export function buildOpenBadgeAssertion(input: OpenBadgeAssertionInput): OpenBadgeAssertion {
  const base = normalizeOrigin(input.origin);
  if (!base) {
    throw new RangeError("A public origin is required to build a badge assertion.");
  }
  let originUrl: URL;
  try {
    originUrl = new URL(base);
  } catch {
    throw new RangeError("A valid public origin is required to build a badge assertion.");
  }
  if (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") {
    throw new RangeError("Badge origin must use http or https.");
  }

  const handleResult = validateHandle(input.handle);
  if (!handleResult.ok) {
    throw new RangeError(handleResult.error);
  }
  const handle = handleResult.value;

  const certificate = input.certificate;
  if (!certificate || typeof certificate !== "object") {
    throw new RangeError("Certificate details are required.");
  }
  const certificateId =
    typeof certificate.id === "string" ? certificate.id.trim().toLowerCase() : "";
  if (!UUID_PATTERN.test(certificateId)) {
    throw new RangeError("Certificate ID must be a valid UUID.");
  }
  const issued = new Date(certificate.issuedAt);
  if (Number.isNaN(issued.getTime())) {
    throw new RangeError("Certificate issue date is invalid.");
  }
  const title = typeof certificate.title === "string" ? certificate.title.trim() : "";
  if (!title) {
    throw new RangeError("Certificate title is required.");
  }
  const recipientIdentity = hashRecipientEmail(input.recipientEmail);

  const assertionUrl = buildBadgeAssertionUrl(base, handle, certificateId);
  const verifyUrl = `${base}/verify/certificate/${certificateId}`;
  const isAssessment = certificate.certificateType === "assessment";

  let description: string;
  let criteriaNarrative: string;
  if (isAssessment) {
    const score = parseOptionalInteger(certificate.score);
    const maxScore = parseOptionalInteger(certificate.maxScore);
    const scoreText =
      score !== null && maxScore !== null && maxScore > 0
        ? ` with a recorded score of ${score}/${maxScore} (${Math.round((score / maxScore) * 100)}%)`
        : "";
    description = `Verified CSCosmos assessment credential for passing ${title}${scoreText}. Backed by the CSCosmos certificate registry; not a proctored exam.`;
    const assessmentSlug =
      typeof certificate.assessmentSlug === "string" && certificate.assessmentSlug.trim()
        ? certificate.assessmentSlug.trim()
        : title;
    criteriaNarrative = `Pass the timed CSCosmos ${assessmentSlug} assessment and earn a recorded assessment certificate.`;
  } else {
    const completedCount = parseOptionalInteger(certificate.completedCount);
    const countText =
      completedCount !== null
        ? ` for completing ${completedCount} curated computer science topics`
        : "";
    description = `CSCosmos learning certificate${countText}. Backed by the CSCosmos certificate registry; not a proctored exam.`;
    criteriaNarrative = `Complete ${
      completedCount !== null ? completedCount : "the required"
    } curated CSCosmos learning topics and claim a completion certificate.`;
  }

  return {
    "@context": OPEN_BADGES_CONTEXT,
    type: "Assertion",
    id: assertionUrl,
    recipient: {
      type: "email",
      hashed: true,
      identity: recipientIdentity,
    },
    issuedOn: issued.toISOString(),
    badge: {
      type: "BadgeClass",
      id: `${assertionUrl}#badge`,
      name: title,
      description,
      image: `${base}/icons/512.png`,
      criteria: {
        id: verifyUrl,
        narrative: criteriaNarrative,
      },
      issuer: {
        id: `${base}/`,
        type: "Profile",
        name: "CSCosmos",
        url: base,
      },
    },
    evidence: [
      {
        id: verifyUrl,
        narrative: "Verify this credential in the CSCosmos public registry.",
      },
    ],
    verification: { type: "hosted" },
  };
}
