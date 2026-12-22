import { describe, expect, it } from 'vitest';
import { MLAI_DEPTH } from './depth';
import {
  CONCEPTS,
  CONCEPT_IDS,
  MLAI_CHAPTERS,
  conceptsByChapter,
  getChapter,
  getConcept,
  getConceptNeighbors,
} from './concepts';
import { MLAI_PROBLEMS, getMlaiProblem } from './problems';
import { MLAI_CHEATSHEET, MLAI_CHEAT_GROUPS } from './cheatsheet';
import { MLAI_FLASHCARDS, MLAI_FLASHCARD_CATEGORIES } from './flashcards';
import {
  aucFromCurve,
  computeBinaryMetrics,
  decisionGrid,
  initTinyNet,
  linearGradientStep,
  linearLoss,
  makeDataset,
  makeEvalSamples,
  makeLinearRegressionData,
  netAccuracy,
  netLoss,
  prCurve,
  rocCurve,
  splitDataset,
  trainNetEpoch,
} from '../lib/mlMath';
import {
  RAG_DOCS,
  RAG_SAMPLE_QUERIES,
  buildExtractiveAnswer,
  chunkDocuments,
  estimateTokens,
  retrieveChunks,
  tokenize,
} from '../lib/ragEngine';
import {
  GPU_PROFILES,
  simulateServing,
} from '../lib/servingModel';
import {
  EMPTY_PROBLEM_PROGRESS,
  normalizeProblemProgress,
  normalizeProgress,
  parseProblemProgress,
  parseProgress,
  readKnownCards,
  readProblemProgress,
  readProgress,
  serializeProgress,
} from '../lib/progress';

describe('mlai curriculum', () => {
  it('keeps 30 dossiers across five chapters of six', () => {
    expect(CONCEPTS).toHaveLength(30);
    expect(new Set(CONCEPTS.map((concept) => concept.id)).size).toBe(30);
    expect(MLAI_CHAPTERS).toHaveLength(5);
    for (const chapter of MLAI_CHAPTERS) {
      expect(conceptsByChapter(chapter.id), chapter.id).toHaveLength(6);
    }
    expect(getConcept('ml-problem-framing')?.chapter).toBe('framing');
    expect(getConcept('ml-system-design')?.chapter).toBe('production');
  });

  it('keeps every dossier complete and cross-linked', () => {
    for (const concept of CONCEPTS) {
      expect(concept.summary.length, concept.id).toBeGreaterThan(50);
      expect(concept.mentalModel.length, concept.id).toBeGreaterThan(100);
      expect(concept.whyItMatters.length, concept.id).toBeGreaterThan(50);
      expect(concept.mechanism, concept.id).toHaveLength(4);
      for (const step of concept.mechanism) {
        expect(step.title.length, concept.id).toBeGreaterThan(3);
        expect(step.detail.length, concept.id).toBeGreaterThan(35);
      }
      expect(concept.code.code.length, concept.id).toBeGreaterThan(30);
      expect(concept.pitfalls.length, concept.id).toBeGreaterThanOrEqual(2);
      expect(concept.failureModes.length, concept.id).toBeGreaterThanOrEqual(2);
      for (const failure of concept.failureModes) {
        expect(failure.symptom.length, concept.id).toBeGreaterThan(10);
        expect(failure.cause.length, concept.id).toBeGreaterThan(10);
        expect(failure.fix.length, concept.id).toBeGreaterThan(10);
      }
      expect(concept.keyTerms.length, concept.id).toBeGreaterThanOrEqual(3);
      expect(concept.quiz.options, concept.id).toHaveLength(4);
      expect(concept.quiz.answer, concept.id).toBeGreaterThanOrEqual(0);
      expect(concept.quiz.answer, concept.id).toBeLessThan(4);
      expect(concept.interview.answer.length, concept.id).toBeGreaterThan(50);
      expect(concept.related.length, concept.id).toBeGreaterThanOrEqual(2);
      expect(concept.related, concept.id).not.toContain(concept.id);
      for (const relatedId of concept.related) {
        expect(CONCEPT_IDS.has(relatedId), `${concept.id} -> ${relatedId}`).toBe(true);
      }
      expect(concept.labRef.href.startsWith('/'), concept.id).toBe(true);
      expect(concept.minutes, concept.id).toBeGreaterThan(15);
    }
  });

  it('includes deep technical explanations, math, worked examples, and extra practice for every dossier', () => {
    expect(Object.keys(MLAI_DEPTH).sort()).toEqual(
      CONCEPTS.map((concept) => concept.id).sort(),
    );

    for (const chapter of MLAI_CHAPTERS) {
      expect(chapter.primer.length, chapter.id).toBeGreaterThanOrEqual(2);
      for (const paragraph of chapter.primer) {
        expect(paragraph.length, chapter.id).toBeGreaterThan(120);
      }
      expect(chapter.keyIdeas.length, chapter.id).toBeGreaterThanOrEqual(4);
    }

    for (const concept of CONCEPTS) {
      expect(concept.technical.length, concept.id).toBeGreaterThanOrEqual(3);
      expect(
        concept.technical.some((section) => section.formula),
        `${concept.id} formula`,
      ).toBe(true);
      for (const section of concept.technical) {
        expect(section.title.length, concept.id).toBeGreaterThan(15);
        expect(section.paragraphs.length, `${concept.id}: ${section.title}`).toBeGreaterThanOrEqual(2);
        for (const paragraph of section.paragraphs) {
          expect(paragraph.length, `${concept.id}: ${section.title}`).toBeGreaterThan(140);
        }
        if (section.formula) {
          expect(section.formula.label.length, concept.id).toBeGreaterThan(8);
          expect(section.formula.expression.length, concept.id).toBeGreaterThan(8);
          expect(section.formula.note.length, concept.id).toBeGreaterThan(30);
        }
      }

      expect(concept.workedExample.title.length, concept.id).toBeGreaterThan(10);
      expect(concept.workedExample.problem.length, concept.id).toBeGreaterThan(80);
      expect(concept.workedExample.steps.length, concept.id).toBeGreaterThanOrEqual(3);
      expect(concept.workedExample.result.length, concept.id).toBeGreaterThan(60);
      expect(concept.workedExample.takeaway.length, concept.id).toBeGreaterThan(40);
      expect(concept.extraCode.code.length, concept.id).toBeGreaterThan(80);
      expect(concept.extraCode.label.length, concept.id).toBeGreaterThan(10);
      expect(concept.pitfalls.length, concept.id).toBeGreaterThanOrEqual(4);
      expect(concept.failureModes.length, concept.id).toBeGreaterThanOrEqual(3);
      expect(concept.keyTerms.length, concept.id).toBeGreaterThanOrEqual(6);
    }
  });

  it('keeps valid chapter checkpoints and navigation', () => {
    for (const chapter of MLAI_CHAPTERS) {
      expect(chapter.gate.options).toHaveLength(4);
      expect(chapter.gate.answer).toBeGreaterThanOrEqual(0);
      expect(chapter.gate.answer).toBeLessThan(4);
      expect(chapter.gate.explanation.length).toBeGreaterThan(30);
      expect(getChapter(chapter.id).id).toBe(chapter.id);
    }
    const first = getConceptNeighbors('ml-problem-framing');
    expect(first.prev).toBeNull();
    expect(first.next?.id).toBe('data-splits-leakage');
    const last = getConceptNeighbors('ml-system-design');
    expect(last.prev?.id).toBe('gpu-cost-performance');
    expect(last.next).toBeNull();
  });

  it('keeps 12 incident files, 18 recipes and 18 recall cards valid', () => {
    expect(MLAI_PROBLEMS).toHaveLength(12);
    expect(new Set(MLAI_PROBLEMS.map((problem) => problem.id)).size).toBe(12);
    for (const problem of MLAI_PROBLEMS) {
      expect(problem.options, problem.id).toHaveLength(4);
      expect(problem.answer, problem.id).toBeGreaterThanOrEqual(0);
      expect(problem.answer, problem.id).toBeLessThan(4);
      expect(problem.evidence.length, problem.id).toBeGreaterThanOrEqual(3);
      expect(problem.fixes.length, problem.id).toBeGreaterThanOrEqual(3);
      expect(problem.explanation.length, problem.id).toBeGreaterThan(60);
      for (const relatedId of problem.related) {
        expect(CONCEPT_IDS.has(relatedId), `${problem.id} -> ${relatedId}`).toBe(true);
      }
    }
    expect(getMlaiProblem('mp-03-accuracy-rare-fraud')?.chapter).toBe('framing');

    expect(MLAI_CHEAT_GROUPS).toHaveLength(4);
    expect(MLAI_CHEATSHEET).toHaveLength(18);
    const groupIds = new Set(MLAI_CHEAT_GROUPS.map((group) => group.id));
    for (const cheat of MLAI_CHEATSHEET) {
      expect(groupIds.has(cheat.group), cheat.id).toBe(true);
      expect(cheat.code.length, cheat.id).toBeGreaterThan(20);
      expect(cheat.note.length, cheat.id).toBeGreaterThan(20);
    }

    expect(MLAI_FLASHCARDS).toHaveLength(18);
    expect(MLAI_FLASHCARD_CATEGORIES).toContain('All');
    for (const card of MLAI_FLASHCARDS) {
      expect(CONCEPT_IDS.has(card.conceptId), card.id).toBe(true);
      expect(card.front.length, card.id).toBeGreaterThan(10);
      expect(card.back.length, card.id).toBeGreaterThan(30);
    }
  });
});

describe('mlai math & simulation', () => {
  it('converges linear regression with a stable learning rate and diverges at a high one', () => {
    const data = makeLinearRegressionData(7, 18);
    const initial = linearLoss(data, 0, 0);
    let w = 0;
    let b = 0;
    for (let i = 0; i < 160; i += 1) {
      const result = linearGradientStep(data, w, b, 0.18);
      expect(result.diverged).toBe(false);
      w = result.w;
      b = result.b;
    }
    expect(linearLoss(data, w, b)).toBeLessThan(initial * 0.25);
    expect(w).toBeGreaterThan(0.6);
    expect(w).toBeLessThan(1.2);

    let highW = 0;
    let highB = 0;
    let diverged = false;
    for (let i = 0; i < 40; i += 1) {
      const result = linearGradientStep(data, highW, highB, 1.4);
      highW = result.w;
      highB = result.b;
      if (result.diverged) {
        diverged = true;
        break;
      }
    }
    expect(diverged).toBe(true);
  });

  it('creates deterministic 2D datasets and a finite decision grid', () => {
    const kinds = ['gaussian', 'circles', 'xor', 'spiral'] as const;
    for (const kind of kinds) {
      const data = makeDataset(kind, 42);
      expect(data.length).toBeGreaterThan(100);
      const { train, val } = splitDataset(data);
      expect(train.length + val.length).toBe(data.length);
      expect(val.length).toBeGreaterThan(10);
      for (const point of data) {
        expect(point.label === 0 || point.label === 1).toBe(true);
        expect(Math.abs(point.x)).toBeLessThanOrEqual(1.35);
        expect(Math.abs(point.y)).toBeLessThanOrEqual(1.35);
      }
    }
  });

  it('trains a tiny neural network locally and reduces loss on XOR', () => {
    const data = makeDataset('xor', 42);
    const { train, val } = splitDataset(data);
    let net = initTinyNet(6, 'tanh', 42);
    const initialLoss = netLoss(net, train);
    for (let epoch = 0; epoch < 250; epoch += 1) {
      const result = trainNetEpoch(net, train, 1.0, 0);
      net = result.net;
      expect(result.diverged).toBe(false);
    }
    const finalLoss = netLoss(net, train);
    expect(finalLoss).toBeLessThan(initialLoss * 0.5);
    expect(netAccuracy(net, train)).toBeGreaterThan(0.78);
    const grid = decisionGrid(net, 12);
    expect(grid).toHaveLength(12);
    expect(grid[0]).toHaveLength(12);
    expect(grid.flat().every((value) => value >= 0 && value <= 1)).toBe(true);
    expect(val.length).toBeGreaterThan(0);
  });

  it('computes confusion metrics, ROC and PR curves correctly', () => {
    const rare = makeEvalSamples('rare');
    const positives = rare.filter((sample) => sample.label === 1).length;
    expect(positives / rare.length).toBeLessThan(0.13);
    const high = computeBinaryMetrics(rare, 0.99);
    expect(high.fp).toBe(0);
    expect(high.recall).toBeLessThan(0.2);
    const low = computeBinaryMetrics(rare, 0.05);
    expect(low.recall).toBeGreaterThan(high.recall);
    const roc = rocCurve(rare);
    expect(roc[0]).toEqual({ x: 0, y: 0 });
    expect(roc[roc.length - 1]).toEqual({ x: 1, y: 1 });
    const auc = aucFromCurve(roc, 'roc');
    expect(auc).toBeGreaterThan(0.75);
    expect(auc).toBeLessThanOrEqual(1);
    const pr = prCurve(rare);
    expect(aucFromCurve(pr, 'pr')).toBeGreaterThan(0.3);
  });
});

describe('mlai rag engine', () => {
  const chunks = chunkDocuments(RAG_DOCS, 42, 10);

  it('tokenizes, estimates tokens and chunks the corpus deterministically', () => {
    expect(tokenize('What is the refund window?')).toContain('refund');
    expect(estimateTokens('one two three four five')).toBeGreaterThan(0);
    expect(RAG_DOCS).toHaveLength(10);
    expect(chunks.length).toBeGreaterThan(RAG_DOCS.length);
    expect(new Set(chunks.map((chunk) => chunk.id)).size).toBe(chunks.length);
  });

  it('retrieves the right policy document for each sample query', () => {
    const expectations: Record<string, string> = {
      [RAG_SAMPLE_QUERIES[0]]: 'refund-policy',
      [RAG_SAMPLE_QUERIES[1]]: 'sla',
      [RAG_SAMPLE_QUERIES[2]]: 'data-retention',
      [RAG_SAMPLE_QUERIES[3]]: 'api-limits',
      [RAG_SAMPLE_QUERIES[4]]: 'ai-features',
    };
    for (const [query, expectedDoc] of Object.entries(expectations)) {
      const results = retrieveChunks(query, chunks, {
        topK: 4,
        hybrid: true,
        rerank: true,
      });
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].docId, query).toBe(expectedDoc);
    }
  });

  it('builds an extractive grounded answer with citations and supports abstention', () => {
    const results = retrieveChunks(RAG_SAMPLE_QUERIES[0], chunks, {
      topK: 4,
      hybrid: true,
      rerank: true,
    });
    const answer = buildExtractiveAnswer(RAG_SAMPLE_QUERIES[0], results);
    expect(answer.grounded).toBe(true);
    expect(answer.snippets.length).toBeGreaterThan(0);
    expect(answer.tokensEstimate).toBeGreaterThan(10);
    expect(answer.snippets[0].sourceTitle).toBe('Refund & Cancellation Policy');

    const irrelevant = retrieveChunks('zzzz qqqq xxxx', chunks, { topK: 2 });
    const emptyAnswer = buildExtractiveAnswer('zzzz qqqq xxxx', irrelevant);
    expect(emptyAnswer.grounded).toBe(false);
  });
});

describe('mlai serving model', () => {
  it('rejects a 70B FP16 model on a 24GB A10G but fits INT4 on H100', () => {
    const a10g = GPU_PROFILES.find((gpu) => gpu.id === 'a10g')!;
    const h100 = GPU_PROFILES.find((gpu) => gpu.id === 'h100')!;
    const oom = simulateServing({
      gpuId: a10g.id,
      modelB: 70,
      precision: 'fp16',
      batchSize: 4,
      cacheHit: 0,
    });
    expect(oom.fits).toBe(false);
    expect(oom.costPerMillion).toBe(Infinity);
    const fits = simulateServing({
      gpuId: h100.id,
      modelB: 70,
      precision: 'int4',
      batchSize: 4,
      cacheHit: 0.2,
    });
    expect(fits.fits).toBe(true);
    expect(fits.p95LatencyMs).toBeGreaterThan(0);
    expect(fits.costPerMillion).toBeGreaterThan(0);
  });

  it('improves cost with cache hits and throughput with batching', () => {
    const base = {
      gpuId: 'a10g',
      modelB: 7 as const,
      precision: 'fp16' as const,
      batchSize: 1,
      cacheHit: 0,
    };
    const noCache = simulateServing(base);
    const cached = simulateServing({ ...base, cacheHit: 0.5 });
    expect(cached.costPerMillion).toBeLessThan(noCache.costPerMillion);
    expect(cached.effectiveTps).toBeGreaterThan(noCache.effectiveTps);

    const batched = simulateServing({ ...base, batchSize: 16 });
    expect(batched.totalTps).toBeGreaterThan(noCache.totalTps);
    const quantized = simulateServing({ ...base, precision: 'int4' });
    expect(quantized.p95LatencyMs).toBeLessThan(noCache.p95LatencyMs);
  });
});

describe('mlai progress helpers', () => {
  it('normalizes malformed progress and problem progress', () => {
    expect(normalizeProgress(null)).toEqual({
      reviewed: [],
      clearedChapters: [],
      quizPassed: [],
    });
    expect(
      normalizeProgress({
        reviewed: ['ml-problem-framing', 'ml-problem-framing', '', 5],
        clearedChapters: ['framing'],
        quizPassed: 'bad',
      }),
    ).toEqual({
      reviewed: ['ml-problem-framing'],
      clearedChapters: ['framing'],
      quizPassed: [],
    });
    expect(parseProgress('{bad')).toEqual({
      reviewed: [],
      clearedChapters: [],
      quizPassed: [],
    });
    expect(
      parseProgress(
        serializeProgress({
          reviewed: ['a'],
          clearedChapters: [],
          quizPassed: ['a'],
        }),
      ),
    ).toEqual({ reviewed: ['a'], clearedChapters: [], quizPassed: ['a'] });

    expect(normalizeProblemProgress(null)).toEqual(EMPTY_PROBLEM_PROGRESS);
    expect(parseProblemProgress('not-json')).toEqual(EMPTY_PROBLEM_PROGRESS);
    expect(
      normalizeProblemProgress({
        solved: ['mp-01-target-leak', 'mp-01-target-leak'],
        answers: { 'mp-01-target-leak': 1, bad: 'x', huge: 99 },
      }),
    ).toEqual({ solved: ['mp-01-target-leak'], answers: { 'mp-01-target-leak': 1 } });
  });

  it('returns safe empty server-side storage reads', () => {
    expect(readProgress()).toEqual({
      reviewed: [],
      clearedChapters: [],
      quizPassed: [],
    });
    expect(readProblemProgress()).toEqual(EMPTY_PROBLEM_PROGRESS);
    expect(readKnownCards()).toEqual([]);
  });
});
