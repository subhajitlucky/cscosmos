import { describe, expect, it } from 'vitest';
import { topics } from './topics';
import { MODULE_META } from './moduleMeta';
import { LESSON_ENHANCEMENTS } from './lessonEnhancements';
import { LESSON_PRIMERS } from './lessonPrimers';

describe('web protocols curriculum completeness', () => {
  it('has 23 unique modules with pacing and enhancements', () => {
    expect(topics).toHaveLength(23);
    expect(new Set(topics.map((topic) => topic.id)).size).toBe(23);
    for (const topic of topics) {
      expect(MODULE_META[topic.id], topic.id).toBeTruthy();
      const primer = LESSON_PRIMERS[topic.id];
      expect(primer, `${topic.id} primer`).toBeTruthy();
      expect(primer.bigIdea.length, `${topic.id} bigIdea`).toBeGreaterThan(40);
      expect(primer.keyTerms.length, `${topic.id} keyTerms`).toBeGreaterThanOrEqual(3);
      const enhancement = LESSON_ENHANCEMENTS[topic.id];
      expect(enhancement, topic.id).toBeTruthy();
      expect(enhancement.objectives.length).toBeGreaterThanOrEqual(3);
      expect(enhancement.pitfalls.length).toBeGreaterThanOrEqual(2);
      expect(enhancement.references.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('standardizes every lesson template', () => {
    for (const topic of topics) {
      expect(topic.content.definition.length, topic.id).toBeGreaterThan(30);
      expect(topic.content.syntax, `${topic.id} syntax`).toBeTruthy();
      expect(topic.content.analogy, `${topic.id} analogy`).toBeTruthy();
      expect(topic.content.example, `${topic.id} example`).toBeTruthy();
      expect(topic.content.detailedSections?.length ?? 0, topic.id).toBeGreaterThanOrEqual(2);
      expect(topic.path).toBe(`/topics/${topic.id}`);
    }
  });

  it('keeps the catalog estimate aligned with module pacing', () => {
    const totalMinutes = Object.values(MODULE_META).reduce((sum, meta) => sum + meta.minutes, 0);
    expect(totalMinutes).toBe(72);
  });
});
