import { describe, expect, it } from 'vitest';
import {
  DOCKER_CONCEPT_IDS,
  DOCKER_PHASES,
  DOCKER_PHASE_TOPICS,
  DOCKER_TOPICS,
} from './topics';
import { DOCKER_PROBLEMS } from './problems';
import { DOCKER_CHEATSHEET, DOCKER_CHEATSHEET_COUNT } from './cheatsheet';
import {
  DOCKER_FLASHCARDS,
  DOCKER_FLASHCARD_CATEGORIES,
} from './flashcards';
import {
  evaluateComposeReadiness,
  evaluateHardening,
  resolveContainerDns,
  signalOutcome,
  type HardeningControls,
} from '../lib/containerModel';

describe('dockercosmos curriculum', () => {
  it('keeps 12 Docker/Linux concepts across four phases with no Kubernetes overlap', () => {
    expect(DOCKER_TOPICS).toHaveLength(12);
    expect(DOCKER_PHASES).toHaveLength(4);
    expect(new Set(DOCKER_TOPICS.map((topic) => topic.id)).size).toBe(12);
    expect(new Set(DOCKER_TOPICS.map((topic) => topic.widget)).size).toBe(12);
    expect(DOCKER_PHASE_TOPICS.reduce((sum, group) => sum + group.topics.length, 0)).toBe(12);
    expect(DOCKER_TOPICS.some((topic) => /k8s|kubernetes|ingress|pod-lifecycle/i.test(topic.id))).toBe(false);
  });

  it('keeps every concept self-contained and cross-linked', () => {
    for (const topic of DOCKER_TOPICS) {
      expect(topic.definition.length, topic.id).toBeGreaterThan(100);
      expect(topic.mentalModel.length, topic.id).toBeGreaterThan(40);
      expect(topic.controls.length, topic.id).toBeGreaterThanOrEqual(4);
      expect(topic.steps.length, topic.id).toBeGreaterThanOrEqual(4);
      expect(topic.artifact.code.length, topic.id).toBeGreaterThan(40);
      expect(topic.check.options, topic.id).toHaveLength(4);
      expect(topic.check.correctIndex, topic.id).toBeGreaterThanOrEqual(0);
      expect(topic.check.correctIndex, topic.id).toBeLessThan(4);
      for (const related of topic.related) {
        expect(DOCKER_CONCEPT_IDS.has(related), `${topic.id} references ${related}`).toBe(true);
      }
      expect(DOCKER_CONCEPT_IDS.has(topic.id)).toBe(true);
    }
  });

  it('keeps valid phase gates', () => {
    for (const phase of DOCKER_PHASES) {
      expect(phase.gate.options, phase.id).toHaveLength(4);
      expect(phase.gate.correctIndex, phase.id).toBeGreaterThanOrEqual(0);
      expect(phase.gate.correctIndex, phase.id).toBeLessThan(4);
      expect(phase.gate.explanation.length, phase.id).toBeGreaterThan(50);
    }
  });

  it('maps 12 practice scenarios across all 12 concepts', () => {
    expect(DOCKER_PROBLEMS).toHaveLength(12);
    expect(new Set(DOCKER_PROBLEMS.map((problem) => problem.id)).size).toBe(12);
    expect(new Set(DOCKER_PROBLEMS.map((problem) => problem.conceptId))).toEqual(DOCKER_CONCEPT_IDS);
    for (const problem of DOCKER_PROBLEMS) {
      expect(problem.options, problem.id).toHaveLength(4);
      expect(problem.answer, problem.id).toBeGreaterThanOrEqual(0);
      expect(problem.answer, problem.id).toBeLessThan(4);
      expect(problem.evidence.length, problem.id).toBeGreaterThan(30);
      expect(problem.explanation.length, problem.id).toBeGreaterThan(50);
      expect(problem.fix.length, problem.id).toBeGreaterThan(30);
    }
  });

  it('keeps Docker-focused cheat sheet and flashcards complete', () => {
    expect(DOCKER_CHEATSHEET.length).toBeGreaterThanOrEqual(4);
    expect(DOCKER_CHEATSHEET_COUNT).toBe(13);
    expect(new Set(DOCKER_CHEATSHEET.map((section) => section.id)).size).toBe(DOCKER_CHEATSHEET.length);
    expect(DOCKER_FLASHCARDS).toHaveLength(12);
    expect(new Set(DOCKER_FLASHCARDS.map((card) => card.id)).size).toBe(12);
    for (const card of DOCKER_FLASHCARDS) {
      expect(DOCKER_FLASHCARD_CATEGORIES).toContain(card.category);
      expect(card.question.length).toBeGreaterThan(20);
      expect(card.answer.length).toBeGreaterThan(40);
    }
  });
});

describe('container model helpers', () => {
  const hardened: HardeningControls = {
    rootlessUserns: true,
    nonRootUser: true,
    capDropAll: true,
    noNewPrivileges: true,
    readOnlyRootfs: true,
    seccompAppArmor: true,
    pinnedMinimalImages: true,
  };

  it('scores hardening controls cumulatively', () => {
    expect(evaluateHardening(hardened).level).toBe('hardened');
    expect(evaluateHardening(hardened).missing).toEqual([]);
    const partial = evaluateHardening({
      ...hardened,
      rootlessUserns: false,
      nonRootUser: false,
      capDropAll: false,
    });
    expect(partial.level).toBe('baseline');
    expect(partial.score).toBe(4);
    expect(partial.missing).toHaveLength(3);
    const exposed = evaluateHardening({
      ...hardened,
      rootlessUserns: false,
      nonRootUser: false,
      capDropAll: false,
      noNewPrivileges: false,
      readOnlyRootfs: false,
      seccompAppArmor: false,
      pinnedMinimalImages: false,
    });
    expect(exposed.level).toBe('exposed');
    expect(exposed.score).toBe(0);
  });

  it('resolves container names only on user-defined networks', () => {
    expect(resolveContainerDns('default-bridge', 'db').resolved).toBe(false);
    expect(resolveContainerDns('host', 'db').resolved).toBe(false);
    expect(resolveContainerDns('none', 'api').resolved).toBe(false);
    const resolved = resolveContainerDns('user-defined', 'db');
    expect(resolved.resolved).toBe(true);
    expect(resolved.address).toBe('172.20.0.3');
    expect(resolved.reason).toContain('127.0.0.11');
  });

  it('maps signal scenarios to exit codes and graceful state', () => {
    expect(signalOutcome({ pid1Forwards: true, handlesSigterm: true, oomKilled: false })).toMatchObject({
      exitCode: 0,
      graceful: true,
    });
    expect(signalOutcome({ pid1Forwards: true, handlesSigterm: false, oomKilled: false })).toMatchObject({
      exitCode: 143,
      graceful: false,
    });
    expect(signalOutcome({ pid1Forwards: false, handlesSigterm: true, oomKilled: false })).toMatchObject({
      exitCode: 137,
      graceful: false,
    });
    expect(signalOutcome({ pid1Forwards: true, handlesSigterm: true, oomKilled: true })).toMatchObject({
      exitCode: 137,
      graceful: false,
    });
  });

  it('explains Compose readiness races', () => {
    expect(
      evaluateComposeReadiness({ dbHealthcheck: false, waitsForHealthy: true, apiRetries: false }).ready,
    ).toBe(false);
    expect(
      evaluateComposeReadiness({ dbHealthcheck: true, waitsForHealthy: false, apiRetries: false }).ready,
    ).toBe(false);
    expect(
      evaluateComposeReadiness({ dbHealthcheck: true, waitsForHealthy: false, apiRetries: true }).ready,
    ).toBe(true);
    const healthy = evaluateComposeReadiness({
      dbHealthcheck: true,
      waitsForHealthy: true,
      apiRetries: false,
    });
    expect(healthy.ready).toBe(true);
    expect(healthy.status).toContain('dependency order');
  });
});
