import { describe, expect, it } from 'vitest';
import { CSS_CURRICULUM, CSS_TRACKS } from '../curriculum';
import { topics } from '../topics';
import { CSS_LESSONS } from './index';

const difficultyByTopic = new Map(topics.map((topic) => [topic.path, topic.difficulty]));

function formatDifficulty(difficulty: string | undefined) {
  if (difficulty === 'advanced') return 'Advanced';
  if (difficulty === 'intermediate') return 'Intermediate';
  return 'Foundation';
}

describe('CSSVisualizer curriculum and lessons', () => {
  it('maps every catalog topic to exactly one curriculum entry and lesson', () => {
    const topicPaths = topics.map((topic) => topic.path).sort();
    const curriculumPaths = CSS_CURRICULUM.map((item) => item.path).sort();
    const lessonPaths = Object.keys(CSS_LESSONS).sort();

    expect(topics).toHaveLength(41);
    expect(curriculumPaths).toEqual(topicPaths);
    expect(lessonPaths).toEqual(topicPaths);
    expect(new Set(CSS_CURRICULUM.map((item) => item.path)).size).toBe(41);
    expect(CSS_TRACKS.flatMap((track) => track.topics)).toHaveLength(41);
  });

  it('keeps curriculum track numbering and counts consistent', () => {
    CSS_TRACKS.forEach((track, index) => {
      expect(track.number).toBe(String(index + 1).padStart(2, '0'));
      expect(track.name.startsWith(`${index + 1}. `)).toBe(true);
      expect(track.topics.length).toBeGreaterThan(0);
    });
    expect(CSS_TRACKS).toHaveLength(9);
  });

  it.each(topics.map((topic) => [topic.path, topic.name] as const))(
    '%s has complete plain-English lesson material',
    (path) => {
      const lesson = CSS_LESSONS[path];
      expect(lesson, `${path} lesson`).toBeTruthy();
      expect(lesson.bigIdea.length, `${path} bigIdea`).toBeGreaterThan(70);
      expect(lesson.analogy.length, `${path} analogy`).toBeGreaterThan(40);
      expect(lesson.tryIt.length, `${path} tryIt`).toBeGreaterThan(30);
      expect(lesson.keyTerms.length, `${path} keyTerms`).toBeGreaterThanOrEqual(3);
      expect(lesson.objectives.length, `${path} objectives`).toBeGreaterThanOrEqual(3);
      expect(lesson.sections.length, `${path} sections`).toBeGreaterThanOrEqual(2);
      expect(lesson.pitfalls.length, `${path} pitfalls`).toBeGreaterThanOrEqual(2);
      expect(lesson.docs.length, `${path} docs`).toBeGreaterThanOrEqual(2);
      expect(lesson.minutes, `${path} minutes`).toBeGreaterThan(0);
      expect(lesson.difficulty, `${path} difficulty`).toBe(formatDifficulty(difficultyByTopic.get(path)));

      expect(lesson.demo.html.trim().length, `${path} demo html`).toBeGreaterThan(20);
      expect(lesson.demo.css.trim().length, `${path} demo css`).toBeGreaterThan(30);
      expect(lesson.demo.css, `${path} demo css has a rule`).toContain('{');

      lesson.keyTerms.forEach((term) => {
        expect(term.term.trim().length, `${path} key term`).toBeGreaterThan(0);
        expect(term.plain.trim().length, `${path} key term plain`).toBeGreaterThan(8);
      });
      lesson.sections.forEach((section) => {
        expect(section.title.trim().length, `${path} section title`).toBeGreaterThan(0);
        expect(section.body.trim().length, `${path} section body`).toBeGreaterThan(60);
      });
      lesson.docs.forEach((doc) => {
        expect(doc.href, `${path} doc href`).toMatch(/^https:\/\//);
        expect(doc.label.trim().length, `${path} doc label`).toBeGreaterThan(0);
      });
    },
  );

  it.each(topics.map((topic) => [topic.path] as const))(
    '%s has two valid quick-check questions',
    (path) => {
      const lesson = CSS_LESSONS[path];
      expect(lesson.checks.length, `${path} checks`).toBeGreaterThanOrEqual(2);
      lesson.checks.forEach((check, index) => {
        expect(check.question.trim().length, `${path} check ${index} question`).toBeGreaterThan(12);
        expect(check.options.length, `${path} check ${index} options`).toBeGreaterThanOrEqual(3);
        expect(new Set(check.options).size, `${path} check ${index} unique options`).toBe(check.options.length);
        expect(check.correctIndex, `${path} check ${index} correctIndex`).toBeGreaterThanOrEqual(0);
        expect(check.correctIndex, `${path} check ${index} correctIndex`).toBeLessThan(check.options.length);
        expect(check.explanation.trim().length, `${path} check ${index} explanation`).toBeGreaterThan(20);
      });
    },
  );

  it('does not leave placeholder copy in lesson material', () => {
    Object.entries(CSS_LESSONS).forEach(([path, lesson]) => {
      const combined = [
        lesson.bigIdea,
        lesson.analogy,
        lesson.tryIt,
        ...lesson.pitfalls,
        ...lesson.sections.map((section) => section.body),
      ].join(' ');
      expect(combined, `${path} placeholders`).not.toMatch(/lorem ipsum|TODO|TBD/i);
      expect(combined, `${path} undefined`).not.toMatch(/undefined/);
    });
  });
});
