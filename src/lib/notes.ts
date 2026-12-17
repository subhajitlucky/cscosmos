import { domains } from "@/data/domains";
import { topics, type Topic } from "@/data/topics";
import { NOTES_EVENT, NOTES_STORAGE_KEY } from "./local-learning";

export { NOTES_EVENT, NOTES_STORAGE_KEY };

export const MAX_RELATED_NOTES = 4;
export const NOTE_SNIPPET_LENGTH = 160;
export const NOTES_EXPORT_APP = "cscosmos";
export const NOTES_EXPORT_VERSION = 1;

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const MIN_MENTION_ALIAS_LENGTH = 3;

export interface TopicNoteEntry {
  slug: string;
  text: string;
  title: string;
  domain: string;
  domainName: string;
  canonicalPath: string;
  tags: string[];
  knownTopic: boolean;
  wordCount: number;
}

export interface NoteTagSummary {
  tag: string;
  count: number;
}

export interface NotesStats {
  noteCount: number;
  topicCount: number;
  tagCount: number;
  wordCount: number;
}

export interface NotesFilter {
  query?: string;
  tag?: string | null;
}

export interface NotesExport {
  app: typeof NOTES_EXPORT_APP;
  version: typeof NOTES_EXPORT_VERSION;
  exportedAt: string;
  notes: Record<string, string>;
}

const TOPIC_BY_SLUG = new Map<string, Topic>(topics.map((topic) => [topic.slug, topic]));
const DOMAIN_NAMES = new Map<string, string>(
  domains.map((domain) => [domain.domainKey, domain.name]),
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/** Keep only safe string-valued slug→note pairs from an untrusted object. */
export function parseNotesRecord(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {};
  const notes: Record<string, string> = {};
  for (const [slug, text] of Object.entries(value)) {
    if (!slug || FORBIDDEN_KEYS.has(slug)) continue;
    if (typeof text !== "string") continue;
    notes[slug] = text;
  }
  return notes;
}

/** Safely parse the localStorage notes payload (or any JSON string). */
export function parseNotes(raw: string | null | undefined): Record<string, string> {
  if (!raw || typeof raw !== "string") return {};
  try {
    return parseNotesRecord(JSON.parse(raw) as unknown);
  } catch {
    return {};
  }
}

export function humanizeSlug(slug: string): string {
  const words = slug
    .split(/[-_/\s]+/)
    .map((word) => word.trim())
    .filter(Boolean);
  if (words.length === 0) return slug;
  return words
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(" ");
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

const TAG_PATTERN = /(?:^|\s)#([\p{L}\p{N}][\p{L}\p{N}_/-]*)/gu;

/** Extract unique lowercase `#tags` from note text (markdown headings are ignored). */
export function extractTags(text: string): string[] {
  if (typeof text !== "string" || !text) return [];
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const match of text.matchAll(TAG_PATTERN)) {
    const tag = (match[1] ?? "").replace(/[-/]+$/g, "").toLowerCase();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
  }
  return tags;
}

export function deriveNoteEntries(
  notes: Record<string, string>,
  registry: readonly Topic[] = topics,
): TopicNoteEntry[] {
  const bySlug = new Map<string, Topic>(
    registry === topics ? TOPIC_BY_SLUG : registry.map((topic) => [topic.slug, topic]),
  );
  const entries: TopicNoteEntry[] = [];

  for (const [slug, text] of Object.entries(notes)) {
    if (typeof text !== "string" || !text.trim()) continue;
    const topic = bySlug.get(slug);
    const domain = topic?.domain ?? "other";
    entries.push({
      slug,
      text,
      title: topic?.name ?? humanizeSlug(slug),
      domain,
      domainName: DOMAIN_NAMES.get(domain) ?? "General",
      canonicalPath: topic?.canonicalPath ?? "/topics",
      tags: extractTags(text),
      knownTopic: Boolean(topic),
      wordCount: countWords(text),
    });
  }

  return entries.sort((a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }));
}

function normalizeTag(tag: string | null | undefined): string | null {
  if (!tag) return null;
  const normalized = tag.trim().replace(/^#+/, "").toLowerCase();
  return normalized || null;
}

function tokenizeQuery(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Case-insensitive full-text search across title, note text, tags, and domain.
 * Every whitespace-separated token must match. Results are ranked by where
 * tokens match (title > tag > body) with a stable title tiebreak.
 */
export function searchNoteEntries(
  entries: readonly TopicNoteEntry[],
  query: string,
): TopicNoteEntry[] {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return [...entries];

  const scored: { entry: TopicNoteEntry; score: number }[] = [];
  for (const entry of entries) {
    const title = entry.title.toLowerCase();
    const domain = `${entry.domain} ${entry.domainName}`.toLowerCase();
    const tags = entry.tags.map((tag) => tag.toLowerCase());
    const body = entry.text.toLowerCase();

    let score = 0;
    let matchesAll = true;
    for (const token of tokens) {
      const bare = token.replace(/^#+/, "") || token;
      const inTitle = title.includes(bare);
      const inTags = tags.some((tag) => tag === bare || tag.includes(bare));
      const inBody = body.includes(bare) || body.includes(token);
      const inDomain = domain.includes(bare);
      if (!inTitle && !inTags && !inBody && !inDomain) {
        matchesAll = false;
        break;
      }
      if (inTitle) score += 10;
      if (inTags) score += 5;
      if (inDomain) score += 2;
      score += 1;
    }
    if (matchesAll) scored.push({ entry, score });
  }

  return scored
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.entry.title.localeCompare(b.entry.title, "en", { sensitivity: "base" }),
    )
    .map((item) => item.entry);
}

export function filterNoteEntries(
  entries: readonly TopicNoteEntry[],
  filter: NotesFilter = {},
): TopicNoteEntry[] {
  const tag = normalizeTag(filter.tag);
  const scoped = tag
    ? entries.filter((entry) => entry.tags.some((entryTag) => entryTag.toLowerCase() === tag))
    : [...entries];
  const query = filter.query?.trim() ?? "";
  return query ? searchNoteEntries(scoped, query) : scoped;
}

export function collectTags(entries: readonly TopicNoteEntry[]): NoteTagSummary[] {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    for (const tag of entry.tags) {
      const normalized = tag.toLowerCase();
      counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function getNotesStats(entries: readonly TopicNoteEntry[]): NotesStats {
  return {
    noteCount: entries.length,
    topicCount: new Set(entries.map((entry) => entry.slug)).size,
    tagCount: collectTags(entries).length,
    wordCount: entries.reduce((total, entry) => total + entry.wordCount, 0),
  };
}

export function formatNoteSnippet(
  text: string,
  maxLength: number = NOTE_SNIPPET_LENGTH,
): string {
  const collapsed = text.replace(/\s+/g, " ").trim();
  if (maxLength <= 0) return "";
  if (collapsed.length <= maxLength) return collapsed;
  return `${collapsed.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

function buildMentionAliases(entry: TopicNoteEntry): string[] {
  const aliases = new Set<string>();
  const slug = entry.slug.trim().toLowerCase();
  if (slug.length >= MIN_MENTION_ALIAS_LENGTH) aliases.add(slug);
  const title = entry.title.trim();
  if (title.length >= MIN_MENTION_ALIAS_LENGTH) aliases.add(title.toLowerCase());
  const shortTitle = title.split(" (")[0]?.trim() ?? "";
  if (shortTitle.length >= MIN_MENTION_ALIAS_LENGTH) aliases.add(shortTitle.toLowerCase());
  return [...aliases];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const mentionRegexCache = new Map<string, RegExp>();

function aliasPattern(alias: string): RegExp {
  let pattern = mentionRegexCache.get(alias);
  if (!pattern) {
    pattern = new RegExp(
      `(?:^|[^\\p{L}\\p{N}_])${escapeRegExp(alias)}(?=$|[^\\p{L}\\p{N}_])`,
      "iu",
    );
    mentionRegexCache.set(alias, pattern);
  }
  return pattern;
}

export function mentionsEntry(text: string, entry: TopicNoteEntry): boolean {
  if (!text) return false;
  return buildMentionAliases(entry).some((alias) => aliasPattern(alias).test(text));
}

/**
 * Lightweight related notes: an entry is related when its text mentions another
 * entry's topic slug/title, or when another note mentions this entry (backlinks).
 */
export function findRelatedEntries(
  entry: TopicNoteEntry,
  entries: readonly TopicNoteEntry[],
  limit: number = MAX_RELATED_NOTES,
): TopicNoteEntry[] {
  if (limit <= 0) return [];
  const related: TopicNoteEntry[] = [];
  for (const other of entries) {
    if (other.slug === entry.slug) continue;
    if (mentionsEntry(entry.text, other) || mentionsEntry(other.text, entry)) {
      related.push(other);
      if (related.length >= limit) break;
    }
  }
  return related;
}

export function buildNotesExport(
  notes: Record<string, string>,
  now: Date = new Date(),
): NotesExport {
  const safeNotes: Record<string, string> = {};
  for (const [slug, text] of Object.entries(parseNotesRecord(notes))) {
    safeNotes[slug] = text;
  }
  return {
    app: NOTES_EXPORT_APP,
    version: NOTES_EXPORT_VERSION,
    exportedAt: now.toISOString(),
    notes: safeNotes,
  };
}
