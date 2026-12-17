import { describe, it, expect } from 'vitest';
import { WEB_PROTOCOL_PROBLEMS, WEB_PROTOCOL_CATEGORIES, getDisplayedOptions } from './problems';
import { PROBLEM_REFERENCES } from './problemReferences';
import { topics } from './topics';

describe('Web Protocols Practice Problems Dataset', () => {
  it('contains 135 curated problems across 23 modules', () => {
    expect(topics).toHaveLength(23);
    expect(WEB_PROTOCOL_PROBLEMS).toHaveLength(135);
  });

  it('has sequential IDs from 1 to 135', () => {
    WEB_PROTOCOL_PROBLEMS.forEach((p, index) => {
      expect(p.id).toBe(index + 1);
    });
  });

  it('has valid structure for all problems', () => {
    const validDifficulties = ['Beginner', 'Intermediate', 'Advanced'];
    const validTopicIds = new Set(topics.map((t) => t.id));

    WEB_PROTOCOL_PROBLEMS.forEach((p) => {
      expect(p.question.trim().length).toBeGreaterThan(10);
      expect(p.options).toHaveLength(4);
      p.options.forEach((opt) => {
        expect(opt.trim().length).toBeGreaterThan(0);
      });
      expect(p.correctIndex).toBeGreaterThanOrEqual(0);
      expect(p.correctIndex).toBeLessThan(4);
      expect(p.explanation.trim().length).toBeGreaterThan(10);
      expect(validDifficulties).toContain(p.difficulty);
      expect(validTopicIds.has(p.topicId)).toBe(true);
    });
  });

  it('covers all 23 topics across the curriculum', () => {
    const coveredTopicIds = new Set(WEB_PROTOCOL_PROBLEMS.map((p) => p.topicId));
    topics.forEach((t) => {
      expect(coveredTopicIds.has(t.id)).toBe(true);
    });
  });

  it('has proper difficulty gradation', () => {
    const beginner = WEB_PROTOCOL_PROBLEMS.filter((p) => p.difficulty === 'Beginner');
    const intermediate = WEB_PROTOCOL_PROBLEMS.filter((p) => p.difficulty === 'Intermediate');
    const advanced = WEB_PROTOCOL_PROBLEMS.filter((p) => p.difficulty === 'Advanced');

    expect(beginner.length).toBeGreaterThanOrEqual(25);
    expect(intermediate.length).toBeGreaterThanOrEqual(40);
    expect(advanced.length).toBeGreaterThanOrEqual(10);
  });

  it('has valid categories mapping', () => {
    expect(WEB_PROTOCOL_CATEGORIES).toHaveLength(23);
    expect(new Set(WEB_PROTOCOL_CATEGORIES.map((c) => c.id)).size).toBe(23);
  });

  it('has unique questions and no duplicate options per question', () => {
    const questions = WEB_PROTOCOL_PROBLEMS.map((p) => p.question.trim().toLowerCase());
    expect(new Set(questions).size).toBe(WEB_PROTOCOL_PROBLEMS.length);
    for (const problem of WEB_PROTOCOL_PROBLEMS) {
      expect(new Set(problem.options.map((option) => option.trim().toLowerCase())).size).toBe(problem.options.length);
    }
  });

  it('shuffles displayed answers into a balanced position distribution', () => {
    const positions = [0, 0, 0, 0];
    for (const problem of WEB_PROTOCOL_PROBLEMS) {
      const displayed = getDisplayedOptions(problem);
      expect(displayed.options).toHaveLength(problem.options.length);
      expect([...displayed.options].sort()).toEqual([...problem.options].sort());
      expect(displayed.options[displayed.correctIndex]).toBe(problem.options[problem.correctIndex]);
      positions[displayed.correctIndex] += 1;
      // Deterministic across renders.
      expect(getDisplayedOptions(problem)).toEqual(displayed);
    }
    expect(positions.reduce((sum, count) => sum + count, 0)).toBe(WEB_PROTOCOL_PROBLEMS.length);
    for (const count of positions) {
      expect(count).toBeGreaterThanOrEqual(25);
    }
    expect(Math.max(...positions) - Math.min(...positions)).toBeLessThanOrEqual(10);
  });

  it('has at least five questions per module and a reference for every module', () => {
    for (const topic of topics) {
      const inTopic = WEB_PROTOCOL_PROBLEMS.filter((problem) => problem.topicId === topic.id);
      expect(inTopic.length, topic.id).toBeGreaterThanOrEqual(5);
      expect(PROBLEM_REFERENCES[topic.id], topic.id).toBeTruthy();
    }
    for (const category of WEB_PROTOCOL_CATEGORIES) {
      expect(PROBLEM_REFERENCES[category.id], category.id).toBeTruthy();
    }
  });
});

