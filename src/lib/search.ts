export const MAX_SEARCH_RESULTS = 10;
export const MAX_DESCRIPTION_LENGTH = 180;
export const MAX_KEYWORDS = 8;
export const MAX_KEYWORD_LENGTH = 48;

export type SearchItemKind =
  | 'topic'
  | 'module'
  | 'lesson'
  | 'concept'
  | 'problem'
  | 'interview';

export interface SearchItem {
  id: string;
  title: string;
  description: string;
  url: string;
  category: string;
  kind: SearchItemKind;
  keywords?: string[];
}

export const MAX_RECENT_SEARCHES = 6;

export type SearchScope =
  | 'all'
  | 'topics'
  | 'lessons'
  | 'problems'
  | 'interview';

const SEARCH_SCOPE_KINDS: Record<
  Exclude<SearchScope, 'all'>,
  readonly SearchItemKind[]
> = {
  topics: ['topic', 'module'],
  lessons: ['lesson', 'concept'],
  problems: ['problem'],
  interview: ['interview'],
};

/** Narrow the search index to the quick-filter scope before ranking. */
export function filterSearchItemsByScope(
  items: SearchItem[],
  scope: SearchScope,
): SearchItem[] {
  if (scope === 'all') return items;
  const allowedKinds = new Set<SearchItemKind>(SEARCH_SCOPE_KINDS[scope]);
  return items.filter((item) => allowedKinds.has(item.kind));
}

/** Validate and clean persisted recent searches: max 6, deduped, non-empty. */
export function normalizeRecentSearches(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string') continue;
    const query = compactWhitespace(entry);
    if (!query) continue;
    const key = query.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(query);
    if (normalized.length >= MAX_RECENT_SEARCHES) break;
  }
  return normalized;
}

/** Add a query to the front of the recent-search list, capped and deduped. */
export function addRecentSearch(
  recent: readonly string[],
  query: string,
): string[] {
  const existing = normalizeRecentSearches(recent);
  const normalizedQuery =
    typeof query === 'string' ? compactWhitespace(query) : '';
  if (!normalizedQuery) return existing;

  const key = normalizedQuery.toLowerCase();
  return [
    normalizedQuery,
    ...existing.filter((entry) => entry.toLowerCase() !== key),
  ].slice(0, MAX_RECENT_SEARCHES);
}

/** Private/utility routes that must never surface in public search results. */
const EXCLUDED_URL_PREFIXES = [
  '/api',
  '/embed',
  '/login',
  '/progress',
  '/bookmarks',
  '/review',
  '/certificate',
];

function compactWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function truncateText(value: string, maxLength: number): string {
  const compact = compactWhitespace(value);
  if (compact.length <= maxLength) return compact;
  if (maxLength <= 1) return compact.slice(0, maxLength);
  return `${compact.slice(0, maxLength - 1).trimEnd()}…`;
}

function isExcludedSearchUrl(url: string): boolean {
  if (!url.startsWith('/') || url.startsWith('//')) return true;
  const path = url.split(/[?#]/, 1)[0];
  return EXCLUDED_URL_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

function normalizeKeywords(keywords: string[] | undefined): string[] | undefined {
  if (!keywords?.length) return undefined;

  const seen = new Set<string>();
  const normalized: string[] = [];
  for (const keyword of keywords) {
    const value = truncateText(keyword, MAX_KEYWORD_LENGTH);
    if (!value) continue;
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(value);
    if (normalized.length >= MAX_KEYWORDS) break;
  }

  return normalized.length > 0 ? normalized : undefined;
}

/**
 * Normalize raw entries into the compact public search index:
 * - drops private/utility/external URLs
 * - dedupes by URL (first entry wins; callers control priority)
 * - caps descriptions at 180 characters and keeps keywords small
 */
export function buildSearchIndex(entries: SearchItem[]): SearchItem[] {
  const index: SearchItem[] = [];
  const seenUrls = new Set<string>();
  const seenIds = new Set<string>();

  for (const entry of entries) {
    const url = entry.url.trim();
    if (isExcludedSearchUrl(url)) continue;

    const title = compactWhitespace(entry.title);
    if (!title) continue;
    if (seenUrls.has(url)) continue;

    let id = compactWhitespace(entry.id) || url;
    if (seenIds.has(id)) {
      let suffix = 2;
      while (seenIds.has(`${id}:${suffix}`)) suffix += 1;
      id = `${id}:${suffix}`;
    }

    seenUrls.add(url);
    seenIds.add(id);

    const keywords = normalizeKeywords(entry.keywords);
    index.push({
      id,
      title,
      description: truncateText(entry.description, MAX_DESCRIPTION_LENGTH),
      url,
      category: compactWhitespace(entry.category),
      kind: entry.kind,
      ...(keywords ? { keywords } : {}),
    });
  }

  return index;
}

function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
}

const WORD_CHAR = /[a-z0-9]/;

function hasWordBoundaryMatch(text: string, token: string): boolean {
  let index = text.indexOf(token);
  while (index !== -1) {
    if (index === 0 || !WORD_CHAR.test(text[index - 1])) return true;
    index = text.indexOf(token, index + 1);
  }
  return false;
}

function fieldScore(text: string, token: string, base: number): number {
  if (!text) return 0;
  if (text === token) return base * 2.4;
  if (text.startsWith(token)) return base * 1.8;
  if (hasWordBoundaryMatch(text, token)) return base * 1.35;
  if (text.includes(token)) return base * 0.8;
  return 0;
}

interface NormalizedFields {
  title: string;
  description: string;
  category: string;
  keywords: string[];
}

function scoreToken(fields: NormalizedFields, token: string): number {
  const titleScore = fieldScore(fields.title, token, 50);
  const keywordScore = fields.keywords.reduce(
    (best, keyword) => Math.max(best, fieldScore(keyword, token, 28)),
    0,
  );
  const categoryScore = fieldScore(fields.category, token, 20);
  const descriptionScore = fieldScore(fields.description, token, 12);

  return titleScore + keywordScore + categoryScore + descriptionScore;
}

/**
 * Case-insensitive client-side search over the static index.
 *
 * Every query token must match at least one field (AND semantics). Matches in
 * the title are weighted above keywords, category, and description; whole-field
 * and word-boundary matches beat mid-word substrings. Ties preserve index
 * order, which callers use to keep active content ahead of coming-soon pages.
 */
export function searchItems(
  items: SearchItem[],
  query: string,
  limit: number = MAX_SEARCH_RESULTS,
): SearchItem[] {
  const cappedLimit = Number.isFinite(limit)
    ? Math.floor(limit)
    : MAX_SEARCH_RESULTS;
  if (cappedLimit <= 0 || items.length === 0) return [];

  const normalizedQuery = normalizeSearchText(query).trim();
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const phrase = tokens.join(' ');
  const ranked: { item: SearchItem; score: number; index: number }[] = [];

  items.forEach((item, index) => {
    const fields: NormalizedFields = {
      title: normalizeSearchText(item.title ?? ''),
      description: normalizeSearchText(item.description ?? ''),
      category: normalizeSearchText(item.category ?? ''),
      keywords: (item.keywords ?? []).map(normalizeSearchText),
    };

    let score = 0;
    for (const token of tokens) {
      const tokenScore = scoreToken(fields, token);
      if (tokenScore === 0) return;
      score += tokenScore;
    }

    if (fields.title === phrase) score += 80;
    else if (fields.title.startsWith(phrase)) score += 45;
    else if (fields.title.includes(phrase)) score += 25;

    ranked.push({ item, score, index });
  });

  ranked.sort((a, b) => b.score - a.score || a.index - b.index);
  return ranked.slice(0, cappedLimit).map((entry) => entry.item);
}
