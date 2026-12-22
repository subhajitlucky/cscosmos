import { describe, expect, it } from 'vitest';
import {
  CONCEPT_CATEGORIES,
  CONCEPT_CHAPTERS,
  CONCEPT_IDS,
  concepts,
  conceptsByChapter,
  getChapter,
  getConcept,
  getConceptNeighbors,
} from './concepts';
import {
  LAB_MISSIONS,
  SCENARIOS,
  computeMetrics,
  createInitialState,
  evaluateMissions,
  shortAz,
  stepSimulation,
  type SimulationData,
} from '../lib/cloudSimulation';
import {
  CLOUD_PROGRESS_KEY,
  EMPTY_PROGRESS,
  normalizeMissionIds,
  normalizeProgress,
  parseProgress,
  readLabMissions,
  readProgress,
  serializeProgress,
} from '../lib/progress';

describe('cloudcosmos curriculum', () => {
  it('keeps 29 concepts across six chapters and seven categories', () => {
    expect(concepts).toHaveLength(29);
    expect(new Set(concepts.map((concept) => concept.id)).size).toBe(29);
    expect(CONCEPT_CHAPTERS).toHaveLength(6);
    expect(CONCEPT_CATEGORIES).toHaveLength(7);
    for (const chapter of CONCEPT_CHAPTERS) {
      expect(conceptsByChapter(chapter.id).length, chapter.id).toBeGreaterThan(0);
    }
    const total = CONCEPT_CHAPTERS.reduce(
      (sum, chapter) => sum + conceptsByChapter(chapter.id).length,
      0,
    );
    expect(total).toBe(concepts.length);
  });

  it('gives every concept a complete, cross-linked dossier', () => {
    for (const concept of concepts) {
      expect(concept.shortDefinition.length, concept.id).toBeGreaterThan(35);
      expect(concept.content.length, concept.id).toBeGreaterThan(120);
      expect(concept.whyItMatters.length, concept.id).toBeGreaterThan(50);
      expect(concept.howItWorks, concept.id).toHaveLength(4);
      for (const step of concept.howItWorks) {
        expect(step.title.length, concept.id).toBeGreaterThan(3);
        expect(step.detail.length, concept.id).toBeGreaterThan(30);
      }
      expect(concept.snippet.code.length, concept.id).toBeGreaterThan(20);
      expect(concept.snippet.label.length, concept.id).toBeGreaterThan(5);
      expect(concept.misconceptions.length, concept.id).toBeGreaterThanOrEqual(2);
      expect(concept.tradeoffs.length, concept.id).toBeGreaterThanOrEqual(2);
      expect(concept.failureModes.length, concept.id).toBeGreaterThanOrEqual(2);
      for (const failure of concept.failureModes) {
        expect(failure.symptom.length, concept.id).toBeGreaterThan(10);
        expect(failure.cause.length, concept.id).toBeGreaterThan(10);
        expect(failure.fix.length, concept.id).toBeGreaterThan(10);
      }
      expect(concept.keyTerms.length, concept.id).toBeGreaterThanOrEqual(2);
      expect(concept.quiz.options, concept.id).toHaveLength(4);
      expect(concept.quiz.answer, concept.id).toBeGreaterThanOrEqual(0);
      expect(concept.quiz.answer, concept.id).toBeLessThan(4);
      expect(concept.quiz.explanation.length, concept.id).toBeGreaterThan(25);
      expect(concept.interview.answer.length, concept.id).toBeGreaterThan(40);
      expect(concept.labHint.length, concept.id).toBeGreaterThan(20);
      expect(concept.minutes, concept.id).toBeGreaterThan(0);
      expect(concept.tags.length, concept.id).toBeGreaterThanOrEqual(2);
      expect(concept.visualizer.length, concept.id).toBeGreaterThanOrEqual(2);
      expect(concept.related.length, concept.id).toBeGreaterThanOrEqual(2);
      expect(concept.related, concept.id).not.toContain(concept.id);
      for (const relatedId of concept.related) {
        expect(CONCEPT_IDS.has(relatedId), `${concept.id} -> ${relatedId}`).toBe(true);
      }
    }
  });

  it('keeps valid chapter checkpoints and lookups', () => {
    for (const chapter of CONCEPT_CHAPTERS) {
      expect(chapter.gate.options).toHaveLength(4);
      expect(chapter.gate.answer).toBeGreaterThanOrEqual(0);
      expect(chapter.gate.answer).toBeLessThan(4);
      expect(chapter.gate.explanation.length).toBeGreaterThan(30);
      expect(getChapter(chapter.id).id).toBe(chapter.id);
    }
    expect(getConcept('asg-concept')?.title).toBe('Auto Scaling Groups');
    expect(getConcept('does-not-exist')).toBeUndefined();
    const first = getConceptNeighbors('cloud-computing');
    expect(first.prev).toBeNull();
    expect(first.next?.id).toBe('regions-azs');
    const last = getConceptNeighbors('monolith-microservices');
    expect(last.prev?.id).toBe('cost-performance');
    expect(last.next).toBeNull();
  });
});

describe('cloudcosmos simulation engine', () => {
  it('computes steady-state metrics from the original capacity baseline', () => {
    const state = createInitialState('steady', 0);
    expect(state.metrics.cpuUtilization).toBe(50);
    expect(state.metrics.latency).toBe(18);
    expect(state.metrics.errorRate).toBe(0);
    expect(state.metrics.activeSessions).toBe(200);
    expect(state.metrics.dbLoad).toBe(44);
    expect(state.metrics.costPerHour).toBe(0.2);
    expect(state.instances).toHaveLength(2);
  });

  it('reports failure when no healthy instance can serve traffic', () => {
    const state: SimulationData = {
      ...createInitialState('steady', 0),
      instances: createInitialState('steady', 0).instances.map((instance) => ({
        ...instance,
        status: 'unhealthy' as const,
      })),
    };
    const metrics = computeMetrics(state);
    expect(metrics.errorRate).toBe(100);
    expect(metrics.latency).toBe(999);
    expect(metrics.cpuUtilization).toBe(0);
  });

  it('lets cache and read replicas reduce latency and database load', () => {
    const base = {
      instances: createInitialState('steady', 0).instances,
      trafficRate: 45,
      cacheEnabled: false,
      readReplicaEnabled: false,
    };
    const plain = computeMetrics(base);
    const cached = computeMetrics({
      ...base,
      cacheEnabled: true,
      readReplicaEnabled: true,
    });
    expect(cached.latency).toBeLessThan(plain.latency);
    expect(cached.dbLoad).toBeLessThan(plain.dbLoad);
    expect(cached.cpuUtilization).toBe(plain.cpuUtilization);
  });

  it('boots initializing instances after the 3 second health-check window', () => {
    const base = createInitialState('steady', 0);
    const state: SimulationData = {
      ...base,
      instances: [
        ...base.instances,
        {
          id: 'i-3',
          status: 'initializing',
          az: 'us-east-1c',
          load: 0,
          createdAt: 1000,
        },
      ],
      nextInstanceSeq: 3,
    };
    const tooEarly = stepSimulation(state, 3999);
    expect(tooEarly.state.instances.find((instance) => instance.id === 'i-3')?.status).toBe(
      'initializing',
    );
    const booted = stepSimulation(state, 4000);
    expect(booted.state.instances.find((instance) => instance.id === 'i-3')?.status).toBe(
      'healthy',
    );
    expect(booted.events.some((event) => event.message.includes('passed health checks'))).toBe(
      true,
    );
  });

  it('scales out above the target CPU and records auto scale events', () => {
    const state = createInitialState('flash-sale', 0);
    expect(state.autoScalingEnabled).toBe(true);
    expect(state.metrics.cpuUtilization).toBe(100);

    const first = stepSimulation(state, 3000);
    expect(first.state.instances).toHaveLength(3);
    expect(first.state.autoScaleEvents).toBe(1);
    expect(first.events.some((event) => event.message.startsWith('Scale-out'))).toBe(true);

    const second = stepSimulation(first.state, 6000);
    expect(second.state.autoScaleEvents).toBe(2);
    expect(second.state.instances.length).toBeGreaterThanOrEqual(4);
    expect(
      second.state.instances.filter((instance) => instance.status === 'healthy').length,
    ).toBeGreaterThanOrEqual(3);
  });

  it('replaces unhealthy instances in offline AZs only within active zones', () => {
    const state = createInitialState('az-outage', 0);
    const result = stepSimulation(state, 3000);
    expect(result.state.instances.some((instance) => instance.az === 'us-east-1c')).toBe(false);
    for (const instance of result.state.instances) {
      expect(result.state.activeAZs).toContain(instance.az);
    }
    expect(
      result.events.some((event) => event.message.includes('replaced unhealthy')),
    ).toBe(true);
  });

  it('keeps unhealthy instances when Auto Scaling is disabled', () => {
    const base = createInitialState('steady', 0);
    const state: SimulationData = {
      ...base,
      instances: base.instances.map((instance, index) =>
        index === 0 ? { ...instance, status: 'unhealthy' as const } : instance,
      ),
    };
    const result = stepSimulation(state, 3000);
    expect(result.state.instances).toHaveLength(2);
    expect(result.state.metrics.errorRate).toBeGreaterThan(0);
    expect(result.state.autoScaleEvents).toBe(0);
  });

  it('defines four scenarios, four missions, and evaluates them from state', () => {
    expect(SCENARIOS).toHaveLength(4);
    expect(LAB_MISSIONS).toHaveLength(4);
    expect(shortAz('us-east-1a')).toBe('1A');
    const steady = createInitialState('steady', 0);
    expect(evaluateMissions(steady)).toEqual([]);

    const outage = createInitialState('az-outage', 0);
    const outageReady: SimulationData = {
      ...outage,
      instances: outage.instances.map((instance) =>
        instance.az === 'us-east-1c'
          ? { ...instance, status: 'unhealthy' as const }
          : instance,
      ),
      metrics: { ...outage.metrics, errorRate: 0, latency: 30 },
    };
    expect(evaluateMissions(outageReady)).toContain('outage');

    const tuned = createInitialState('cost-tune', 0);
    expect(evaluateMissions(tuned)).toContain('cache');
  });
});

describe('cloudcosmos local progress helpers', () => {
  it('normalizes malformed progress values', () => {
    expect(normalizeProgress(null)).toEqual(EMPTY_PROGRESS);
    expect(normalizeProgress('nope')).toEqual(EMPTY_PROGRESS);
    expect(
      normalizeProgress({
        reviewed: ['asg-concept', 'asg-concept', '', 42, ' regions-azs '],
        clearedChapters: ['foundations'],
        quizPassed: 'bad',
      }),
    ).toEqual({
      reviewed: ['asg-concept', 'regions-azs'],
      clearedChapters: ['foundations'],
      quizPassed: [],
    });
    expect(normalizeMissionIds(['surge', 'surge', 1, 'cache'])).toEqual(['surge', 'cache']);
  });

  it('parses and serializes safely without browser storage', () => {
    expect(parseProgress('not-json')).toEqual(EMPTY_PROGRESS);
    expect(parseProgress(null)).toEqual(EMPTY_PROGRESS);
    const progress = {
      reviewed: ['cloud-computing'],
      clearedChapters: ['foundations'],
      quizPassed: ['cloud-computing'],
    };
    expect(parseProgress(serializeProgress(progress))).toEqual(progress);
    expect(CLOUD_PROGRESS_KEY).toBe('cloudcosmos_progress');
    expect(readProgress()).toEqual(EMPTY_PROGRESS);
    expect(readLabMissions()).toEqual([]);
  });
});
