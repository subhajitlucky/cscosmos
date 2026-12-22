export const AZS = ['us-east-1a', 'us-east-1b', 'us-east-1c'] as const;
export type Az = (typeof AZS)[number];

export type InstanceStatus = 'initializing' | 'healthy' | 'unhealthy';

export interface SimInstance {
  id: string;
  status: InstanceStatus;
  az: Az;
  load: number;
  createdAt: number;
}

export type SimLogType = 'info' | 'warning' | 'error' | 'success';

export interface SimLog {
  id: string;
  message: string;
  type: SimLogType;
  timestamp: number;
}

export interface SimMetrics {
  cpuUtilization: number;
  latency: number;
  errorRate: number;
  activeSessions: number;
  dbLoad: number;
  costPerHour: number;
}

export interface SimHistoryPoint {
  cpu: number;
  latency: number;
  errorRate: number;
}

export type ScenarioId = 'steady' | 'flash-sale' | 'az-outage' | 'cost-tune';

export const INSTANCE_CAPACITY_RPS = 20;
export const BOOT_TIME_MS = 3000;
export const SCALE_OUT_COOLDOWN_MS = 3000;
export const SCALE_IN_COOLDOWN_MS = 5000;
export const MIN_CAPACITY = 2;
export const MAX_CAPACITY = 8;
export const HISTORY_LIMIT = 30;

export const COSTS = {
  instancePerHour: 0.1,
  cachePerHour: 0.06,
  replicaPerHour: 0.11,
} as const;

export interface SimulationData {
  instances: SimInstance[];
  trafficRate: number;
  autoScalingEnabled: boolean;
  cacheEnabled: boolean;
  readReplicaEnabled: boolean;
  targetCpu: number;
  maxInstances: number;
  activeAZs: Az[];
  logs: SimLog[];
  metrics: SimMetrics;
  history: SimHistoryPoint[];
  scenario: ScenarioId | null;
  autoScaleEvents: number;
  nextInstanceSeq: number;
  lastScaleAt: number;
}

export interface ScenarioDefinition {
  id: ScenarioId;
  name: string;
  description: string;
  trafficRate: number;
  autoScalingEnabled: boolean;
  cacheEnabled: boolean;
  readReplicaEnabled: boolean;
  targetCpu: number;
  maxInstances: number;
  activeAZs: Az[];
  instances: Array<{ az: Az; status?: InstanceStatus }>;
}

export const SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'steady',
    name: 'Steady State',
    description: 'Normal traffic on a two-instance fleet across two AZs.',
    trafficRate: 20,
    autoScalingEnabled: false,
    cacheEnabled: false,
    readReplicaEnabled: false,
    targetCpu: 60,
    maxInstances: 6,
    activeAZs: [...AZS],
    instances: [{ az: 'us-east-1a' }, { az: 'us-east-1b' }],
  },
  {
    id: 'flash-sale',
    name: 'Flash Sale',
    description: 'Traffic spikes to 90 req/s. Auto Scaling, cache, and replica are on.',
    trafficRate: 90,
    autoScalingEnabled: true,
    cacheEnabled: true,
    readReplicaEnabled: true,
    targetCpu: 60,
    maxInstances: 8,
    activeAZs: [...AZS],
    instances: [{ az: 'us-east-1a' }, { az: 'us-east-1b' }],
  },
  {
    id: 'az-outage',
    name: 'AZ Outage',
    description: 'us-east-1c goes offline while traffic stays at 45 req/s.',
    trafficRate: 45,
    autoScalingEnabled: true,
    cacheEnabled: true,
    readReplicaEnabled: false,
    targetCpu: 60,
    maxInstances: 8,
    activeAZs: ['us-east-1a', 'us-east-1b'],
    instances: [
      { az: 'us-east-1a' },
      { az: 'us-east-1b' },
      { az: 'us-east-1c', status: 'unhealthy' },
    ],
  },
  {
    id: 'cost-tune',
    name: 'Cost Tune',
    description: 'Moderate traffic with cache and read replica enabled, no Auto Scaling.',
    trafficRate: 30,
    autoScalingEnabled: false,
    cacheEnabled: true,
    readReplicaEnabled: true,
    targetCpu: 60,
    maxInstances: 4,
    activeAZs: [...AZS],
    instances: [{ az: 'us-east-1a' }, { az: 'us-east-1b' }],
  },
];

export function getScenario(id: ScenarioId): ScenarioDefinition {
  return SCENARIOS.find((scenario) => scenario.id === id) ?? SCENARIOS[0];
}

export function countHealthy(instances: readonly SimInstance[]): number {
  return instances.filter((instance) => instance.status === 'healthy').length;
}

export function shortAz(az: string): string {
  return (az.split('-').pop() ?? az).toUpperCase();
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Pure metric model for the Cloud Lab.
 * 20 req/s per healthy instance is 100% CPU (matching the original 10 req/s → 25% baseline).
 * Cache lowers latency and DB load but does not fix an overloaded application tier.
 */
export function computeMetrics(
  input: Pick<
    SimulationData,
    'instances' | 'trafficRate' | 'cacheEnabled' | 'readReplicaEnabled'
  >,
): SimMetrics {
  const healthy = countHealthy(input.instances);
  const activeSessions = input.trafficRate * 10;
  const costPerHour = round2(
    input.instances.length * COSTS.instancePerHour +
      (input.cacheEnabled ? COSTS.cachePerHour : 0) +
      (input.readReplicaEnabled ? COSTS.replicaPerHour : 0),
  );

  if (healthy === 0) {
    return {
      cpuUtilization: 0,
      latency: 999,
      errorRate: 100,
      activeSessions,
      dbLoad: 0,
      costPerHour,
    };
  }

  const perInstance = input.trafficRate / healthy;
  const cpuUtilization = Math.min(
    100,
    (perInstance / INSTANCE_CAPACITY_RPS) * 100,
  );
  const overCapacity = Math.max(0, perInstance - INSTANCE_CAPACITY_RPS * 0.8);
  const errorRate = Math.min(100, overCapacity * 2.2);

  let latency =
    18 + Math.max(0, cpuUtilization - 60) * 1.2 + overCapacity * 0.6;
  if (input.cacheEnabled) latency = 8 + latency * 0.55;
  if (input.readReplicaEnabled) latency *= 0.92;
  latency = Math.round(Math.min(999, latency));

  let dbLoad = Math.min(100, (input.trafficRate / 45) * 100);
  if (input.cacheEnabled) dbLoad *= 0.45;
  if (input.readReplicaEnabled) dbLoad *= 0.7;

  return {
    cpuUtilization: Math.round(cpuUtilization),
    latency,
    errorRate: Math.round(errorRate * 10) / 10,
    activeSessions,
    dbLoad: Math.round(dbLoad),
    costPerHour,
  };
}

function makeInstance(
  seq: number,
  az: Az,
  status: InstanceStatus,
  createdAt: number,
): SimInstance {
  return { id: `i-${seq}`, az, status, load: 0, createdAt };
}

export function createInitialState(scenarioId: ScenarioId, now = 0): SimulationData {
  const scenario = getScenario(scenarioId);
  const instances = scenario.instances.map((entry, index) =>
    makeInstance(
      index + 1,
      entry.az,
      entry.status ?? 'healthy',
      now,
    ),
  );
  const base: SimulationData = {
    instances,
    trafficRate: scenario.trafficRate,
    autoScalingEnabled: scenario.autoScalingEnabled,
    cacheEnabled: scenario.cacheEnabled,
    readReplicaEnabled: scenario.readReplicaEnabled,
    targetCpu: scenario.targetCpu,
    maxInstances: scenario.maxInstances,
    activeAZs: [...scenario.activeAZs],
    logs: [],
    metrics: {
      cpuUtilization: 0,
      latency: 0,
      errorRate: 0,
      activeSessions: 0,
      dbLoad: 0,
      costPerHour: 0,
    },
    history: [],
    scenario: scenarioId,
    autoScaleEvents: 0,
    nextInstanceSeq: scenario.instances.length,
    lastScaleAt: 0,
  };
  const metrics = computeMetrics(base);
  return {
    ...base,
    metrics,
    instances: instances.map((instance) => ({
      ...instance,
      load: instance.status === 'healthy' ? metrics.cpuUtilization : 0,
    })),
    history: [
      {
        cpu: metrics.cpuUtilization,
        latency: metrics.latency,
        errorRate: metrics.errorRate,
      },
    ],
  };
}

export interface SimulationEvent {
  message: string;
  type: SimLogType;
}

export interface SimulationStepResult {
  state: SimulationData;
  events: SimulationEvent[];
}

/**
 * Advance the fleet by one second. Pure given `now`, so it is covered by unit tests.
 */
export function stepSimulation(
  prev: SimulationData,
  now: number,
): SimulationStepResult {
  const events: SimulationEvent[] = [];
  let nextInstanceSeq = prev.nextInstanceSeq;
  let autoScaleEvents = prev.autoScaleEvents;
  const lastScaleAt = prev.lastScaleAt;

  let instances: SimInstance[] = prev.instances.map((instance) => {
    if (
      instance.status === 'initializing' &&
      now - instance.createdAt >= BOOT_TIME_MS
    ) {
      events.push({
        message: `Instance ${instance.id} passed health checks in ${shortAz(instance.az)}`,
        type: 'success',
      });
      return { ...instance, status: 'healthy' as const };
    }
    if (
      instance.status !== 'unhealthy' &&
      !prev.activeAZs.includes(instance.az)
    ) {
      return { ...instance, status: 'unhealthy' as const };
    }
    return instance;
  });

  let working: SimulationData = {
    ...prev,
    instances,
    autoScaleEvents,
    nextInstanceSeq,
    lastScaleAt,
  };

  if (prev.autoScalingEnabled) {
    // Self-healing: replace unhealthy instances in an active AZ.
    const unhealthy = instances.filter(
      (instance) => instance.status === 'unhealthy',
    );
    if (unhealthy.length > 0 && prev.activeAZs.length > 0) {
      const kept = instances.filter(
        (instance) => instance.status !== 'unhealthy',
      );
      const replacements: SimInstance[] = [];
      for (const bad of unhealthy) {
        if (kept.length + replacements.length >= prev.maxInstances) break;
        nextInstanceSeq += 1;
        const az =
          prev.activeAZs[
            (nextInstanceSeq - 1) % prev.activeAZs.length
          ];
        const id = `i-${nextInstanceSeq}`;
        replacements.push({
          id,
          az,
          status: 'initializing',
          load: 0,
          createdAt: now,
        });
        events.push({
          message: `Auto Scaling replaced unhealthy ${bad.id} with ${id} in ${shortAz(az)}`,
          type: 'warning',
        });
      }
      if (replacements.length > 0) {
        instances = [...kept, ...replacements];
        working = { ...working, instances };
      }
    }

    if (prev.activeAZs.length > 0) {
      const before = computeMetrics(working);
      const sinceScale = now - lastScaleAt;

      if (
        before.cpuUtilization > prev.targetCpu &&
        working.instances.length < prev.maxInstances &&
        sinceScale >= SCALE_OUT_COOLDOWN_MS
      ) {
        nextInstanceSeq += 1;
        const az =
          prev.activeAZs[(nextInstanceSeq - 1) % prev.activeAZs.length];
        const id = `i-${nextInstanceSeq}`;
        working = {
          ...working,
          instances: [
            ...working.instances,
            {
              id,
              az,
              status: 'initializing',
              load: 0,
              createdAt: now,
            },
          ],
          lastScaleAt: now,
          autoScaleEvents: autoScaleEvents + 1,
          nextInstanceSeq,
        };
        autoScaleEvents += 1;
        events.push({
          message: `Scale-out: CPU ${before.cpuUtilization}% above target ${prev.targetCpu}% — launching ${id} in ${shortAz(az)}`,
          type: 'info',
        });
      } else if (
        before.cpuUtilization < prev.targetCpu - 25 &&
        working.instances.length > MIN_CAPACITY &&
        countHealthy(working.instances) > MIN_CAPACITY &&
        sinceScale >= SCALE_IN_COOLDOWN_MS
      ) {
        const victim = [...working.instances]
          .reverse()
          .find((instance) => instance.status === 'healthy');
        if (victim) {
          working = {
            ...working,
            instances: working.instances.filter(
              (instance) => instance.id !== victim.id,
            ),
            lastScaleAt: now,
            nextInstanceSeq,
          };
          events.push({
            message: `Scale-in: CPU ${before.cpuUtilization}% below target — draining ${victim.id}`,
            type: 'info',
          });
        }
      }
    }
  }

  const metrics = computeMetrics(working);
  const nextInstances = working.instances.map((instance) => ({
    ...instance,
    load: instance.status === 'healthy' ? metrics.cpuUtilization : 0,
  }));
  const history = [
    ...prev.history,
    {
      cpu: metrics.cpuUtilization,
      latency: metrics.latency,
      errorRate: metrics.errorRate,
    },
  ].slice(-HISTORY_LIMIT);

  return {
    state: {
      ...working,
      instances: nextInstances,
      metrics,
      history,
      nextInstanceSeq,
      autoScaleEvents,
    },
    events,
  };
}

export type MissionSnapshot = Pick<
  SimulationData,
  | 'instances'
  | 'trafficRate'
  | 'activeAZs'
  | 'autoScalingEnabled'
  | 'cacheEnabled'
  | 'readReplicaEnabled'
  | 'metrics'
  | 'autoScaleEvents'
>;

export interface LabMissionDefinition {
  id: string;
  title: string;
  description: string;
  hint: string;
  check: (state: MissionSnapshot) => boolean;
}

export const LAB_MISSIONS: LabMissionDefinition[] = [
  {
    id: 'surge',
    title: 'Survive the surge',
    description:
      'Handle 60+ req/s with at least four healthy instances and under 2% errors.',
    hint: 'Try the Flash Sale scenario or raise traffic and turn on Auto Scaling.',
    check: (state) =>
      state.trafficRate >= 60 &&
      countHealthy(state.instances) >= 4 &&
      state.metrics.errorRate <= 2,
  },
  {
    id: 'outage',
    title: 'Survive an AZ outage',
    description:
      'Serve 30+ req/s with at least one AZ offline and under 2% errors.',
    hint: 'Load AZ Outage, or toggle an AZ offline and let the fleet heal.',
    check: (state) =>
      state.activeAZs.length < 3 &&
      state.trafficRate >= 30 &&
      state.metrics.errorRate <= 2 &&
      countHealthy(state.instances) >= 2,
  },
  {
    id: 'elastic',
    title: 'Let Auto Scaling work',
    description:
      'Trigger two or more automatic scale-out events and keep the fleet healthy.',
    hint: 'Enable Auto Scaling, then push traffic above the CPU target.',
    check: (state) =>
      state.autoScalingEnabled &&
      state.autoScaleEvents >= 2 &&
      countHealthy(state.instances) >= 3 &&
      state.metrics.errorRate <= 5,
  },
  {
    id: 'cache',
    title: 'Make it fast',
    description:
      'Serve 20+ req/s with cache and read replica on, under 35ms latency and under 2% errors.',
    hint: 'Try the Cost Tune scenario, or enable Cache and Read Replica at moderate traffic.',
    check: (state) =>
      state.cacheEnabled &&
      state.readReplicaEnabled &&
      state.trafficRate >= 20 &&
      state.metrics.latency <= 35 &&
      state.metrics.errorRate <= 2,
  },
];

export function evaluateMissions(state: MissionSnapshot): string[] {
  return LAB_MISSIONS.filter((mission) => mission.check(state)).map(
    (mission) => mission.id,
  );
}
