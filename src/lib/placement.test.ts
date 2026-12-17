import { describe, expect, it } from 'vitest';
import { getCatalog } from './catalog-server';
import {
  PLACEMENT_BANK,
  PLACEMENT_LENGTH,
  buildPlacementResult,
  nextPlacementQuestion,
  scorePlacementAnswers,
  type PlacementAnswer,
} from './placement';

const catalog = getCatalog();

function answerQuestion(
  questionId: string,
  domain: PlacementAnswer['domain'],
  difficulty: PlacementAnswer['difficulty'],
  correct: boolean,
): PlacementAnswer {
  return { questionId, domain, difficulty, selected: correct ? 0 : 1, correct };
}

describe('adaptive placement engine', () => {
  it('ships a diverse question bank', () => {
    expect(PLACEMENT_BANK.length).toBeGreaterThanOrEqual(PLACEMENT_LENGTH * 2);
    const domains = new Set(PLACEMENT_BANK.map((question) => question.domain));
    expect(domains.size).toBe(8);
    const difficulties = new Set(PLACEMENT_BANK.map((question) => question.difficulty));
    expect(difficulties.size).toBe(3);
    for (const question of PLACEMENT_BANK) {
      expect(question.options.length).toBeGreaterThanOrEqual(3);
      expect(question.answer).toBeGreaterThanOrEqual(0);
      expect(question.answer).toBeLessThan(question.options.length);
    }
  });

  it('selects exactly eight unique questions', () => {
    const answers: PlacementAnswer[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < PLACEMENT_LENGTH; i += 1) {
      const question = nextPlacementQuestion(answers);
      expect(question).not.toBeNull();
      expect(seen.has(question!.id)).toBe(false);
      seen.add(question!.id);
      answers.push(
        answerQuestion(question!.id, question!.domain, question!.difficulty, i % 2 === 0),
      );
    }
    expect(nextPlacementQuestion(answers)).toBeNull();
    expect(seen.size).toBe(PLACEMENT_LENGTH);
  });

  it('escalates difficulty after correct answers and drops after misses', () => {
    const first = nextPlacementQuestion([])!;
    expect(first.difficulty).toBe('beginner');
    const second = nextPlacementQuestion([
      answerQuestion(first.id, first.domain, first.difficulty, true),
    ])!;
    expect(second.difficulty).toBe('intermediate');
    const third = nextPlacementQuestion([
      answerQuestion(first.id, first.domain, first.difficulty, true),
      answerQuestion(second.id, second.domain, second.difficulty, false),
    ])!;
    expect(third.difficulty).toBe('beginner');
  });

  it('scores strong and weak runs differently', () => {
    const strong: PlacementAnswer[] = [
      answerQuestion('a', 'fullstack', 'beginner', true),
      answerQuestion('b', 'dsa', 'intermediate', true),
      answerQuestion('c', 'corecs', 'advanced', true),
      answerQuestion('d', 'ai', 'advanced', true),
    ];
    const strongResult = scorePlacementAnswers(strong);
    expect(strongResult.score).toBe(100);
    expect(strongResult.level).toBe('Advanced');
    expect(strongResult.gaps).toEqual([]);
    expect(strongResult.strengths.length).toBe(4);

    const weak: PlacementAnswer[] = [
      answerQuestion('a', 'fullstack', 'beginner', false),
      answerQuestion('b', 'dsa', 'beginner', true),
      answerQuestion('c', 'corecs', 'beginner', false),
      answerQuestion('d', 'ai', 'intermediate', false),
    ];
    const weakResult = scorePlacementAnswers(weak);
    expect(weakResult.score).toBeLessThan(40);
    expect(weakResult.level).toBe('Foundation');
    expect(weakResult.gaps.length).toBeGreaterThan(0);
    expect(weakResult.focusDomain).toBeTruthy();
  });

  it('builds a catalog-backed plan from a focus area', () => {
    const answers: PlacementAnswer[] = [
      answerQuestion('a', 'fullstack', 'beginner', true),
      answerQuestion('b', 'dsa', 'beginner', false),
      answerQuestion('c', 'dsa', 'beginner', false),
      answerQuestion('d', 'security', 'beginner', true),
    ];
    const result = buildPlacementResult(answers, catalog, 1_700_000_000_000);
    expect(result.version).toBe(1);
    expect(result.completedAt).toBe(1_700_000_000_000);
    expect(result.recommendedPath.steps).toHaveLength(3);
    expect(result.recommendedPath.steps.every((step) => step.href.startsWith('/'))).toBe(true);
    expect(result.focusTopicSlug).toBeTruthy();
    expect(result.domains.map((entry) => entry.domain)).toEqual(
      expect.arrayContaining(['fullstack', 'dsa', 'security']),
    );
  });
});
