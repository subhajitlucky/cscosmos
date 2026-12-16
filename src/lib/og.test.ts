import { describe, expect, it } from 'vitest';
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  OG_SUBTITLE_MAX_LENGTH,
  OG_TITLE_MAX_LENGTH,
  buildOgImageDescriptor,
  buildOgImagePath,
  normalizeOgParams,
  sanitizeOgText,
} from './og';
import { buildTopicMetadata } from './topic-metadata';

describe('OG image helpers', () => {
  it('strips control characters and collapses whitespace', () => {
    expect(sanitizeOgText('  Heap\n\tAnatomy\u0000\u202E  ', 100)).toBe(
      'Heap Anatomy',
    );
  });

  it('clamps title and subtitle lengths with an ellipsis', () => {
    const longTitle = 'A'.repeat(200);
    const longSubtitle = 'B'.repeat(300);
    const title = sanitizeOgText(longTitle, OG_TITLE_MAX_LENGTH);
    const subtitle = sanitizeOgText(longSubtitle, OG_SUBTITLE_MAX_LENGTH);

    expect(Array.from(title)).toHaveLength(OG_TITLE_MAX_LENGTH);
    expect(title.endsWith('…')).toBe(true);
    expect(Array.from(subtitle)).toHaveLength(OG_SUBTITLE_MAX_LENGTH);
    expect(subtitle.endsWith('…')).toBe(true);
  });

  it('normalizes defaults and accepts a domain as subtitle fallback', () => {
    expect(normalizeOgParams({})).toEqual({
      title: 'CSCosmos — Computer Science Learning Hub',
      subtitle: 'Interactive computer science visualizers, lessons, and interview prep.',
      kind: '',
    });

    expect(
      normalizeOgParams({ title: '  Memory  ', domain: 'Core CS', kind: 'Topic Intro!' }),
    ).toEqual({
      title: 'Memory',
      subtitle: 'Core CS',
      kind: 'topic-intro',
    });
  });

  it('builds an encoded, round-trippable /api/og path', () => {
    const input = {
      title: 'Hash Maps & Collisions',
      subtitle: 'Open addressing, probing, and resizing',
      kind: 'lesson',
    };
    const path = buildOgImagePath(input);
    expect(path.startsWith('/api/og?')).toBe(true);

    const query = new URL(path, 'https://cscosmos.vercel.app').searchParams;
    expect(query.get('title')).toBe(input.title);
    expect(query.get('subtitle')).toBe(input.subtitle);
    expect(query.get('kind')).toBe(input.kind);

    const descriptor = buildOgImageDescriptor(input, 'Alt title');
    expect(descriptor).toMatchObject({
      url: path,
      width: OG_IMAGE_WIDTH,
      height: OG_IMAGE_HEIGHT,
      alt: 'Alt title',
    });
  });
});

function firstImageUrl(images: unknown): string | undefined {
  const list = Array.isArray(images) ? images : images ? [images] : [];
  const first = list[0];
  if (typeof first === 'string') return first;
  if (first instanceof URL) return first.toString();
  if (first && typeof first === 'object' && 'url' in first) {
    const url = (first as { url?: string | URL }).url;
    return url instanceof URL ? url.toString() : url;
  }
  return undefined;
}

describe('buildTopicMetadata social images', () => {
  it('adds an OG image and large Twitter card to engine topic metadata', () => {
    const metadata = buildTopicMetadata('jsviz', ['concepts', 'closures']);
    const imageUrl = firstImageUrl(metadata.openGraph?.images);

    expect(imageUrl).toContain('/api/og?title=');
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image' });
    expect(metadata.twitter?.images).toBeTruthy();
  });

  it('provides a default image even for an unknown topic', () => {
    const metadata = buildTopicMetadata('not-a-real-topic');
    expect(metadata.openGraph?.images).toBeTruthy();
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image' });
  });
});
