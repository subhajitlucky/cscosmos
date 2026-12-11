import { describe, expect, it } from 'vitest';
import { memChapters, getMemChapter } from './curriculum';
import { memLessons } from './lessons';
import { memProblems, getMemProblem } from './problems';
import { HeapSim, routeForSize } from '../lib/heapSim';

describe('memviz curriculum data', () => {
  it('contains 6 chapters with unique ids and sequential numbers', () => {
    expect(memChapters).toHaveLength(6);
    expect(new Set(memChapters.map((c) => c.id)).size).toBe(memChapters.length);
    expect(memChapters.map((c) => c.number)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('has a complete lesson for every chapter', () => {
    for (const chapter of memChapters) {
      const lesson = memLessons[chapter.id];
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

  it('has 18 valid drills, at least 3 per chapter', () => {
    expect(memProblems).toHaveLength(18);
    expect(new Set(memProblems.map((p) => p.id)).size).toBe(memProblems.length);
    expect(new Set(memProblems.map((p) => p.number)).size).toBe(memProblems.length);
    for (const chapter of memChapters) {
      const drills = memProblems.filter((p) => p.chapterId === chapter.id);
      expect(drills.length, `thin drills for ${chapter.id}`).toBeGreaterThanOrEqual(3);
    }
    for (const problem of memProblems) {
      expect(getMemChapter(problem.chapterId), `${problem.id} chapter`).toBeDefined();
      expect(problem.answer).toBeGreaterThanOrEqual(0);
      expect(problem.answer).toBeLessThan(problem.options.length);
      expect(problem.explanation.length).toBeGreaterThan(20);
      expect(getMemProblem(problem.id)).toBe(problem);
    }
  });
});

describe('heap simulator', () => {
  it('routes by size and reuses tcache exact classes', () => {
    const sim = new HeapSim();
    expect(sim.alloc(6, 'A')).toBe('top');
    expect(sim.alloc(4, 'B')).toBe('top');
    expect(sim.alloc(10, 'C')).toBe('top');
    expect(sim.alloc(6, 'D')).toBe('top');
    expect(sim.freeByLabel('B')).toContain('tcache');
    expect(sim.alloc(4, 'E')).toBe('tcache');
  });

  it('coalesces general frees and splits the top chunk', () => {
    const sim = new HeapSim();
    sim.alloc(6, 'A');
    sim.alloc(4, 'B');
    sim.alloc(10, 'C');
    sim.alloc(6, 'D');
    sim.freeByLabel('B');
    sim.alloc(4, 'E');
    expect(sim.freeByLabel('C')).toContain('smallbin');
    expect(sim.freeByLabel('A')).toContain('tcache');
    expect(sim.alloc(20, 'F')).toBe('top');

    const snap = sim.snapshot();
    expect(snap.blocks.reduce((n, b) => n + b.size, 0)).toBe(64);
    expect(snap.metrics.usedUnits).toBe(30); // E4 + D6 + F20
    expect(snap.metrics.freeUnits).toBe(34); // A6 (tcache) + C10 (smallbin) + top18
    expect(snap.metrics.largestFree).toBe(18);
    expect(snap.metrics.externalFrag).toBeCloseTo(1 - 18 / 34, 5);
  });

  it('serves large requests from mmap regions outside the heap', () => {
    const sim = new HeapSim();
    expect(sim.alloc(40, 'HUGE')).toBe('mmap');
    const snap = sim.snapshot();
    expect(snap.mmapRegions).toEqual([{ label: 'HUGE', size: 40 }]);
    expect(snap.metrics.usedUnits).toBe(0);
  });

  it('merges a freed block with both free neighbours', () => {
    const sim = new HeapSim();
    sim.alloc(10, 'X');
    sim.alloc(16, 'Y');
    sim.alloc(10, 'Z');
    sim.freeByLabel('X'); // 10u → smallbin, not tcache (>8u)
    sim.freeByLabel('Z'); // coalesces with top? Z neighbours: Y used left, top right → merges into top? start36+10=46..54? top starts 36 → Z touches top → merges to top-side
    const res = sim.freeByLabel('Y'); // 16u between X-free and Z/top-free → triple merge
    expect(res).toContain('coalesced');
    const snap = sim.snapshot();
    const freeTotal = snap.blocks.filter((b) => b.free).reduce((n, b) => n + b.size, 0);
    expect(freeTotal).toBe(64);
    expect(snap.blocks).toHaveLength(1);
    expect(snap.blocks[0].bin).toBe('top');
  });

  it('routes sizes to the documented paths (sim scale)', () => {
    expect(routeForSize(2)).toBe('tcache');
    expect(routeForSize(16)).toBe('smallbins');
    expect(routeForSize(31)).toBe('smallbins');
    expect(routeForSize(32)).toBe('mmap');
    expect(routeForSize(64)).toBe('mmap');
  });
});
