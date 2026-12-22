import { create } from 'zustand';
import {
  AZS,
  MAX_CAPACITY,
  MIN_CAPACITY,
  SCENARIOS,
  computeMetrics,
  createInitialState,
  getScenario,
  stepSimulation,
  type Az,
  type ScenarioId,
  type SimInstance,
  type SimLogType,
  type SimulationData,
} from '../lib/cloudSimulation';

export type Instance = SimInstance;

export interface SimulationState extends SimulationData {
  addLog: (message: string, type?: SimLogType) => void;
  clearLogs: () => void;
  addInstance: (az?: Az) => void;
  removeInstance: (id: string) => void;
  setTrafficRate: (rate: number) => void;
  toggleAutoScaling: () => void;
  toggleCache: () => void;
  toggleReadReplica: () => void;
  setTargetCpu: (value: number) => void;
  toggleAZ: (az: Az) => void;
  simulateFailure: (id: string) => void;
  applyScenario: (id: ScenarioId) => void;
  reset: () => void;
  tick: () => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function logEntry(message: string, type: SimLogType = 'info') {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    message,
    type,
    timestamp: Date.now(),
  };
}

function withMetrics(state: SimulationData): SimulationData {
  const metrics = computeMetrics(state);
  return {
    ...state,
    metrics,
    instances: state.instances.map((instance) => ({
      ...instance,
      load: instance.status === 'healthy' ? metrics.cpuUtilization : 0,
    })),
  };
}

function seedState(scenarioId: ScenarioId): SimulationData {
  const scenario = getScenario(scenarioId);
  const base = createInitialState(scenarioId, Date.now());
  return {
    ...base,
    logs: [
      {
        id: `${scenarioId}-init`,
        message: `Scenario loaded: ${scenario.name} — ${scenario.description}`,
        type: 'success',
        timestamp: Date.now(),
      },
    ],
  };
}

const initial = seedState('steady');

export const useSimulationStore = create<SimulationState>((set, get) => ({
  ...initial,

  addLog: (message, type = 'info') =>
    set((state) => ({
      logs: [logEntry(message, type), ...state.logs].slice(0, 60),
    })),

  clearLogs: () => set({ logs: [] }),

  setTrafficRate: (rate) =>
    set((state) => {
      const trafficRate = clamp(Math.round(rate), 0, 100);
      return withMetrics({ ...state, trafficRate, scenario: null });
    }),

  toggleAutoScaling: () =>
    set((state) => {
      const autoScalingEnabled = !state.autoScalingEnabled;
      return {
        ...withMetrics({
          ...state,
          autoScalingEnabled,
          scenario: null,
        }),
        logs: [
          logEntry(
            `Auto Scaling Group ${autoScalingEnabled ? 'enabled' : 'disabled'} — target ${state.targetCpu}% CPU`,
            autoScalingEnabled ? 'success' : 'warning',
          ),
          ...state.logs,
        ].slice(0, 60),
      };
    }),

  toggleCache: () =>
    set((state) => {
      const cacheEnabled = !state.cacheEnabled;
      return {
        ...withMetrics({ ...state, cacheEnabled, scenario: null }),
        logs: [
          logEntry(
            cacheEnabled
              ? 'Cache layer enabled (Redis) — DB load and latency reduced'
              : 'Cache layer disabled',
            cacheEnabled ? 'success' : 'warning',
          ),
          ...state.logs,
        ].slice(0, 60),
      };
    }),

  toggleReadReplica: () =>
    set((state) => {
      const readReplicaEnabled = !state.readReplicaEnabled;
      return {
        ...withMetrics({ ...state, readReplicaEnabled, scenario: null }),
        logs: [
          logEntry(
            readReplicaEnabled
              ? 'Read replica enabled — read traffic offloaded from primary'
              : 'Read replica disabled',
            readReplicaEnabled ? 'success' : 'warning',
          ),
          ...state.logs,
        ].slice(0, 60),
      };
    }),

  setTargetCpu: (value) =>
    set((state) => ({
      ...state,
      targetCpu: clamp(Math.round(value), 40, 85),
      scenario: null,
    })),

  addInstance: (az) =>
    set((state) => {
      if (state.instances.length >= state.maxInstances) {
        return {
          logs: [
            logEntry(
              `Fleet already at max capacity (${state.maxInstances} instances)`,
              'warning',
            ),
            ...state.logs,
          ].slice(0, 60),
        };
      }
      if (state.activeAZs.length === 0) {
        return {
          logs: [
            logEntry(
              'Cannot deploy: every Availability Zone is offline',
              'error',
            ),
            ...state.logs,
          ].slice(0, 60),
        };
      }
      const nextSeq = state.nextInstanceSeq + 1;
      const targetAz =
        az && state.activeAZs.includes(az)
          ? az
          : state.activeAZs[(nextSeq - 1) % state.activeAZs.length];
      const id = `i-${nextSeq}`;
      const nextState = withMetrics({
        ...state,
        instances: [
          ...state.instances,
          {
            id,
            az: targetAz,
            status: 'initializing',
            load: 0,
            createdAt: Date.now(),
          },
        ],
        nextInstanceSeq: nextSeq,
        scenario: null,
      });
      return {
        ...nextState,
        logs: [
          logEntry(`Deploying instance ${id} in ${targetAz}`, 'info'),
          ...state.logs,
        ].slice(0, 60),
      };
    }),

  removeInstance: (id) =>
    set((state) => ({
      ...withMetrics({
        ...state,
        instances: state.instances.filter((instance) => instance.id !== id),
        scenario: null,
      }),
      logs: [
        logEntry(`Terminating instance ${id}`, 'warning'),
        ...state.logs,
      ].slice(0, 60),
    })),

  simulateFailure: (id) =>
    set((state) => {
      const target = state.instances.find((instance) => instance.id === id);
      if (!target || target.status === 'unhealthy') return state;
      return {
        ...withMetrics({
          ...state,
          instances: state.instances.map((instance) =>
            instance.id === id
              ? { ...instance, status: 'unhealthy' as const, load: 0 }
              : instance,
          ),
          scenario: null,
        }),
        logs: [
          logEntry(`Instance ${id} failed its health check`, 'error'),
          ...state.logs,
        ].slice(0, 60),
      };
    }),

  toggleAZ: (az) =>
    set((state) => {
      const wasActive = state.activeAZs.includes(az);
      const activeAZs = wasActive
        ? state.activeAZs.filter((zone) => zone !== az)
        : AZS.filter((zone) => zone === az || state.activeAZs.includes(zone));
      const affected = state.instances.filter(
        (instance) => instance.az === az,
      ).length;
      const instances = state.instances.map((instance) => {
        if (instance.az !== az) return instance;
        if (wasActive) {
          return {
            ...instance,
            status: 'unhealthy' as const,
            load: 0,
          };
        }
        return instance.status === 'unhealthy'
          ? { ...instance, status: 'healthy' as const }
          : instance;
      });
      const message = wasActive
        ? `AZ ${az} marked OFFLINE — ${affected} instance(s) unhealthy`
        : `AZ ${az} back ONLINE — instances in the zone recovering`;
      return {
        ...withMetrics({
          ...state,
          activeAZs,
          instances,
          scenario: null,
        }),
        logs: [
          logEntry(message, wasActive ? 'error' : 'success'),
          ...state.logs,
        ].slice(0, 60),
      };
    }),

  applyScenario: (id) => set(seedState(id)),

  reset: () =>
    set(() => {
      const next = seedState('steady');
      return {
        ...next,
        logs: [
          {
            id: `reset-${Date.now()}`,
            message: 'Factory reset — Steady State restored',
            type: 'info',
            timestamp: Date.now(),
          },
        ],
      };
    }),

  tick: () =>
    set((state) => {
      const result = stepSimulation(state, Date.now());
      const events = result.events.map((event) => logEntry(event.message, event.type));
      return {
        ...result.state,
        logs: [...events.reverse(), ...state.logs].slice(0, 60),
      };
    }),
}));

export { SCENARIOS, MAX_CAPACITY, MIN_CAPACITY };
