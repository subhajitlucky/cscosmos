/**
 * Shared helpers for the dynamic Open Graph image endpoint and metadata.
 *
 * Kept free of Node-only imports so it can be imported from server metadata
 * modules (and tested in isolation) without pulling `node:fs` into a bundle.
 */

export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

export const OG_TITLE_MAX_LENGTH = 100;
export const OG_SUBTITLE_MAX_LENGTH = 160;
export const OG_KIND_MAX_LENGTH = 24;

export const OG_CACHE_CONTROL =
  'public, s-maxage=86400, stale-while-revalidate=604800';

export const DEFAULT_OG_TITLE = 'CSCosmos — Computer Science Learning Hub';
export const DEFAULT_OG_SUBTITLE =
  'Interactive computer science visualizers, lessons, and interview prep.';

export interface OgImageParams {
  title?: string | null;
  subtitle?: string | null;
  /** Fallback for the subtitle when a caller supplies a domain name only. */
  domain?: string | null;
  kind?: string | null;
}

export interface NormalizedOgParams {
  title: string;
  subtitle: string;
  kind: string;
}

export interface OgImageDescriptor {
  url: string;
  width: number;
  height: number;
  alt: string;
}

function isControlOrInvisible(code: number): boolean {
  return (
    (code >= 0x00 && code <= 0x1f) ||
    (code >= 0x7f && code <= 0x9f) ||
    (code >= 0x200b && code <= 0x200f) ||
    (code >= 0x202a && code <= 0x202e) ||
    (code >= 0x2060 && code <= 0x2064) ||
    (code >= 0x2066 && code <= 0x2069)
  );
}

function cleanText(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return '';
  let cleaned = '';
  for (const character of raw) {
    const code = character.codePointAt(0) ?? 0;
    if (isControlOrInvisible(code)) {
      // Preserve word boundaries where line breaks/tabs separated text.
      if (code === 0x09 || code === 0x0a || code === 0x0d) cleaned += ' ';
      continue;
    }
    // Drop unpaired surrogates so encodeURIComponent can never throw.
    if (code >= 0xd800 && code <= 0xdfff) continue;
    cleaned += character;
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}

/**
 * Strip control characters, collapse whitespace, and clamp to `maxLength`
 * Unicode code points (appending an ellipsis when truncated).
 */
export function sanitizeOgText(
  raw: string | null | undefined,
  maxLength: number,
): string {
  if (maxLength <= 0) return '';
  const cleaned = cleanText(raw);
  const characters = Array.from(cleaned);
  if (characters.length <= maxLength) return cleaned;
  if (maxLength === 1) return '…';
  const truncated = characters
    .slice(0, maxLength - 1)
    .join('')
    .replace(/\s+$/u, '');
  return `${truncated}…`;
}

function sanitizeKind(raw: string | null | undefined): string {
  const cleaned = cleanText(raw).toLowerCase();
  const slug = cleaned
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, OG_KIND_MAX_LENGTH)
    .replace(/-+$/g, '');
  return slug;
}

export function normalizeOgParams(input: OgImageParams = {}): NormalizedOgParams {
  const title =
    sanitizeOgText(input.title, OG_TITLE_MAX_LENGTH) || DEFAULT_OG_TITLE;
  const subtitle =
    sanitizeOgText(input.subtitle, OG_SUBTITLE_MAX_LENGTH) ||
    sanitizeOgText(input.domain, OG_SUBTITLE_MAX_LENGTH) ||
    DEFAULT_OG_SUBTITLE;
  const kind = sanitizeKind(input.kind);

  return { title, subtitle, kind };
}

/**
 * Build the relative `/api/og` URL for a metadata image. The result is
 * deterministic and every query value is safe for `encodeURIComponent`.
 */
export function buildOgImagePath(input: OgImageParams = {}): string {
  const { title, subtitle, kind } = normalizeOgParams(input);
  const query = [
    `title=${encodeURIComponent(title)}`,
    `subtitle=${encodeURIComponent(subtitle)}`,
  ];
  if (kind) query.push(`kind=${encodeURIComponent(kind)}`);
  return `/api/og?${query.join('&')}`;
}

export function buildOgImageDescriptor(
  input: OgImageParams = {},
  alt?: string,
): OgImageDescriptor {
  const { title } = normalizeOgParams(input);
  return {
    url: buildOgImagePath(input),
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
    alt: alt?.trim() || title,
  };
}
