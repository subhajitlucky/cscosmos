import { describe, expect, it } from 'vitest';
import {
  PATH_PRESETS,
  buildTopicBlueprint,
  composeAdaptivePath,
  detectPathIntent,
  findLiveNeighbors,
  matchCatalogTopic,
  matchDomain,
  tokenizeQuery,
} from './catalog';
import { getCatalog } from './catalog-server';

const catalog = getCatalog();

describe('curriculum catalog engine', () => {
  it('loads the full catalog with routing metadata', () => {
    expect(catalog.length).toBeGreaterThanOrEqual(250);
    expect(new Set(catalog.map((item) => item.slug)).size).toBe(catalog.length);
    for (const item of catalog) {
      expect(item.canonicalPath.startsWith('/')).toBe(true);
      expect(item.estimatedMinutes).toBeGreaterThan(0);
    }
  });

  it('tokenizes and strips filler words', () => {
    expect(tokenizeQuery('How do I learn React hooks?')).toEqual(['react', 'hooks']);
  });

  it('matches topics by name, tags, and synonyms', () => {
    expect(matchCatalogTopic('react hooks', catalog)?.item.slug).toBe('reactcosmos');
    expect(matchCatalogTopic('sql indexes', catalog)?.item.slug).toBe('sqlcosmos');
    expect(matchCatalogTopic('javascript runtime', catalog)?.item.slug).toBe('jsviz');
    expect(matchCatalogTopic('red-black tree', catalog)?.item.name.toLowerCase()).toContain('red-black tree');
    expect(matchCatalogTopic('medieval poetry', catalog)).toBeNull();
  });

  it('detects domain hints and intent', () => {
    expect(matchDomain('I want to learn cybersecurity')).toBe('security');
    expect(matchDomain('distributed system design')).toBe('advanced');
    expect(detectPathIntent('help me prepare for a backend interview')).toBe('interview');
    expect(detectPathIntent('quiz me on trees')).toBe('practice');
    expect(detectPathIntent('learn arrays from scratch')).toBe('learn');
  });

  it('builds a valid catalog-aware path for every quick preset', () => {
    for (const preset of PATH_PRESETS) {
      const path = composeAdaptivePath(catalog, {
        query: preset.query,
        seedSlug: preset.seedSlug,
        intent: preset.intent,
      });
      expect(path.steps).toHaveLength(3);
      expect(path.steps.every((step) => step.href.startsWith('/'))).toBe(true);
      expect(path.totalMinutes).toBeGreaterThan(0);
      expect(path.label.length).toBeGreaterThan(2);
    }
  });

  it('builds a live-topic path with a foundation step', () => {
    const path = composeAdaptivePath(catalog, { query: 'react hooks', seedSlug: 'reactcosmos' });
    expect(path.matchedSlug).toBe('reactcosmos');
    expect(path.matchedStatus).toBe('active');
    expect(path.steps[0].href).toBe('/fullstack/jsviz');
    expect(path.steps[1].href).toBe('/fullstack/reactcosmos');
    expect(path.steps[2].href).toBe('/arena');
  });

  it('routes interview requests through studio, arena, and assessment', () => {
    const path = composeAdaptivePath(catalog, 'I want to crack a faang interview');
    expect(path.id).toBe('interviews');
    expect(path.steps.map((step) => step.href)).toEqual([
      '/mock-interview/studio',
      '/arena',
      '/assessments',
    ]);
  });

  it('adds interview rehearsal to a specific interview topic', () => {
    const path = composeAdaptivePath(catalog, 'react interview prep');
    expect(path.matchedSlug).toBe('reactcosmos');
    expect(path.steps.at(-1)?.href).toBe('/mock-interview/studio');
  });

  it('gives planned topics a live foundation and blueprint step', () => {
    const path = composeAdaptivePath(catalog, 'teach me red-black tree');
    expect(path.matchedStatus).toBe('coming-soon');
    expect(path.steps[1].kicker).toBe('Preview blueprint');
    expect(path.steps[1].href).toContain('/dsa/');
    expect(path.steps[2].href).toBe('/arena');
    expect(path.steps[0].href).not.toBe(path.steps[1].href);
  });

  it('falls back gracefully when nothing matches', () => {
    const path = composeAdaptivePath(catalog, 'medieval poetry');
    expect(path.fallback).toBe(true);
    expect(path.label).toBe('Starter path');
    expect(path.prompt).toContain('No exact match');
    expect(path.steps).toHaveLength(3);
  });

  it('returns active live neighbors and blueprint data for planned modules', () => {
    const neighbors = findLiveNeighbors('red-black-tree-balancing-rules', catalog);
    expect(neighbors.length).toBeGreaterThan(0);
    expect(neighbors.every((item) => item.status === 'active')).toBe(true);

    const blueprint = buildTopicBlueprint('red-black-tree-balancing-rules', catalog);
    expect(blueprint).not.toBeNull();
    expect(blueprint?.stages).toHaveLength(3);
    expect(blueprint?.foundation?.status).toBe('active');
    expect(blueprint?.liveStarters.length).toBeGreaterThan(0);
    expect(buildTopicBlueprint('does-not-exist', catalog)).toBeNull();
  });
});
