import { describe, expect, it } from 'vitest';
import { htmlTags } from '../html-tags';
import { HTML_LESSONS } from './index';

describe('HTMLCosmos lesson content', () => {
  it('has one complete lesson for every concept', () => {
    const tagIds = htmlTags.map((tag) => tag.id).sort();
    const lessonIds = Object.keys(HTML_LESSONS).sort();
    expect(lessonIds).toEqual(tagIds);
  });

  it('covers all 55 concepts with no duplicates', () => {
    expect(htmlTags).toHaveLength(55);
    expect(new Set(htmlTags.map((tag) => tag.id)).size).toBe(55);
  });

  it.each(htmlTags.map((tag) => [tag.id, tag] as const))('%s has plain-English lesson material', (id, _tag) => {
    const lesson = HTML_LESSONS[id];
    expect(lesson, `${id} lesson`).toBeTruthy();
    expect(lesson.bigIdea.length, `${id} bigIdea`).toBeGreaterThan(60);
    expect(lesson.analogy.length, `${id} analogy`).toBeGreaterThan(30);
    expect(lesson.tryIt.length, `${id} tryIt`).toBeGreaterThan(20);
    expect(lesson.keyTerms.length, `${id} keyTerms`).toBeGreaterThanOrEqual(3);
    expect(lesson.objectives.length, `${id} objectives`).toBeGreaterThanOrEqual(3);
    expect(lesson.sections.length, `${id} sections`).toBeGreaterThanOrEqual(2);
    expect(lesson.pitfalls.length, `${id} pitfalls`).toBeGreaterThanOrEqual(2);
    expect(lesson.docs.length, `${id} docs`).toBeGreaterThanOrEqual(2);
    expect(lesson.minutes, `${id} minutes`).toBeGreaterThan(0);

    lesson.keyTerms.forEach((term) => {
      expect(term.term.trim().length, `${id} key term`).toBeGreaterThan(0);
      expect(term.plain.trim().length, `${id} key term plain`).toBeGreaterThan(8);
    });
    lesson.sections.forEach((section) => {
      expect(section.title.trim().length, `${id} section title`).toBeGreaterThan(0);
      expect(section.body.trim().length, `${id} section body`).toBeGreaterThan(50);
    });
    lesson.docs.forEach((doc) => {
      expect(doc.href, `${id} doc href`).toMatch(/^https:\/\//);
      expect(doc.label.trim().length, `${id} doc label`).toBeGreaterThan(0);
    });
  });

  it.each(htmlTags.map((tag) => [tag.id, tag] as const))('%s has two valid quick-check questions', (id) => {
    const lesson = HTML_LESSONS[id];
    expect(lesson.checks.length, `${id} checks`).toBeGreaterThanOrEqual(2);
    lesson.checks.forEach((check, index) => {
      expect(check.question.trim().length, `${id} check ${index} question`).toBeGreaterThan(10);
      expect(check.options.length, `${id} check ${index} options`).toBeGreaterThanOrEqual(3);
      expect(new Set(check.options).size, `${id} check ${index} unique options`).toBe(check.options.length);
      expect(check.correctIndex, `${id} check ${index} correctIndex`).toBeGreaterThanOrEqual(0);
      expect(check.correctIndex, `${id} check ${index} correctIndex`).toBeLessThan(check.options.length);
      expect(check.explanation.trim().length, `${id} check ${index} explanation`).toBeGreaterThan(20);
    });
  });

  it('does not leave placeholder wording in lesson copy', () => {
    Object.entries(HTML_LESSONS).forEach(([id, lesson]) => {
      const combined = [
        lesson.bigIdea,
        lesson.analogy,
        lesson.tryIt,
        ...lesson.pitfalls,
        ...lesson.sections.map((section) => section.body),
      ].join(' ');
      expect(combined, `${id} placeholders`).not.toMatch(/lorem ipsum|TODO|TBD|coming soon/i);
      expect(lesson.bigIdea, `${id} big idea mentions plain-English intent`).not.toMatch(/undefined/);
    });
  });
});
