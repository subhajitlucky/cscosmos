import { describe, expect, it } from 'vitest';
import {
  K8S_CONCEPT_IDS,
  K8S_PHASES,
  K8S_PHASE_TOPICS,
  K8S_TOPICS,
} from './topics';
import { K8S_PROBLEMS } from './problems';
import { K8S_CHEATSHEET, K8S_CHEATSHEET_COUNT } from './cheatsheet';
import { K8S_FLASHCARDS, K8S_FLASHCARD_CATEGORIES } from './flashcards';
import {
  cloneSchedulerState,
  createScenarioState,
  formatCpu,
  formatMemory,
  getScenario,
  K8S_SCENARIOS,
  scheduleAllPending,
  schedulePod,
  tolerationMatches,
  type K8sNode,
  type K8sPod,
} from '../lib/scheduler';

describe('k8scosmos curriculum', () => {
  it('keeps 28 Kubernetes dossiers across four sectors of seven', () => {
    expect(K8S_TOPICS).toHaveLength(28);
    expect(K8S_PHASES).toHaveLength(4);
    expect(K8S_PHASE_TOPICS).toHaveLength(4);
    for (const group of K8S_PHASE_TOPICS) {
      expect(group.topics, group.phase.id).toHaveLength(7);
    }
    expect(new Set(K8S_TOPICS.map((topic) => topic.id)).size).toBe(28);
    expect(K8S_TOPICS.map((topic) => topic.id)).toContain('control-plane');
    expect(K8S_TOPICS.map((topic) => topic.id)).toContain('pod');
    expect(K8S_TOPICS.map((topic) => topic.id)).toContain('taints-tolerations');
  });

  it('keeps every dossier complete and cross-linked', () => {
    for (const topic of K8S_TOPICS) {
      expect(topic.summary.length, topic.id).toBeGreaterThan(60);
      expect(topic.definition.length, topic.id).toBeGreaterThan(180);
      expect(topic.mentalModel.length, topic.id).toBeGreaterThan(80);
      expect(topic.whyItMatters.length, topic.id).toBeGreaterThan(80);
      expect(topic.steps, topic.id).toHaveLength(4);
      expect(topic.controls.length, topic.id).toBeGreaterThanOrEqual(4);
      expect(topic.artifact.code.length, topic.id).toBeGreaterThan(40);
      expect(topic.check.options, topic.id).toHaveLength(4);
      expect(topic.check.correctIndex, topic.id).toBeGreaterThanOrEqual(0);
      expect(topic.check.correctIndex, topic.id).toBeLessThan(4);
      expect(topic.artifact.label.length, topic.id).toBeGreaterThan(2);
      for (const related of topic.related) {
        expect(K8S_CONCEPT_IDS.has(related), `${topic.id} -> ${related}`).toBe(true);
      }
      expect(topic.related.length, topic.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('keeps valid sector gates', () => {
    for (const phase of K8S_PHASES) {
      expect(phase.gate.options, phase.id).toHaveLength(4);
      expect(phase.gate.correctIndex, phase.id).toBeGreaterThanOrEqual(0);
      expect(phase.gate.correctIndex, phase.id).toBeLessThan(4);
      expect(phase.gate.explanation.length, phase.id).toBeGreaterThan(70);
    }
  });

  it('maps 12 incident scenarios to valid dossiers with full evidence', () => {
    expect(K8S_PROBLEMS).toHaveLength(12);
    expect(new Set(K8S_PROBLEMS.map((problem) => problem.id)).size).toBe(12);
    for (const problem of K8S_PROBLEMS) {
      expect(K8S_CONCEPT_IDS.has(problem.conceptId), problem.id).toBe(true);
      expect(problem.options, problem.id).toHaveLength(4);
      expect(problem.answer, problem.id).toBeGreaterThanOrEqual(0);
      expect(problem.answer, problem.id).toBeLessThan(4);
      expect(problem.evidence.length, problem.id).toBeGreaterThan(80);
      expect(problem.explanation.length, problem.id).toBeGreaterThan(60);
      expect(problem.fix.length, problem.id).toBeGreaterThan(50);
    }
    expect(new Set(K8S_PROBLEMS.map((problem) => problem.conceptId)).size).toBeGreaterThanOrEqual(10);
  });

  it('keeps the kubectl runbook and flight cards complete', () => {
    expect(K8S_CHEATSHEET).toHaveLength(4);
    expect(K8S_CHEATSHEET_COUNT).toBe(16);
    for (const section of K8S_CHEATSHEET) {
      expect(section.snippets.length).toBe(4);
      for (const snippet of section.snippets) {
        expect(snippet.code.length).toBeGreaterThan(20);
        expect(snippet.tip.length).toBeGreaterThan(20);
      }
    }
    expect(K8S_FLASHCARDS).toHaveLength(16);
    expect(new Set(K8S_FLASHCARDS.map((card) => card.id)).size).toBe(16);
    for (const card of K8S_FLASHCARDS) {
      expect(K8S_FLASHCARD_CATEGORIES).toContain(card.category);
      expect(card.question.length).toBeGreaterThan(20);
      expect(card.answer.length).toBeGreaterThan(60);
    }
  });
});

describe('k8scosmos scheduler engine', () => {
  it('provides four complete scenarios', () => {
    expect(K8S_SCENARIOS).toHaveLength(4);
    expect(getScenario('missing').id).toBe('balanced');
    for (const scenario of K8S_SCENARIOS) {
      expect(scenario.nodes.length).toBeGreaterThanOrEqual(2);
      expect(scenario.pods.length).toBeGreaterThanOrEqual(4);
    }
    const state = createScenarioState('balanced').state;
    expect(state.pods.every((pod) => pod.status === 'pending')).toBe(true);
    expect(state.events).toHaveLength(1);
  });

  it('formats cpu and memory', () => {
    expect(formatCpu(500)).toBe('500m');
    expect(formatCpu(1500)).toBe('1.5');
    expect(formatCpu(2000)).toBe('2');
    expect(formatMemory(512)).toBe('512Mi');
    expect(formatMemory(4096)).toBe('4Gi');
  });

  it('matches tolerations on key, value, and effect', () => {
    const taint = { key: 'dedicated', value: 'gpu', effect: 'NoSchedule' as const };
    expect(tolerationMatches(taint, { key: 'dedicated', value: 'gpu', effect: 'NoSchedule' })).toBe(true);
    expect(tolerationMatches(taint, { key: 'dedicated', value: 'gpu', effect: 'NoExecute' })).toBe(false);
    expect(tolerationMatches(taint, { key: 'dedicated', operator: 'Exists' })).toBe(true);
    expect(tolerationMatches(taint, { key: 'dedicated', value: 'ml', effect: 'NoSchedule' })).toBe(false);
  });

  it('LeastAllocated prefers emptier nodes while MostAllocated prefers fuller nodes', () => {
    const base = createScenarioState('balanced').state;
    const state = cloneSchedulerState(base);
    state.pods = [
      {
        id: 'probe',
        name: 'probe',
        app: 'probe',
        cpuRequest: 500,
        memoryRequest: 512,
        gpuRequest: 0,
        priority: 1000,
        status: 'pending',
      },
    ];
    const emptier: K8sNode = {
      id: 'empty',
      name: 'empty',
      zone: 'a',
      labels: { 'kubernetes.io/hostname': 'empty' },
      taints: [],
      cpuCapacity: 4000,
      memoryCapacity: 8192,
      gpuCapacity: 0,
      cpuUsed: 1000,
      memoryUsed: 1024,
      gpuUsed: 0,
      podIds: [],
      ready: true,
    };
    const fuller: K8sNode = {
      ...emptier,
      id: 'full',
      name: 'full',
      cpuUsed: 3000,
      memoryUsed: 6144,
    };
    state.nodes = [emptier, fuller];

    const least = schedulePod(state, 'probe', { algorithm: 'least-allocated', preemption: false });
    expect(least.decision.nodeName).toBe('empty');
    const most = schedulePod(state, 'probe', { algorithm: 'most-allocated', preemption: false });
    expect(most.decision.nodeName).toBe('full');
    expect(
      (least.decision.nodeResults.find((row) => row.nodeName === 'empty')?.score ?? 0) >
        (least.decision.nodeResults.find((row) => row.nodeName === 'full')?.score ?? 0),
    ).toBe(true);
  });

  it('requires both toleration and selector for the tainted GPU pool', () => {
    const { state } = createScenarioState('gpu-pool');
    const trainer = schedulePod(state, 'trainer-1', {
      algorithm: 'least-allocated',
      preemption: false,
    });
    expect(trainer.decision.nodeName).toBe('gpu-1');

    const withoutGeneral = cloneSchedulerState(state);
    withoutGeneral.nodes = withoutGeneral.nodes.filter((node) => node.id === 'node-gpu');
    const blocked = schedulePod(withoutGeneral, 'web-1', {
      algorithm: 'least-allocated',
      preemption: false,
    });
    expect(blocked.decision.nodeId).toBeNull();
    expect(blocked.decision.reason).toContain('untolerated taint');
    expect(blocked.state.pods.find((pod) => pod.id === 'web-1')?.status).toBe('pending');
  });

  it('enforces required anti-affinity and caps replicas at the topology domain count', () => {
    const { state } = createScenarioState('zones');
    const { state: scheduled, decisions } = scheduleAllPending(state, {
      algorithm: 'least-allocated',
      preemption: false,
    });
    expect(decisions).toHaveLength(4);
    expect(scheduled.pods.filter((pod) => pod.status === 'running')).toHaveLength(3);
    expect(scheduled.pods.filter((pod) => pod.status === 'pending')).toHaveLength(1);
    const failed = decisions.find((decision) => decision.nodeId === null);
    expect(failed?.reason).toContain('anti-affinity');

    const expanded = cloneSchedulerState(scheduled);
    const pending = expanded.pods.find((pod) => pod.status === 'pending') as K8sPod;
    const extra: K8sNode = {
      ...expanded.nodes[0],
      id: 'node-d',
      name: 'zone-d-1',
      zone: 'us-east-1d',
      labels: { 'topology.kubernetes.io/zone': 'us-east-1d', 'kubernetes.io/hostname': 'zone-d-1' },
      podIds: [],
      cpuUsed: 0,
      memoryUsed: 0,
    };
    expanded.nodes.push(extra);
    const result = schedulePod(expanded, pending.id, {
      algorithm: 'least-allocated',
      preemption: false,
    });
    expect(result.decision.nodeName).toBe('zone-d-1');
  });

  it('preempts a lower-priority non-protected Pod when capacity is full', () => {
    const { state } = createScenarioState('pressure');
    const blocked = schedulePod(state, 'payments-1', {
      algorithm: 'least-allocated',
      preemption: false,
    });
    expect(blocked.decision.nodeId).toBeNull();
    expect(blocked.decision.preemptedPodIds).toEqual([]);
    expect(blocked.state.pods.find((pod) => pod.id === 'db-1')?.status).toBe('running');

    const allowed = schedulePod(state, 'payments-1', {
      algorithm: 'least-allocated',
      preemption: true,
    });
    expect(allowed.decision.nodeId).not.toBeNull();
    expect(allowed.decision.preemptedPodIds).toHaveLength(1);
    const victim = allowed.state.pods.find((pod) => pod.id === allowed.decision.preemptedPodIds[0]);
    expect(victim?.status).toBe('evicted');
    expect(victim?.protected).toBeUndefined();
    expect(allowed.state.pods.find((pod) => pod.id === 'db-1')?.status).toBe('running');
    expect(allowed.state.pods.find((pod) => pod.id === 'payments-1')?.status).toBe('running');
    expect(allowed.decision.events.some((event) => event.kind === 'preempted')).toBe(true);
  });

  it('schedules every balanced scenario Pod and updates node usage', () => {
    const { state } = createScenarioState('balanced');
    const { state: scheduled, decisions } = scheduleAllPending(state, {
      algorithm: 'least-allocated',
      preemption: true,
    });
    expect(decisions).toHaveLength(6);
    expect(scheduled.pods.every((pod) => pod.status === 'running')).toBe(true);
    expect(scheduled.nodes.some((node) => node.cpuUsed > 0)).toBe(true);
    const totalCpu = scheduled.nodes.reduce((sum, node) => sum + node.cpuUsed, 0);
    expect(totalCpu).toBe(500 + 500 + 1000 + 250 + 1500 + 2000);
    expect(scheduled.events.some((event) => event.kind === 'scheduled')).toBe(true);
  });
});
