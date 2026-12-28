import { describe, expect, it } from 'vitest';
import { topics } from '@/data/topics';
import {
  cleanTopicDescription,
  getTopicCardCopy,
  hasBoilerplateDescription,
} from './topic-copy';

const baseTopic = {
  name: 'HTTP & Web Protocols (Headers, Caching)',
  domain: 'fullstack' as const,
  difficulty: 'beginner' as const,
  shortDescription: 'Interactive visualization and learning module for HTTP & Web Protocols (Headers, Caching).',
};

describe('topic copy helpers', () => {
  it('detects the generic catalog boilerplate phrase', () => {
    expect(hasBoilerplateDescription(baseTopic.shortDescription)).toBe(true);
    expect(
      hasBoilerplateDescription('Interactive visualisation and learning module for Arrays.'),
    ).toBe(true);
    expect(hasBoilerplateDescription('Covers CSS grid tracks and alignment.')).toBe(false);
    expect(hasBoilerplateDescription('')).toBe(false);
    expect(hasBoilerplateDescription(undefined)).toBe(false);
  });

  it('cleans boilerplate sentences while preserving meaningful remainders', () => {
    expect(cleanTopicDescription(baseTopic.shortDescription, baseTopic.name)).toBe('');
    expect(
      cleanTopicDescription(
        'Interactive visualization and learning module for Next.js Visualizer (Routing, SSR, RSC). Walks through server components step by step.',
        'Next.js Visualizer (Routing, SSR, RSC)',
      ),
    ).toBe('Walks through server components step by step.');
    expect(
      cleanTopicDescription(
        'Interactive visualization and learning module for AI Programming Foundations: APIs, Testing & Reproducibility. Explains reproducible evaluation harnesses.',
        'AI Programming Foundations: APIs, Testing & Reproducibility',
      ),
    ).toBe('Explains reproducible evaluation harnesses.');
    expect(
      cleanTopicDescription(
        'Interactive visualization and learning module for Legacy Name. Covers modern tracing.',
        'A Different Name',
      ),
    ).toBe('Covers modern tracing.');
  });

  it('keeps unique meaningful shortDescriptions untouched', () => {
    const unique = '  Hands-on CSS Grid lab: place items across tracks and inspect line names.  ';
    expect(hasBoilerplateDescription(unique)).toBe(false);
    expect(cleanTopicDescription(unique, 'CSS Visualizer (Box Model, Flexbox, Grid)')).toBe(
      'Hands-on CSS Grid lab: place items across tracks and inspect line names.',
    );
    expect(
      getTopicCardCopy({
        ...baseTopic,
        shortDescription: unique,
      }),
    ).toEqual({
      summary: 'Hands-on CSS Grid lab: place items across tracks and inspect line names.',
      isFallback: false,
    });
  });

  it('prefers explicit editorial fields over shortDescription', () => {
    const copy = getTopicCardCopy({
      ...baseTopic,
      description: 'Trace HTTP caching headers through a live request/response exchange.',
      shortDescription: 'Unique secondary summary.',
    });
    expect(copy).toEqual({
      summary: 'Trace HTTP caching headers through a live request/response exchange.',
      isFallback: false,
    });

    const viaSummary = getTopicCardCopy({
      ...baseTopic,
      description: 'Interactive visualization and learning module for HTTP & Web Protocols (Headers, Caching).',
      summary: 'Unique summary field copy.',
    });
    expect(viaSummary).toEqual({
      summary: 'Unique summary field copy.',
      isFallback: false,
    });
  });

  it('builds concise metadata fallbacks from detail, difficulty, and domain', () => {
    const withDetail = getTopicCardCopy(baseTopic);
    expect(withDetail.isFallback).toBe(true);
    expect(withDetail.summary).toContain('Beginner');
    expect(withDetail.summary).toContain('full-stack');
    expect(withDetail.summary).toContain('Headers, Caching');
    expect(withDetail.summary).not.toMatch(/interactive visualization and learning module/i);

    const withoutDetail = getTopicCardCopy({
      name: 'Backpropagation',
      domain: 'ai',
      difficulty: 'intermediate',
      shortDescription:
        'Interactive visualization and learning module for Backpropagation.',
    });
    expect(withoutDetail.isFallback).toBe(true);
    expect(withoutDetail.summary).toBe(
      'Intermediate AI topic: Backpropagation — model and math intuition.',
    );
  });

  it('produces clean, non-boilerplate copy for every catalog topic', () => {
    const summaries = new Set<string>();
    for (const topic of topics) {
      const copy = getTopicCardCopy(topic);
      if (topic.status === 'active') {
        expect(copy.isFallback, topic.slug).toBe(false);
        expect(copy.summary).toBe(topic.shortDescription);
        expect(summaries.has(copy.summary)).toBe(false);
      }
      expect(copy.summary.length).toBeGreaterThan(10);
      expect(copy.summary).not.toMatch(/interactive visualization and learning module/i);
      summaries.add(copy.summary);
    }
    // Fallbacks should not collapse into one repeated sentence.
    expect(summaries.size).toBeGreaterThan(topics.length / 2);
  });
});
