import { describe, expect, it } from 'vitest';
import { engineRoutes } from '@/data/engine-routes';
import { normalizeHref } from './RouterShim';

describe('visualizer links', () => {
  it('resolves both short and public bases without losing query strings or fragments', () => {
    for (const { domain, topicSlug } of engineRoutes) {
      const short = '/' + topicSlug;
      const canonical = '/' + domain + short;
      for (const base of [short, canonical]) {
        expect(normalizeHref('/', base)).toBe(canonical);
        expect(normalizeHref('learn', base)).toBe(canonical + '/learn');
        expect(normalizeHref('/lab?mode=1#step', base)).toBe(canonical + '/lab?mode=1#step');
        expect(normalizeHref(canonical + '/lab', base)).toBe(canonical + '/lab');
      }
      expect(normalizeHref(short + '/lab', short)).toBe(canonical + '/lab');
    }
  });

  it('preserves external destinations and same-page anchors', () => {
    for (const href of ['#example', 'https://example.org', 'mailto:hi@example.org']) {
      expect(normalizeHref(href, '/gitcosmos')).toBe(href);
    }
  });
});
