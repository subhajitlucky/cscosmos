import { describe, expect, it } from 'vitest';
import { digitalChapters, getDigitalChapter } from './curriculum';
import { digitalLessons } from './lessons';
import { digitalProblems, getDigitalProblem } from './problems';
import {
  evalGate,
  fullAdder,
  halfAdder,
  minimizeSOP,
  rippleAdd,
  runFsm,
  stepDFlipFlop,
  stepJKFlipFlop,
  stepSrLatch,
  stepTFlipFlop,
  toSigned,
  TRAFFIC_FSM,
} from '../lib/boolean';

describe('digitalviz curriculum data', () => {
  it('contains 8 chapters with unique ids and sequential numbers', () => {
    expect(digitalChapters).toHaveLength(8);
    expect(new Set(digitalChapters.map((c) => c.id)).size).toBe(digitalChapters.length);
    expect(digitalChapters.map((c) => c.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('has a complete lesson for every chapter', () => {
    for (const chapter of digitalChapters) {
      const lesson = digitalLessons[chapter.id];
      expect(lesson, `missing lesson for ${chapter.id}`).toBeDefined();
      expect(lesson.chapterId).toBe(chapter.id);
      expect(lesson.plainEnglish.split(/\s+/).length).toBeLessThanOrEqual(40);
      expect(lesson.sections.length).toBeGreaterThanOrEqual(2);
      expect(
        lesson.sections.some((section) => Boolean(section.code)),
        `missing worked example for ${chapter.id}`,
      ).toBe(true);
      expect(lesson.keyTakeaways.length).toBeGreaterThan(0);
      expect(lesson.pitfalls.length).toBeGreaterThan(0);
      expect(lesson.focusPoints.length).toBeGreaterThan(0);
      expect(lesson.quiz.length).toBeGreaterThanOrEqual(3);
      for (const quiz of lesson.quiz) {
        expect(quiz.answer).toBeGreaterThanOrEqual(0);
        expect(quiz.answer).toBeLessThan(quiz.options.length);
      }
    }
  });

  it('has 24 valid drills, at least 3 per chapter', () => {
    expect(digitalProblems).toHaveLength(24);
    expect(new Set(digitalProblems.map((p) => p.id)).size).toBe(digitalProblems.length);
    expect(new Set(digitalProblems.map((p) => p.number)).size).toBe(digitalProblems.length);
    for (const chapter of digitalChapters) {
      const drills = digitalProblems.filter((p) => p.chapterId === chapter.id);
      expect(drills.length, `thin drills for ${chapter.id}`).toBeGreaterThanOrEqual(3);
    }
    for (const problem of digitalProblems) {
      expect(getDigitalChapter(problem.chapterId), `${problem.id} chapter`).toBeDefined();
      expect(problem.answer).toBeGreaterThanOrEqual(0);
      expect(problem.answer).toBeLessThan(problem.options.length);
      expect(problem.explanation.length).toBeGreaterThan(20);
      expect(getDigitalProblem(problem.id)).toBe(problem);
    }
  });
});

describe('boolean primitives', () => {
  it('evaluates gate truth tables', () => {
    expect(evalGate('AND', [true, true])).toBe(true);
    expect(evalGate('AND', [true, false])).toBe(false);
    expect(evalGate('OR', [false, false])).toBe(false);
    expect(evalGate('XOR', [true, false])).toBe(true);
    expect(evalGate('XOR', [true, true])).toBe(false);
    expect(evalGate('XNOR', [true, true])).toBe(true);
    expect(evalGate('NAND', [true, true])).toBe(false);
    expect(evalGate('NOT', [true])).toBe(false);
    expect(evalGate('BUF', [true])).toBe(true);
  });

  it('adds exhaustively correct 4-bit ripple sums with signed overflow flags', () => {
    for (let a = 0; a < 16; a += 1) {
      for (let b = 0; b < 16; b += 1) {
        const r = rippleAdd(a, b, 4);
        expect(r.sum).toBe((a + b) % 16);
        expect(r.carryOut).toBe(a + b >= 16);
        const signedSum = toSigned(a, 4) + toSigned(b, 4);
        expect(r.overflow).toBe(signedSum < -8 || signedSum > 7);
        expect(r.sumSigned).toBe(toSigned(a + b, 4));
      }
    }
    expect(halfAdder(true, true)).toEqual({ sum: false, carry: true });
    expect(fullAdder(true, true, true)).toEqual({ sum: true, carry: true });
    expect(fullAdder(true, false, true)).toEqual({ sum: false, carry: true });
  });
});

describe('Quine–McCluskey minimization', () => {
  it('minimizes Σm(0,2,4,6) to ¬C', () => {
    const r = minimizeSOP(3, [0, 2, 4, 6]);
    expect(r.expression).toBe('¬C');
    expect(r.cover).toHaveLength(1);
  });

  it('minimizes Σm(1,3) to B', () => {
    const r = minimizeSOP(2, [1, 3]);
    expect(r.expression).toBe('B');
  });

  it('finds the majority cover AB + AC + BC for Σm(3,5,6,7)', () => {
    const r = minimizeSOP(3, [3, 5, 6, 7]);
    expect(r.expression).toBe('A·B + A·C + B·C');
    expect(r.cover).toHaveLength(3);
  });

  it('uses don\u2019t-cares to enlarge groups (Σm(1,3) + d(5,7) → C)', () => {
    const r = minimizeSOP(3, [1, 3], [5, 7]);
    expect(r.expression).toBe('C');
  });

  it('handles empty and full functions', () => {
    expect(minimizeSOP(2, []).expression).toBe('0');
    expect(minimizeSOP(2, [0, 1, 2, 3]).expression).toBe('1');
  });
});

describe('sequential elements and FSM', () => {
  it('models SR latch set/reset/hold/forbidden', () => {
    expect(stepSrLatch({ q: false }, true, false).q).toBe(true);
    expect(stepSrLatch({ q: true }, false, true).q).toBe(false);
    expect(stepSrLatch({ q: true }, false, false).q).toBe(true);
    expect(stepSrLatch({ q: true }, true, true).q).toBe('X');
  });

  it('steps D/JK/T flip-flops per their characteristic tables', () => {
    expect(stepDFlipFlop(false, true, true)).toBe(true);
    expect(stepDFlipFlop(true, false, false)).toBe(true); // no edge → hold
    expect(stepJKFlipFlop(false, true, true)).toBe(true); // toggle
    expect(stepJKFlipFlop(true, true, true)).toBe(false); // toggle
    expect(stepJKFlipFlop(true, true, false)).toBe(true); // set
    expect(stepJKFlipFlop(true, false, true)).toBe(false); // reset
    expect(stepTFlipFlop(false, true)).toBe(true);
    expect(stepTFlipFlop(true, false)).toBe(true);
  });

  it('runs the traffic-light FSM through its cycle', () => {
    const trace = runFsm(TRAFFIC_FSM, ['tick', 'tick', 'tick', 'ped', 'tick']);
    expect(trace.states).toEqual(['GREEN', 'YELLOW', 'RED', 'GREEN', 'YELLOW', 'RED']);
    expect(trace.final).toBe('RED');
    const pedEarly = runFsm(TRAFFIC_FSM, ['ped']);
    expect(pedEarly.final).toBe('YELLOW');
  });
});
