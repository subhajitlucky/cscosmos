import { describe, expect, it } from 'vitest';
import { topics } from './topics/list';
import { getTopicContent } from './topics/contents/index.js';
import { getJsvizBase } from '../constants';

const items = topics.flatMap((module) => module.items);

describe('JSViz curriculum content', () => {
  it('has 100 unique concepts across 10 modules', () => {
    expect(topics).toHaveLength(10);
    expect(items).toHaveLength(100);
    expect(new Set(items.map((item) => item.id)).size).toBe(100);
    items.forEach((item, index) => expect(item.number).toBe(index + 1));
  });

  it.each(items.map((item) => [item.id, item.title] as const))(
    '%s has complete guided-reader content',
    (id) => {
      const content = getTopicContent(id);
      expect(content, `${id} content`).toBeTruthy();
      expect(content.definition.trim().length, `${id} definition`).toBeGreaterThan(40);
      expect(content.syntax.trim().length, `${id} syntax`).toBeGreaterThan(10);
      expect(content.memoryModel.trim().length, `${id} memoryModel`).toBeGreaterThan(40);
      expect(Array.isArray(content.examples), `${id} examples`).toBe(true);
      expect(content.examples.length, `${id} examples count`).toBeGreaterThanOrEqual(4);
      (content.examples as { code?: string; explanation?: string }[]).forEach((example) => {
        expect(example.code?.trim().length, `${id} example code`).toBeGreaterThan(10);
        expect(example.explanation?.trim().length, `${id} example explanation`).toBeGreaterThan(15);
      });
      expect(Array.isArray(content.useCases), `${id} useCases`).toBe(true);
      expect(content.useCases.length, `${id} useCases count`).toBeGreaterThanOrEqual(2);
      expect(content.quiz, `${id} quiz`).toHaveLength(10);
      (content.quiz as { title?: string; options: { label?: string; correct?: boolean }[] }[]).forEach((question) => {
        expect((question.title || '').trim().length, `${id} question title`).toBeGreaterThan(8);
        expect(question.options, `${id} options`).toHaveLength(4);
        expect(question.options.filter((option) => option.correct === true), `${id} one correct`).toHaveLength(1);
        question.options.forEach((option: { label?: string; correct?: boolean }) => expect((option.label || '').trim().length, `${id} option label`).toBeGreaterThan(2));
      });
    },
  );

  it('resolves the canonical and engine base paths', () => {
    expect(getJsvizBase('/fullstack/jsviz/topic/x')).toBe('/fullstack/jsviz');
    expect(getJsvizBase('/jsviz/learn')).toBe('/jsviz');
    expect(getJsvizBase(null)).toBe('/jsviz');
  });
});
