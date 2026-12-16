import { describe, expect, it } from 'vitest';
import {
  addRecentSearch,
  buildSearchIndex,
  filterSearchItemsByScope,
  MAX_DESCRIPTION_LENGTH,
  MAX_KEYWORDS,
  MAX_RECENT_SEARCHES,
  MAX_SEARCH_RESULTS,
  normalizeRecentSearches,
  searchItems,
  type SearchItem,
} from './search';

function makeItem(
  overrides: Partial<SearchItem> & Pick<SearchItem, 'id' | 'title'>,
): SearchItem {
  return {
    description: '',
    url: `/${overrides.id}`,
    category: 'General',
    kind: 'topic',
    ...overrides,
  };
}

describe('searchItems', () => {
  it('returns no matches for empty queries, empty indexes, or non-positive limits', () => {
    const items = [makeItem({ id: 'react', title: 'React Visualizer' })];

    expect(searchItems(items, '')).toEqual([]);
    expect(searchItems(items, '   \t\n ')).toEqual([]);
    expect(searchItems([], 'react')).toEqual([]);
    expect(searchItems(items, 'react', 0)).toEqual([]);
    expect(searchItems(items, 'react', -4)).toEqual([]);
  });

  it('matches case-insensitively across title, description, category, and keywords', () => {
    const items = [
      makeItem({ id: 'title', title: 'React Fiber' }),
      makeItem({
        id: 'description',
        title: 'Rendering Pipeline',
        description: 'Understand React reconciliation',
      }),
      makeItem({ id: 'category', title: 'Hooks', category: 'React' }),
      makeItem({ id: 'keywords', title: 'Components', keywords: ['react', 'state'] }),
    ];

    const ids = searchItems(items, 'REACT').map((item) => item.id);

    expect(ids).toHaveLength(4);
    expect(ids[0]).toBe('title');
    expect(ids).toContain('description');
    expect(ids).toContain('category');
    expect(ids).toContain('keywords');
  });

  it('boosts title matches above description-only matches', () => {
    const items = [
      makeItem({
        id: 'description-only',
        title: 'Deep Dive',
        description: 'How binary search narrows a sorted range',
      }),
      makeItem({
        id: 'title-match',
        title: 'Binary Search',
        description: 'Algorithm',
      }),
    ];

    expect(searchItems(items, 'binary search').map((item) => item.id)).toEqual([
      'title-match',
      'description-only',
    ]);
  });

  it('requires every token to match somewhere, possibly in different fields', () => {
    const items = [
      makeItem({
        id: 'both',
        title: 'SQL Joins',
        description: 'Use indexes to avoid full scans',
        keywords: ['database'],
      }),
      makeItem({ id: 'sql-only', title: 'SQL Basics', description: 'Select queries' }),
      makeItem({ id: 'database-only', title: 'Indexes', keywords: ['database'] }),
    ];

    expect(searchItems(items, 'sql database').map((item) => item.id)).toEqual([
      'both',
    ]);
    expect(searchItems(items, 'sql').map((item) => item.id)).toEqual([
      'both',
      'sql-only',
    ]);
  });

  it('applies the default and custom limits while keeping index-order ties stable', () => {
    const items = Array.from({ length: 15 }, (_, index) =>
      makeItem({ id: `graph-${index}`, title: `Graph Algorithm ${index}` }),
    );

    expect(MAX_SEARCH_RESULTS).toBe(10);
    expect(searchItems(items, 'graph')).toHaveLength(MAX_SEARCH_RESULTS);
    expect(searchItems(items, 'graph', 3).map((item) => item.id)).toEqual([
      'graph-0',
      'graph-1',
      'graph-2',
    ]);
    expect(searchItems(items, 'graph', 100)).toHaveLength(15);
  });

  it('treats punctuation and whitespace in queries literally as tokens', () => {
    const items = [
      makeItem({ id: 'c++', title: 'C++ Memory Model' }),
      makeItem({ id: 'c', title: 'C Programming' }),
    ];

    expect(searchItems(items, '  c++  ').map((item) => item.id)).toEqual(['c++']);
  });
});

describe('buildSearchIndex', () => {
  it('normalizes text, truncates descriptions, dedupes URLs, and drops utility routes', () => {
    const longDescription = `  ${'alpha '.repeat(80)}  `;
    const entries: SearchItem[] = [
      makeItem({
        id: 'first',
        title: '  First   Topic ',
        description: longDescription,
        url: '/topics/first',
        keywords: [' A ', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'],
      }),
      makeItem({
        id: 'duplicate',
        title: 'Duplicate URL',
        description: 'Should be discarded',
        url: '/topics/first',
      }),
      makeItem({ id: 'progress', title: 'Progress', url: '/progress' }),
      makeItem({ id: 'api', title: 'API', url: '/api/topics' }),
      makeItem({ id: 'embed', title: 'Embed', url: '/embed/topic/x' }),
      makeItem({
        id: 'external',
        title: 'External',
        url: 'https://example.com/topic',
      }),
      makeItem({ id: 'second', title: 'Second', url: '/topics/second' }),
    ];

    const index = buildSearchIndex(entries);

    expect(index.map((item) => item.id)).toEqual(['first', 'second']);
    expect(index[0].title).toBe('First Topic');
    expect(index[0].description.length).toBeLessThanOrEqual(
      MAX_DESCRIPTION_LENGTH,
    );
    expect(MAX_DESCRIPTION_LENGTH).toBe(180);
    expect(index[0].description.endsWith('…')).toBe(true);
    expect(index[0].keywords).toEqual(['A', 'b', 'c', 'd', 'e', 'f', 'g', 'h']);
    expect(index[0].keywords).toHaveLength(MAX_KEYWORDS);
  });

  it('keeps short descriptions intact and preserves searchability of the compact index', () => {
    const index = buildSearchIndex([
      makeItem({
        id: 'short',
        title: 'Short Entry',
        description: ' short   text ',
        url: '/topics/short',
        category: 'Core CS',
        kind: 'lesson',
        keywords: ['algorithms'],
      }),
    ]);

    expect(index).toHaveLength(1);
    expect(index[0].description).toBe('short text');
    expect(searchItems(index, 'algorithms')[0]?.id).toBe('short');
  });

  it('returns an empty index for empty input', () => {
    expect(buildSearchIndex([])).toEqual([]);
  });
});

describe('search scopes and recent searches', () => {
  const items = [
    makeItem({ id: 'topic', title: 'Topic', kind: 'topic' }),
    makeItem({ id: 'module', title: 'Module', kind: 'module' }),
    makeItem({ id: 'lesson', title: 'Lesson', kind: 'lesson' }),
    makeItem({ id: 'concept', title: 'Concept', kind: 'concept' }),
    makeItem({ id: 'problem', title: 'Problem', kind: 'problem' }),
    makeItem({ id: 'interview', title: 'Interview', kind: 'interview' }),
  ];

  it('filters index items by quick-filter scope', () => {
    expect(filterSearchItemsByScope(items, 'all')).toEqual(items);
    expect(
      filterSearchItemsByScope(items, 'topics').map((item) => item.id),
    ).toEqual(['topic', 'module']);
    expect(
      filterSearchItemsByScope(items, 'lessons').map((item) => item.id),
    ).toEqual(['lesson', 'concept']);
    expect(
      filterSearchItemsByScope(items, 'problems').map((item) => item.id),
    ).toEqual(['problem']);
    expect(
      filterSearchItemsByScope(items, 'interview').map((item) => item.id),
    ).toEqual(['interview']);
  });

  it('normalizes persisted recent searches with trimming, dedupe, and cap', () => {
    expect(MAX_RECENT_SEARCHES).toBe(6);
    expect(normalizeRecentSearches(null)).toEqual([]);
    expect(normalizeRecentSearches('react')).toEqual([]);
    expect(
      normalizeRecentSearches([
        '  React   Fiber ',
        '',
        42,
        'react fiber',
        'TCP',
        'sql',
        'css',
        'http',
        'tls',
        'react',
      ]),
    ).toEqual(['React Fiber', 'TCP', 'sql', 'css', 'http', 'tls']);
  });

  it('adds recent searches newest-first with case-insensitive dedupe and cap', () => {
    expect(addRecentSearch(['TCP', 'SQL'], '  tcp  ')).toEqual(['tcp', 'SQL']);
    expect(addRecentSearch(['TCP'], '   ')).toEqual(['TCP']);

    let recent: string[] = [];
    for (const query of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) {
      recent = addRecentSearch(recent, query);
    }
    expect(recent).toEqual(['g', 'f', 'e', 'd', 'c', 'b']);
    expect(addRecentSearch(recent, 'D')).toEqual([
      'D',
      'g',
      'f',
      'e',
      'c',
      'b',
    ]);
  });
});

describe('search index route', () => {
  it('emits a large, deduped, compact index covering all content kinds', async () => {
    const { GET } = await import('../app/api/search-index/route');
    const response = await GET();
    expect(response.status).toBe(200);
    const data: unknown = await response.json();
    expect(Array.isArray(data)).toBe(true);
    const items = data as SearchItem[];
    expect(items.length).toBeGreaterThan(500);

    const urls = items.map((item) => item.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const item of items) {
      expect(item.id.length).toBeGreaterThan(0);
      expect(item.title.length).toBeGreaterThan(0);
      expect(item.description.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH);
      expect(item.url.startsWith('/')).toBe(true);
      expect(item.url.startsWith('/api')).toBe(false);
      expect(item.url.startsWith('/embed')).toBe(false);
      expect(item.url.startsWith('/progress')).toBe(false);
    }

    const kinds = new Set(items.map((item) => item.kind));
    for (const kind of ['topic', 'module', 'lesson', 'concept', 'problem', 'interview']) {
      expect(kinds.has(kind as SearchItem['kind'])).toBe(true);
    }
    expect(searchItems(items, 'operating systems').length).toBeGreaterThan(0);
    expect(searchItems(items, 'tcp handshake').length).toBeGreaterThan(0);
  });
});
