import { describe, expect, it } from 'vitest';
import { archChapters, getArchChapter } from './curriculum';
import { archLessons } from './lessons';
import { archProblems, getArchProblem } from './problems';
import { PIPELINE_PRESETS, simulatePipeline } from '../lib/pipeline';
import { amat, simulateCache } from '../lib/cache';
import { BRANCH_TRACES, runBranchTrace } from '../lib/branch';
import { INITIAL_COHERENCE, stepCoherence } from '../lib/coherence';
import { decodeFields, encodeB, encodeI, encodeR, toHex32 } from '../lib/riscv';

describe('archviz curriculum data', () => {
  it('contains 8 chapters with unique ids and sequential numbers', () => {
    expect(archChapters).toHaveLength(8);
    expect(new Set(archChapters.map((c) => c.id)).size).toBe(archChapters.length);
    expect(archChapters.map((c) => c.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('has a complete lesson for every chapter', () => {
    for (const chapter of archChapters) {
      const lesson = archLessons[chapter.id];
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
    expect(archProblems).toHaveLength(24);
    expect(new Set(archProblems.map((p) => p.id)).size).toBe(archProblems.length);
    expect(new Set(archProblems.map((p) => p.number)).size).toBe(archProblems.length);
    for (const chapter of archChapters) {
      const drills = archProblems.filter((p) => p.chapterId === chapter.id);
      expect(drills.length, `thin drills for ${chapter.id}`).toBeGreaterThanOrEqual(3);
    }
    for (const problem of archProblems) {
      expect(getArchChapter(problem.chapterId), `${problem.id} chapter`).toBeDefined();
      expect(problem.answer).toBeGreaterThanOrEqual(0);
      expect(problem.answer).toBeLessThan(problem.options.length);
      expect(problem.explanation.length).toBeGreaterThan(20);
      expect(getArchProblem(problem.id)).toBe(problem);
    }
  });
});

describe('pipeline simulator', () => {
  it('runs independent instructions at ideal rate either way', () => {
    const instrs = PIPELINE_PRESETS.independent.instructions;
    const fwd = simulatePipeline(instrs, { forwarding: true });
    const nofwd = simulatePipeline(instrs, { forwarding: false });
    expect(fwd.totalCycles).toBe(8);
    expect(nofwd.totalCycles).toBe(8);
    expect(fwd.idealCycles).toBe(8);
  });

  it('forwarding eliminates RAW stalls on the dependent chain', () => {
    const instrs = PIPELINE_PRESETS.dependent.instructions;
    const fwd = simulatePipeline(instrs, { forwarding: true });
    const nofwd = simulatePipeline(instrs, { forwarding: false });
    expect(fwd.totalCycles).toBe(8);
    expect(fwd.stallCycles).toBe(0);
    expect(nofwd.totalCycles).toBe(14);
  });

  it('charges exactly one bubble for an isolated load-use pair', () => {
    const pair = [
      { id: 'l1', text: 'LW R1,0(R2)', reads: ['R2'], writes: ['R1'], isLoad: true },
      { id: 'a1', text: 'ADD R3,R1,R4', reads: ['R1', 'R4'], writes: ['R3'] },
    ];
    const fwd = simulatePipeline(pair, { forwarding: true });
    expect(fwd.totalCycles).toBe(7);
    expect(fwd.placed[1].stallsBeforeEx).toBe(1);
  });
});

describe('cache simulator', () => {
  it('misses compulsory on first sweep and hits on the second', () => {
    const sweep = Array.from({ length: 24 }, (_, i) => i * 16);
    const r = simulateCache([...sweep, ...sweep], { numSets: 64, ways: 1, blockSize: 16 });
    expect(r.misses).toBe(24);
    expect(r.hits).toBe(24);
  });

  it('thrashes a cyclic working set through a tiny direct-mapped cache', () => {
    const addrs = Array.from({ length: 24 }, (_, i) => (i % 8) * 128 + i);
    const r = simulateCache(addrs, { numSets: 4, ways: 1, blockSize: 16 });
    expect(r.hits).toBe(0);
    expect(r.misses).toBe(24);
  });

  it('computes AMAT', () => {
    expect(amat(1, 200, 0.03)).toBeCloseTo(7);
    expect(amat(1, 100, 0.05)).toBeCloseTo(6);
  });
});

describe('branch predictor', () => {
  it('learns a loop after one entry miss (8/10, static-taken 9/10)', () => {
    const r = runBranchTrace(BRANCH_TRACES.loop.outcomes, 8);
    expect(r.correct).toBe(8);
    expect(r.total).toBe(10);
    expect(r.staticTakenAccuracy).toBeCloseTo(0.9);
  });

  it('scores zero on perfectly alternating outcomes', () => {
    const r = runBranchTrace(BRANCH_TRACES.alternating.outcomes, 8);
    expect(r.correct).toBe(0);
  });
});

describe('MESI coherence', () => {
  it('walks E → S → M → S with correct bus transactions and writebacks', () => {
    let state = INITIAL_COHERENCE;
    const seq = [
      { core: 0 as const, op: 'read' as const },
      { core: 1 as const, op: 'read' as const },
      { core: 0 as const, op: 'write' as const },
      { core: 1 as const, op: 'read' as const },
    ];
    const buses: string[] = [];
    const states: string[] = [];
    for (const a of seq) {
      const step = stepCoherence(state, a);
      state = step.state;
      buses.push(step.bus);
      states.push(`${state.core0}/${state.core1}`);
    }
    expect(states).toEqual(['E/I', 'S/S', 'M/I', 'S/S']);
    expect(buses[1]).toContain('BusRd');
    expect(buses[2]).toContain('BusUpgr');
    expect(state.memoryVersion).toBe(2);
  });
});

describe('RISC-V codec', () => {
  it('encodes ADD x5,x6,x7 to the canonical word', () => {
    const word = encodeR({ funct7: 0, rs2: 7, rs1: 6, funct3: 0, rd: 5 });
    expect(toHex32(word)).toBe('0x007302B3');
    const d = decodeFields(word);
    expect(d.rd).toBe(5);
    expect(d.rs1).toBe(6);
    expect(d.rs2).toBe(7);
  });

  it('encodes ADDI x5,x6,-1 with sign-extended immediate', () => {
    const word = encodeI({ imm: -1, rs1: 6, funct3: 0, rd: 5, opcode: 0x13 });
    expect(toHex32(word)).toBe('0xFFF30293');
    expect(decodeFields(word).immI).toBe(-1);
  });

  it('round-trips a backward branch offset', () => {
    const word = encodeB({ imm: -8, rs2: 7, rs1: 6, funct3: 0 });
    expect(decodeFields(word).immB).toBe(-8);
    expect(decodeFields(word).opcode).toBe(0x63);
  });
});
