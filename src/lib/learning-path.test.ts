import { describe, expect, it } from 'vitest';
import { PATH_GOALS, matchPathGoal } from './learning-path';

describe('learning path goals', () => {
  it('exposes unique goals with three linked steps each', () => {
    const ids = PATH_GOALS.map((goal) => goal.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const goal of PATH_GOALS) {
      expect(goal.steps).toHaveLength(3);
      for (const step of goal.steps) {
        expect(step.href.startsWith('/')).toBe(true);
        expect(step.title.length).toBeGreaterThan(2);
      }
    }
  });

  it('prefers an explicit goal id', () => {
    expect(matchPathGoal('anything', 'systems').id).toBe('systems');
  });

  it.each([
    ['I want to crack a faang interview', 'interviews'],
    ['Show me how the CPU and memory work', 'systems'],
    ['Teach me neural networks and LLM basics', 'ai'],
    ['How does JavaScript run in the browser?', 'web'],
    ['Help me with SQL queries and databases', 'data'],
    ['I keep forgetting how arrays and sorting work', 'arrays'],
  ])('matches "%s" to %s', (query, expected) => {
    expect(matchPathGoal(query).id).toBe(expected);
  });

  it('falls back to the first path for empty or unmatched goals', () => {
    expect(matchPathGoal('').id).toBe(PATH_GOALS[0].id);
    expect(matchPathGoal('quantum basket weaving').id).toBe(PATH_GOALS[0].id);
  });
});
