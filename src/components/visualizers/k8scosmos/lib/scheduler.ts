export type SchedulerAlgorithm = 'least-allocated' | 'most-allocated' | 'balanced';

export type TaintEffect = 'NoSchedule' | 'PreferNoSchedule' | 'NoExecute';

export interface K8sTaint {
  key: string;
  value?: string;
  effect: TaintEffect;
}

export interface K8sToleration {
  key: string;
  operator?: 'Equal' | 'Exists';
  value?: string;
  effect?: TaintEffect;
}

export interface NodeAffinityRequirement {
  key: string;
  operator: 'In' | 'NotIn' | 'Exists';
  values?: string[];
}

export interface K8sNode {
  id: string;
  name: string;
  zone: string;
  labels: Record<string, string>;
  taints: K8sTaint[];
  cpuCapacity: number;
  memoryCapacity: number;
  gpuCapacity: number;
  cpuUsed: number;
  memoryUsed: number;
  gpuUsed: number;
  podIds: string[];
  ready: boolean;
}

export interface K8sPod {
  id: string;
  name: string;
  app: string;
  cpuRequest: number;
  memoryRequest: number;
  gpuRequest: number;
  priority: number;
  status: 'pending' | 'running' | 'evicted';
  nodeId?: string;
  schedulingReason?: string;
  nodeSelector?: Record<string, string>;
  nodeAffinity?: NodeAffinityRequirement[];
  tolerations?: K8sToleration[];
  podAffinity?: string;
  podAntiAffinity?: string;
  protected?: boolean;
  kind?: string;
}

export interface SchedulerEvent {
  id: number;
  kind: 'info' | 'scheduled' | 'rejected' | 'preempted' | 'evicted';
  message: string;
  podName?: string;
  nodeName?: string;
}

export interface SchedulerState {
  nodes: K8sNode[];
  pods: K8sPod[];
  events: SchedulerEvent[];
  nextEventId: number;
}

export interface SchedulerOptions {
  algorithm: SchedulerAlgorithm;
  preemption: boolean;
}

export interface NodeEvaluation {
  nodeId: string;
  nodeName: string;
  feasible: boolean;
  reasons: string[];
  score: number | null;
}

export interface SchedulingDecision {
  podId: string;
  podName: string;
  nodeId: string | null;
  nodeName: string | null;
  reason: string;
  nodeResults: NodeEvaluation[];
  preemptedPodIds: string[];
  events: SchedulerEvent[];
}

export interface SchedulingResult {
  state: SchedulerState;
  decision: SchedulingDecision | null;
}

export interface K8sScenario {
  id: string;
  name: string;
  blurb: string;
  algorithm: SchedulerAlgorithm;
  preemption: boolean;
  nodes: K8sNode[];
  pods: K8sPod[];
}

const GiB = 1024;

function makeNode(
  id: string,
  name: string,
  zone: string,
  cpu: number,
  memoryGi: number,
  extra: Partial<K8sNode> = {},
): K8sNode {
  return {
    id,
    name,
    zone,
    labels: {
      'topology.kubernetes.io/zone': zone,
      'kubernetes.io/hostname': name,
      ...(extra.labels ?? {}),
    },
    taints: extra.taints ?? [],
    cpuCapacity: cpu * 1000,
    memoryCapacity: memoryGi * GiB,
    gpuCapacity: extra.gpuCapacity ?? 0,
    cpuUsed: extra.cpuUsed ?? 0,
    memoryUsed: extra.memoryUsed ?? 0,
    gpuUsed: extra.gpuUsed ?? 0,
    podIds: extra.podIds ?? [],
    ready: extra.ready ?? true,
  };
}

function makePod(
  id: string,
  name: string,
  cpu: number,
  memoryMi: number,
  extra: Partial<K8sPod> = {},
): K8sPod {
  return {
    id,
    name,
    app: extra.app ?? name.replace(/-\d+[a-z]?$/, ''),
    cpuRequest: cpu * 1000,
    memoryRequest: memoryMi,
    gpuRequest: 0,
    priority: 1000,
    status: 'pending',
    kind: 'Deployment',
    ...extra,
  };
}

function withEvents(
  state: SchedulerState,
  additions: Omit<SchedulerEvent, 'id'>[],
): { state: SchedulerState; events: SchedulerEvent[] } {
  const events: SchedulerEvent[] = [];
  let nextId = state.nextEventId;
  for (const addition of additions) {
    const event: SchedulerEvent = { ...addition, id: nextId++ };
    events.push(event);
  }
  return {
    state: { ...state, events: [...state.events, ...events], nextEventId: nextId },
    events,
  };
}

export function cloneSchedulerState(state: SchedulerState): SchedulerState {
  return {
    nodes: state.nodes.map((node) => ({
      ...node,
      labels: { ...node.labels },
      taints: node.taints.map((taint) => ({ ...taint })),
      podIds: [...node.podIds],
    })),
    pods: state.pods.map((pod) => ({
      ...pod,
      nodeSelector: pod.nodeSelector ? { ...pod.nodeSelector } : undefined,
      nodeAffinity: pod.nodeAffinity?.map((term) => ({ ...term, values: term.values ? [...term.values] : undefined })),
      tolerations: pod.tolerations?.map((toleration) => ({ ...toleration })),
    })),
    events: [...state.events],
    nextEventId: state.nextEventId,
  };
}

export function formatCpu(millicores: number): string {
  return millicores >= 1000
    ? `${(millicores / 1000).toFixed(millicores % 1000 === 0 ? 0 : 1)}`
    : `${millicores}m`;
}

export function formatMemory(mebibytes: number): string {
  return mebibytes >= GiB
    ? `${(mebibytes / GiB).toFixed(mebibytes % GiB === 0 ? 0 : 1)}Gi`
    : `${mebibytes}Mi`;
}

function taintLabel(taint: K8sTaint): string {
  return `{${taint.key}${taint.value ? `: ${taint.value}` : ''}}`;
}

export function tolerationMatches(taint: K8sTaint, toleration: K8sToleration): boolean {
  if (toleration.key !== taint.key) return false;
  if (toleration.effect && toleration.effect !== taint.effect) return false;
  if ((toleration.operator ?? 'Equal') === 'Exists') return true;
  return (toleration.value ?? '') === (taint.value ?? '');
}

export function labelMatches(
  labels: Record<string, string>,
  selector: NodeAffinityRequirement,
): boolean {
  const actual = labels[selector.key];
  switch (selector.operator) {
    case 'In':
      return actual !== undefined && (selector.values ?? []).includes(actual);
    case 'NotIn':
      return actual === undefined || !(selector.values ?? []).includes(actual);
    case 'Exists':
      return actual !== undefined;
    default:
      return false;
  }
}

interface FitOptions {
  removedPodIds?: Set<string>;
}

function evaluateNode(
  state: SchedulerState,
  pod: K8sPod,
  node: K8sNode,
  options: FitOptions,
): NodeEvaluation {
  const reasons: string[] = [];
  if (!node.ready) reasons.push('node(s) were unschedulable');

  const removed = options.removedPodIds ?? new Set<string>();
  const removedOnNode = node.podIds
    .filter((id) => removed.has(id))
    .map((id) => state.pods.find((candidate) => candidate.id === id))
    .filter((candidate): candidate is K8sPod => Boolean(candidate));

  const cpuUsed = node.cpuUsed - removedOnNode.reduce((sum, item) => sum + item.cpuRequest, 0);
  const memoryUsed = node.memoryUsed - removedOnNode.reduce((sum, item) => sum + item.memoryRequest, 0);
  const gpuUsed = node.gpuUsed - removedOnNode.reduce((sum, item) => sum + item.gpuRequest, 0);

  if (cpuUsed + pod.cpuRequest > node.cpuCapacity) reasons.push('Insufficient cpu');
  if (memoryUsed + pod.memoryRequest > node.memoryCapacity) reasons.push('Insufficient memory');
  if (pod.gpuRequest > 0 && gpuUsed + pod.gpuRequest > node.gpuCapacity) {
    reasons.push('Insufficient nvidia.com/gpu');
  }

  if (pod.nodeSelector) {
    const selectorOk = Object.entries(pod.nodeSelector).every(
      ([key, value]) => node.labels[key] === value,
    );
    if (!selectorOk) reasons.push("node(s) didn't match Pod's node affinity/selector");
  }

  if (pod.nodeAffinity?.length) {
    const affinityOk = pod.nodeAffinity.every((term) => labelMatches(node.labels, term));
    if (!affinityOk && !reasons.includes("node(s) didn't match Pod's node affinity/selector")) {
      reasons.push("node(s) didn't match Pod's node affinity/selector");
    }
  }

  for (const taint of node.taints) {
    if (taint.effect === 'PreferNoSchedule') continue;
    const tolerated = (pod.tolerations ?? []).some((toleration) =>
      tolerationMatches(taint, toleration),
    );
    if (!tolerated) {
      const reason = `node(s) had untolerated taint ${taintLabel(taint)}`;
      if (!reasons.includes(reason)) reasons.push(reason);
    }
  }

  const runningOnNode = node.podIds
    .filter((id) => !removed.has(id) && id !== pod.id)
    .map((id) => state.pods.find((candidate) => candidate.id === id))
    .filter((candidate): candidate is K8sPod => Boolean(candidate && candidate.status === 'running'));

  if (pod.podAntiAffinity) {
    const violates = runningOnNode.some((running) => running.app === pod.podAntiAffinity);
    if (violates) reasons.push("node(s) didn't match pod anti-affinity rules");
  }

  if (pod.podAffinity) {
    const satisfied = runningOnNode.some((running) => running.app === pod.podAffinity);
    if (!satisfied) reasons.push("node(s) didn't match pod affinity rules");
  }

  return {
    nodeId: node.id,
    nodeName: node.name,
    feasible: reasons.length === 0,
    reasons,
    score: reasons.length === 0 ? scoreNode(pod, node, cpuUsed, memoryUsed, gpuUsed, 'least-allocated') : null,
  };
}

function scoreNode(
  pod: K8sPod,
  node: K8sNode,
  cpuUsed: number,
  memoryUsed: number,
  gpuUsed: number,
  algorithm: SchedulerAlgorithm,
): number {
  const cpuFraction = Math.min(1, (cpuUsed + pod.cpuRequest) / node.cpuCapacity);
  const memoryFraction = Math.min(1, (memoryUsed + pod.memoryRequest) / node.memoryCapacity);
  const gpuFraction = node.gpuCapacity > 0 ? Math.min(1, (gpuUsed + pod.gpuRequest) / node.gpuCapacity) : 0;

  if (algorithm === 'most-allocated') {
    return Math.round(((cpuFraction + memoryFraction + gpuFraction) / (node.gpuCapacity > 0 ? 3 : 2)) * 1000) / 10;
  }
  if (algorithm === 'balanced') {
    return Math.round((100 - Math.abs(cpuFraction - memoryFraction) * 100) * 10) / 10;
  }
  return (
    Math.round(
      (((1 - cpuFraction) + (1 - memoryFraction) + (node.gpuCapacity > 0 ? 1 - gpuFraction : 0)) /
        (node.gpuCapacity > 0 ? 3 : 2)) *
        1000,
    ) / 10
  );
}

function groupReasons(results: NodeEvaluation[]): string {
  const counts = new Map<string, number>();
  for (const result of results) {
    for (const reason of result.reasons) {
      counts.set(reason, (counts.get(reason) ?? 0) + 1);
    }
  }
  const parts = Array.from(counts.entries()).map(([reason, count]) =>
    reason.startsWith('node(s)') ? `${count} ${reason}` : `${count} ${reason}`,
  );
  return `${results.filter((result) => !result.feasible).length}/${results.length} nodes are available: ${parts.join(', ')}.`;
}

function bindPod(
  state: SchedulerState,
  pod: K8sPod,
  node: K8sNode,
  reason: string,
): void {
  pod.status = 'running';
  pod.nodeId = node.id;
  pod.schedulingReason = reason;
  node.cpuUsed += pod.cpuRequest;
  node.memoryUsed += pod.memoryRequest;
  node.gpuUsed += pod.gpuRequest;
  if (!node.podIds.includes(pod.id)) node.podIds.push(pod.id);
}

interface PreemptionPlan {
  nodeId: string;
  victimIds: string[];
  score: number;
}

function findPreemptionPlan(
  state: SchedulerState,
  pod: K8sPod,
  algorithm: SchedulerAlgorithm,
): PreemptionPlan | null {
  if (pod.priority <= 0) return null;
  let best: PreemptionPlan | null = null;

  for (const node of state.nodes) {
    if (!node.ready) continue;
    const candidates = node.podIds
      .map((id) => state.pods.find((candidate) => candidate.id === id))
      .filter(
        (candidate): candidate is K8sPod =>
          Boolean(
            candidate &&
              candidate.status === 'running' &&
              candidate.priority < pod.priority &&
              !candidate.protected,
          ),
      )
      .sort((a, b) => a.priority - b.priority || b.cpuRequest + b.memoryRequest - (a.cpuRequest + a.memoryRequest));

    if (candidates.length === 0) continue;
    const removed = new Set<string>();
    for (const victim of candidates) {
      removed.add(victim.id);
      const evaluation = evaluateNode(state, pod, node, { removedPodIds: removed });
      if (evaluation.feasible) {
        const cpuUsed = node.cpuUsed - candidates.filter((item) => removed.has(item.id)).reduce((sum, item) => sum + item.cpuRequest, 0);
        const memoryUsed = node.memoryUsed - candidates.filter((item) => removed.has(item.id)).reduce((sum, item) => sum + item.memoryRequest, 0);
        const gpuUsed = node.gpuUsed - candidates.filter((item) => removed.has(item.id)).reduce((sum, item) => sum + item.gpuRequest, 0);
        const score = scoreNode(pod, node, cpuUsed, memoryUsed, gpuUsed, algorithm);
        const victimIds = Array.from(removed);
        if (
          !best ||
          victimIds.length < best.victimIds.length ||
          (victimIds.length === best.victimIds.length && score > best.score)
        ) {
          best = { nodeId: node.id, victimIds, score };
        }
        break;
      }
    }
  }
  return best;
}

export function schedulePod(
  inputState: SchedulerState,
  podId: string,
  options: SchedulerOptions,
): { state: SchedulerState; decision: SchedulingDecision } {
  const state = cloneSchedulerState(inputState);
  const pod = state.pods.find((item) => item.id === podId);
  if (!pod) {
    return {
      state,
      decision: {
        podId,
        podName: podId,
        nodeId: null,
        nodeName: null,
        reason: 'Pod not found',
        nodeResults: [],
        preemptedPodIds: [],
        events: [],
      },
    };
  }

  const results = state.nodes.map((node) => {
    const evaluation = evaluateNode(state, pod, node, {});
    if (evaluation.feasible) {
      evaluation.score = scoreNode(pod, node, node.cpuUsed, node.memoryUsed, node.gpuUsed, options.algorithm);
    }
    return evaluation;
  });

  const feasible = results.filter((result) => result.feasible);
  const preemptedPodIds: string[] = [];
  let chosen: NodeEvaluation | null = null;

  if (feasible.length > 0) {
    chosen = feasible.reduce((best, current) =>
      (current.score ?? 0) > (best.score ?? 0) ? current : best,
    );
  } else if (options.preemption) {
    const plan = findPreemptionPlan(state, pod, options.algorithm);
    if (plan) {
      const node = state.nodes.find((item) => item.id === plan.nodeId);
      if (node) {
        for (const victimId of plan.victimIds) {
          const victim = state.pods.find((item) => item.id === victimId);
          if (!victim) continue;
          node.cpuUsed = Math.max(0, node.cpuUsed - victim.cpuRequest);
          node.memoryUsed = Math.max(0, node.memoryUsed - victim.memoryRequest);
          node.gpuUsed = Math.max(0, node.gpuUsed - victim.gpuRequest);
          node.podIds = node.podIds.filter((id) => id !== victimId);
          victim.status = 'evicted';
          victim.nodeId = undefined;
          victim.schedulingReason = `Preempted by ${pod.name}`;
          preemptedPodIds.push(victim.id);
        }
        chosen = {
          nodeId: node.id,
          nodeName: node.name,
          feasible: true,
          reasons: [],
          score: plan.score,
        };
        results.push(chosen);
      }
    }
  }

  if (!chosen) {
    const reason = groupReasons(results);
    pod.status = 'pending';
    pod.schedulingReason = reason;
    const withLog = withEvents(state, [
      { kind: 'rejected', message: `FailedScheduling ${pod.name}: ${reason}`, podName: pod.name },
    ]);
    return {
      state: withLog.state,
      decision: {
        podId: pod.id,
        podName: pod.name,
        nodeId: null,
        nodeName: null,
        reason,
        nodeResults: results,
        preemptedPodIds: [],
        events: withLog.events,
      },
    };
  }

  const node = state.nodes.find((item) => item.id === chosen.nodeId);
  if (!node) {
    throw new Error(`Scheduler selected missing node ${chosen.nodeId}`);
  }

  const additions: Omit<SchedulerEvent, 'id'>[] = [];
  for (const victimId of preemptedPodIds) {
    const victim = state.pods.find((item) => item.id === victimId);
    if (victim) {
      additions.push({
        kind: 'preempted',
        message: `Preempted ${victim.name} on ${node.name} for higher-priority ${pod.name}`,
        podName: victim.name,
        nodeName: node.name,
      });
    }
  }

  const bindReason =
    preemptedPodIds.length > 0
      ? `Scheduled on ${node.name} after preempting ${preemptedPodIds.length} lower-priority pod(s)`
      : `Scheduled on ${node.name} (score ${chosen.score?.toFixed(1) ?? '—'})`;

  bindPod(state, pod, node, bindReason);
  additions.push({
    kind: 'scheduled',
    message: `Scheduled ${pod.name} → ${node.name} · score ${chosen.score?.toFixed(1) ?? '—'} · ${options.algorithm}`,
    podName: pod.name,
    nodeName: node.name,
  });

  const withLog = withEvents(state, additions);
  return {
    state: withLog.state,
    decision: {
      podId: pod.id,
      podName: pod.name,
      nodeId: node.id,
      nodeName: node.name,
      reason: bindReason,
      nodeResults: results,
      preemptedPodIds,
      events: withLog.events,
    },
  };
}

function nextPendingPod(state: SchedulerState): K8sPod | undefined {
  return state.pods
    .map((pod, index) => ({ pod, index }))
    .filter(({ pod }) => pod.status === 'pending')
    .sort((a, b) => b.pod.priority - a.pod.priority || a.index - b.index)[0]?.pod;
}

export function scheduleNextPending(
  state: SchedulerState,
  options: SchedulerOptions,
): SchedulingResult {
  const next = nextPendingPod(state);
  if (!next) return { state: cloneSchedulerState(state), decision: null };
  return schedulePod(state, next.id, options);
}

export function scheduleAllPending(
  state: SchedulerState,
  options: SchedulerOptions,
): { state: SchedulerState; decisions: SchedulingDecision[] } {
  let current = cloneSchedulerState(state);
  const decisions: SchedulingDecision[] = [];
  const attempted = new Set<string>();

  while (true) {
    const next = nextPendingPod(current);
    if (!next || attempted.has(next.id)) break;
    attempted.add(next.id);
    const result = schedulePod(current, next.id, options);
    current = result.state;
    decisions.push(result.decision);
  }

  if (decisions.length === 0) {
    return { state: current, decisions };
  }
  return { state: current, decisions };
}

export function getNodeUtilization(node: K8sNode): {
  cpuPercent: number;
  memoryPercent: number;
  gpuPercent: number;
} {
  return {
    cpuPercent: Math.min(100, Math.round((node.cpuUsed / node.cpuCapacity) * 100)),
    memoryPercent: Math.min(100, Math.round((node.memoryUsed / node.memoryCapacity) * 100)),
    gpuPercent: node.gpuCapacity > 0 ? Math.min(100, Math.round((node.gpuUsed / node.gpuCapacity) * 100)) : 0,
  };
}

/* ------------------------------------------------------------------ */
/* Scenarios                                                           */
/* ------------------------------------------------------------------ */

function createBalancedScenario(): K8sScenario {
  return {
    id: 'balanced',
    name: 'Standard cluster',
    blurb:
      'Three empty nodes, two zones. Watch LeastAllocated spread six mixed Pods as requests accumulate.',
    algorithm: 'least-allocated',
    preemption: true,
    nodes: [
      makeNode('node-a', 'worker-1', 'us-east-1a', 4, 8, { labels: { disk: 'nvme' } }),
      makeNode('node-b', 'worker-2', 'us-east-1b', 4, 8, { labels: { disk: 'nvme' } }),
      makeNode('node-c', 'worker-3', 'us-east-1c', 2, 4, { labels: { disk: 'standard' } }),
    ],
    pods: [
      makePod('web-1', 'web-1', 0.5, 512, { app: 'web', priority: 1000, podAntiAffinity: 'web' }),
      makePod('web-2', 'web-2', 0.5, 512, { app: 'web', priority: 1000, podAntiAffinity: 'web' }),
      makePod('api-1', 'api-1', 1, 1024, { app: 'api', priority: 2000 }),
      makePod('cache-1', 'cache-1', 0.25, 256, { app: 'cache', priority: 1500, podAffinity: 'api' }),
      makePod('worker-1', 'worker-1', 1.5, 1024, { app: 'worker', priority: 800, nodeSelector: { disk: 'nvme' } }),
      makePod('batch-1', 'batch-1', 2, 2048, { app: 'batch', priority: 100, kind: 'Job' }),
    ],
  };
}

function createGpuScenario(): K8sScenario {
  return {
    id: 'gpu-pool',
    name: 'Dedicated GPU pool',
    blurb:
      'A tainted GPU node needs both a matching toleration and an accelerator selector. Regular Pods should avoid it.',
    algorithm: 'least-allocated',
    preemption: true,
    nodes: [
      makeNode('node-a', 'general-1', 'us-east-1a', 4, 8),
      makeNode('node-b', 'general-2', 'us-east-1b', 4, 8),
      makeNode('node-gpu', 'gpu-1', 'us-east-1b', 8, 16, {
        labels: { accelerator: 'nvidia', disk: 'nvme' },
        taints: [{ key: 'dedicated', value: 'gpu', effect: 'NoSchedule' }],
        gpuCapacity: 1,
      }),
    ],
    pods: [
      makePod('trainer-1', 'trainer-1', 2, 4096, {
        app: 'trainer',
        priority: 5000,
        gpuRequest: 1,
        nodeSelector: { accelerator: 'nvidia' },
        tolerations: [{ key: 'dedicated', value: 'gpu', effect: 'NoSchedule' }],
        kind: 'Job',
      }),
      makePod('web-1', 'web-1', 0.5, 512, { app: 'web', priority: 1000 }),
      makePod('api-1', 'api-1', 1, 1024, { app: 'api', priority: 2000 }),
      makePod('report-1', 'report-1', 0.5, 512, { app: 'report', priority: 500 }),
    ],
  };
}

function createZonesScenario(): K8sScenario {
  const webSelectors: Partial<K8sPod> = {
    app: 'web',
    priority: 1000,
    podAntiAffinity: 'web',
  };
  return {
    id: 'zones',
    name: 'Anti-affinity cap',
    blurb:
      'Four web replicas require one-per-node anti-affinity across three nodes. The fourth replica must stay Pending.',
    algorithm: 'least-allocated',
    preemption: false,
    nodes: [
      makeNode('node-a', 'zone-a-1', 'us-east-1a', 4, 8),
      makeNode('node-b', 'zone-b-1', 'us-east-1b', 4, 8),
      makeNode('node-c', 'zone-c-1', 'us-east-1c', 4, 8),
    ],
    pods: [
      makePod('web-1', 'web-1', 0.5, 512, webSelectors),
      makePod('web-2', 'web-2', 0.5, 512, webSelectors),
      makePod('web-3', 'web-3', 0.5, 512, webSelectors),
      makePod('web-4', 'web-4', 0.5, 512, webSelectors),
    ],
  };
}

function createPressureScenario(): K8sScenario {
  const nodes = [
    makeNode('node-a', 'small-1', 'us-east-1a', 2, 4, {
      podIds: ['db-1', 'batch-1'],
      cpuUsed: 1600,
      memoryUsed: 3072,
    }),
    makeNode('node-b', 'small-2', 'us-east-1b', 2, 4, {
      podIds: ['batch-2'],
      cpuUsed: 1500,
      memoryUsed: 1024,
    }),
  ];
  const pods: K8sPod[] = [
    makePod('db-1', 'db-1', 1, 2048, {
      app: 'db',
      priority: 5000,
      status: 'running',
      nodeId: 'node-a',
      protected: true,
      kind: 'StatefulSet',
    }),
    makePod('batch-1', 'batch-1', 0.6, 1024, {
      app: 'batch',
      priority: 100,
      status: 'running',
      nodeId: 'node-a',
      kind: 'Job',
    }),
    makePod('batch-2', 'batch-2', 1.5, 1024, {
      app: 'batch',
      priority: 100,
      status: 'running',
      nodeId: 'node-b',
      kind: 'Job',
    }),
    makePod('payments-1', 'payments-1', 1, 1024, {
      app: 'payments',
      priority: 10000,
      kind: 'Deployment',
    }),
  ];
  return {
    id: 'pressure',
    name: 'Preemption pressure',
    blurb:
      'A critical payments Pod needs 1 CPU / 1Gi. Both nodes are full of lower-priority batch Pods; one node also holds a PDB-protected database.',
    algorithm: 'least-allocated',
    preemption: true,
    nodes,
    pods,
  };
}

export const K8S_SCENARIOS: K8sScenario[] = [
  createBalancedScenario(),
  createGpuScenario(),
  createZonesScenario(),
  createPressureScenario(),
];

export function getScenario(id: string): K8sScenario {
  return K8S_SCENARIOS.find((scenario) => scenario.id === id) ?? K8S_SCENARIOS[0];
}

export function createScenarioState(id: string): {
  scenario: K8sScenario;
  state: SchedulerState;
} {
  const scenario = getScenario(id);
  const nodes = scenario.nodes.map((node) => ({
    ...node,
    labels: { ...node.labels },
    taints: node.taints.map((taint) => ({ ...taint })),
    podIds: [...node.podIds],
  }));
  const pods = scenario.pods.map((pod) => ({
    ...pod,
    nodeSelector: pod.nodeSelector ? { ...pod.nodeSelector } : undefined,
    nodeAffinity: pod.nodeAffinity?.map((term) => ({ ...term })),
    tolerations: pod.tolerations?.map((toleration) => ({ ...toleration })),
  }));
  return {
    scenario,
    state: {
      nodes,
      pods,
      events: [
        {
          id: 1,
          kind: 'info',
          message: `Scenario ready: ${scenario.name}. ${pods.filter((pod) => pod.status === 'pending').length} Pod(s) pending in the scheduler queue.`,
        },
      ],
      nextEventId: 2,
    },
  };
}
