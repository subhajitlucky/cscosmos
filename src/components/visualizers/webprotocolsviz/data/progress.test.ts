import { describe, expect, it } from 'vitest';
import { WEB_PROTOCOL_PROBLEMS, getDisplayedOptions } from './problems';
import { sanitizeSolvedAnswers } from './progress';

describe('web protocols persisted practice answers', () => {
  it('keeps valid answers and recomputes correctness from shuffled options', () => {
    const first = WEB_PROTOCOL_PROBLEMS[0];
    const displayed = getDisplayedOptions(first);
    const sanitized = sanitizeSolvedAnswers({
      [first.id]: { selectedIndex: displayed.correctIndex, isCorrect: false },
    });
    expect(sanitized[first.id]).toEqual({ selectedIndex: displayed.correctIndex, isCorrect: true });
  });

  it('drops unknown, malformed, and out-of-range entries', () => {
    const sanitized = sanitizeSolvedAnswers({
      1: { selectedIndex: 0, isCorrect: true },
      999: { selectedIndex: 0, isCorrect: true },
      bad: { selectedIndex: 0 },
      abc: { selectedIndex: 0 },
      '1.5': { selectedIndex: 0 },
      [WEB_PROTOCOL_PROBLEMS[1].id]: { selectedIndex: 99, isCorrect: true },
    });
    expect(Object.keys(sanitized)).toEqual(['1']);
    expect(sanitized[1].selectedIndex).toBe(0);
  });

  it('returns an empty map for non-object input', () => {
    expect(sanitizeSolvedAnswers(null)).toEqual({});
    expect(sanitizeSolvedAnswers([])).toEqual({});
    expect(sanitizeSolvedAnswers('bad')).toEqual({});
  });
});
