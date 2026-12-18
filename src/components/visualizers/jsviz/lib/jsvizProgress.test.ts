import { describe, expect, it } from 'vitest';
import {
  mergeCompletion,
  parseCompletionRecord,
  parseLegacyCompletedTopics,
} from './jsvizProgress';

describe('jsviz progress migration helpers', () => {
  it('reads completed topics from the legacy zustand persist payload', () => {
    const raw = JSON.stringify({
      state: {
        theme: 'dark',
        progress: {
          completedTopics: ['variables-var-let-const', 'closures-lexical-environment', 'variables-var-let-const'],
          solvedProblems: ['easy-1'],
        },
      },
      version: 0,
    });
    expect(parseLegacyCompletedTopics(raw)).toEqual([
      'variables-var-let-const',
      'closures-lexical-environment',
    ]);
  });

  it('accepts a direct progress object and ignores malformed values', () => {
    expect(parseLegacyCompletedTopics(JSON.stringify({ progress: { completedTopics: ['a', 42, '', 'b'] } }))).toEqual(['a', 'b']);
    expect(parseLegacyCompletedTopics('not json')).toEqual([]);
    expect(parseLegacyCompletedTopics(JSON.stringify({ state: { progress: { completedTopics: 'nope' } } }))).toEqual([]);
    expect(parseLegacyCompletedTopics(null)).toEqual([]);
  });

  it('parses the versioned completion record defensively', () => {
    expect(parseCompletionRecord(JSON.stringify({ '/flexbox': true, bad: 'yes', '/grid': false }))).toEqual({
      '/flexbox': true,
    });
    expect(parseCompletionRecord('[]')).toEqual({});
    expect(parseCompletionRecord('{')).toEqual({});
  });

  it('merges legacy ids into current completion without dropping existing entries', () => {
    const merged = mergeCompletion({ 'event-loop-javascript-concurrency-model': true }, ['variables-var-let-const']);
    expect(merged).toEqual({
      'event-loop-javascript-concurrency-model': true,
      'variables-var-let-const': true,
    });
  });
});
