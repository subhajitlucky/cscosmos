import { describe, expect, it } from 'vitest';
import { prepareJsvizQuestions, shuffleOptions } from './quiz';
import { topics } from '../data/topics/list';
import { getTopicContent } from '../data/topics/contents/index.js';

describe('jsviz quiz preparation', () => {
  it('shuffles deterministically and spreads the correct answer across all positions', () => {
    const items = topics.flatMap((module) => module.items);
    const distribution = [0, 0, 0, 0];
    let total = 0;

    for (const topic of items) {
      const content = getTopicContent(topic.id);
      const prepared = prepareJsvizQuestions(content.quiz, topic.id);
      expect(prepared).toHaveLength(10);
      for (let index = 0; index < prepared.length; index += 1) {
        const question = prepared[index];
        expect(question.options).toHaveLength(4);
        expect(question.options.map((option) => option.letter)).toEqual(['A', 'B', 'C', 'D']);
        expect(question.options.filter((option) => option.correct === true)).toHaveLength(1);
        const correctIndex = question.options.findIndex((option) => option.correct === true);
        distribution[correctIndex] += 1;
        total += 1;

        // Same input and seed always yields the same order.
        const again = prepareJsvizQuestions(content.quiz, topic.id)[index];
        expect(again.options.map((option) => option.label)).toEqual(question.options.map((option) => option.label));
      }
    }

    expect(total).toBe(1000);
    distribution.forEach((count) => expect(count).toBeGreaterThan(180));
  });

  it('does not leave every answer at position A for a topic whose bank listed the right answer first', () => {
    const content = getTopicContent('variables-var-let-const');
    const prepared = prepareJsvizQuestions(content.quiz, 'variables-var-let-const');
    const positions = prepared.map((question) => question.options.findIndex((option) => option.correct === true));
    expect(new Set(positions).size).toBeGreaterThan(1);
    expect(positions.filter((position) => position === 0).length).toBeLessThan(10);
  });

  it('keeps short option lists intact and stable', () => {
    const one = ['only'];
    expect(shuffleOptions(one, 'seed')).toEqual(one);
    const two = shuffleOptions(['a', 'b'], 'seed');
    expect([...two].sort()).toEqual(['a', 'b']);
    expect(shuffleOptions(['a', 'b'], 'seed')).toEqual(two);
  });
});
