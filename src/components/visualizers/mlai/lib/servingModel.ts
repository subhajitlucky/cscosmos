export interface GpuProfile {
  id: string;
  name: string;
  vramGb: number;
  costPerHour: number;
  speed: number;
  latencyFactor: number;
}

export const GPU_PROFILES: GpuProfile[] = [
  { id: 't4', name: 'T4 16GB', vramGb: 16, costPerHour: 0.35, speed: 1.0, latencyFactor: 1.55 },
  { id: 'a10g', name: 'A10G 24GB', vramGb: 24, costPerHour: 1.0, speed: 3.2, latencyFactor: 1.15 },
  { id: 'l40s', name: 'L40S 48GB', vramGb: 48, costPerHour: 1.9, speed: 6.0, latencyFactor: 1.0 },
  { id: 'h100', name: 'H100 80GB', vramGb: 80, costPerHour: 4.2, speed: 14.0, latencyFactor: 0.8 },
];

export const MODEL_SIZES = [1.5, 7, 13, 70] as const;
export type ModelSizeB = (typeof MODEL_SIZES)[number];

export type Quantization = 'fp16' | 'int8' | 'int4';

export const QUANTIZATION: Record<
  Quantization,
  { label: string; bytesPerParam: number; speed: number; latency: number }
> = {
  fp16: { label: 'FP16', bytesPerParam: 2, speed: 1, latency: 1 },
  int8: { label: 'INT8', bytesPerParam: 1, speed: 1.7, latency: 0.78 },
  int4: { label: 'INT4', bytesPerParam: 0.55, speed: 2.3, latency: 0.64 },
};

export interface ServingConfig {
  gpuId: string;
  modelB: ModelSizeB;
  precision: Quantization;
  batchSize: number;
  cacheHit: number; // 0..0.8
}

export interface ServingResult {
  fits: boolean;
  gpu: GpuProfile;
  precision: (typeof QUANTIZATION)[Quantization];
  vramGb: number;
  singleStreamTps: number;
  totalTps: number;
  effectiveTps: number;
  p95LatencyMs: number;
  costPerMillion: number;
  meetsLatencySlo: boolean;
  meetsCostSlo: boolean;
}

export const LATENCY_SLO_MS = 2500;
export const COST_SLO_PER_MILLION = 6;

/**
 * A deliberately transparent planning model, not a benchmark.
 * Shows how memory fit, quantization, batching, and caching interact with
 * p95 latency and cost per million tokens.
 */
export function simulateServing(config: ServingConfig): ServingResult {
  const gpu =
    GPU_PROFILES.find((item) => item.id === config.gpuId) ?? GPU_PROFILES[1];
  const precision = QUANTIZATION[config.precision];
  const batch = Math.max(1, Math.round(config.batchSize));
  const cacheHit = Math.max(0, Math.min(0.8, config.cacheHit));

  const weightsGb = config.modelB * precision.bytesPerParam;
  const vramGb = weightsGb * 1.15 + 1.2 + batch * 0.12;
  const fits = vramGb <= gpu.vramGb;

  if (!fits) {
    return {
      fits: false,
      gpu,
      precision,
      vramGb,
      singleStreamTps: 0,
      totalTps: 0,
      effectiveTps: 0,
      p95LatencyMs: 0,
      costPerMillion: Infinity,
      meetsLatencySlo: false,
      meetsCostSlo: false,
    };
  }

  const singleStreamTps =
    gpu.speed * (85 / (config.modelB + 2)) * precision.speed;
  const totalTps = singleStreamTps * (1 + 0.95 * Math.log2(batch));
  const effectiveTps = totalTps / Math.max(0.2, 1 - cacheHit);

  const ttftMs =
    (120 * gpu.latencyFactor * precision.latency + batch * 18) *
    Math.max(0.55, (config.modelB / 7) ** 0.18);
  const perRequestSlowdown = 1 + 0.04 * batch;
  const decodeMs =
    (96 / Math.max(0.1, singleStreamTps / perRequestSlowdown)) *
    1000 *
    precision.latency *
    0.55;
  const p95LatencyMs = Math.round(ttftMs + decodeMs);

  const costPerMillion =
    (gpu.costPerHour / (effectiveTps * 3600)) * 1_000_000;

  return {
    fits: true,
    gpu,
    precision,
    vramGb,
    singleStreamTps: Math.round(singleStreamTps * 10) / 10,
    totalTps: Math.round(totalTps),
    effectiveTps: Math.round(effectiveTps),
    p95LatencyMs,
    costPerMillion: Math.round(costPerMillion * 100) / 100,
    meetsLatencySlo: p95LatencyMs <= LATENCY_SLO_MS,
    meetsCostSlo: costPerMillion <= COST_SLO_PER_MILLION,
  };
}
