'use client';

import { useMemo, useState } from 'react';
import { Cpu, Gauge, Server } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  COST_SLO_PER_MILLION,
  GPU_PROFILES,
  LATENCY_SLO_MS,
  MODEL_SIZES,
  QUANTIZATION,
  simulateServing,
  type ModelSizeB,
  type Quantization,
} from '../lib/servingModel';

const PRESETS = [
  {
    id: 'saver',
    label: 'Cost saver',
    config: { gpuId: 't4', modelB: 1.5 as ModelSizeB, precision: 'int8' as Quantization, batchSize: 16, cacheHit: 30 },
  },
  {
    id: 'balanced',
    label: 'Balanced 7B',
    config: { gpuId: 'a10g', modelB: 7 as ModelSizeB, precision: 'int8' as Quantization, batchSize: 8, cacheHit: 20 },
  },
  {
    id: 'quality',
    label: 'Large model',
    config: { gpuId: 'h100', modelB: 70 as ModelSizeB, precision: 'int4' as Quantization, batchSize: 8, cacheHit: 10 },
  },
];

export function ServingLab() {
  const [gpuId, setGpuId] = useState('a10g');
  const [modelB, setModelB] = useState<ModelSizeB>(7);
  const [precision, setPrecision] = useState<Quantization>('fp16');
  const [batchSize, setBatchSize] = useState(4);
  const [cacheHit, setCacheHit] = useState(20);

  const result = useMemo(
    () =>
      simulateServing({
        gpuId,
        modelB,
        precision,
        batchSize,
        cacheHit: cacheHit / 100,
      }),
    [gpuId, modelB, precision, batchSize, cacheHit],
  );

  const advice = !result.fits
    ? `Out of memory: ${result.gpu.name} has ${result.gpu.vramGb} GB, but this plan needs ~${result.vramGb.toFixed(1)} GB. Switch to INT8/INT4 or a GPU with more VRAM.`
    : !result.meetsLatencySlo
      ? `p95 latency is ${result.p95LatencyMs} ms, above the ${LATENCY_SLO_MS} ms SLO. Try INT8/INT4, a faster GPU, or a smaller model — and verify quality on your eval set.`
      : !result.meetsCostSlo
        ? `Cost is $${result.costPerMillion.toFixed(2)} per 1M tokens, above the $${COST_SLO_PER_MILLION} target. Raise batch utilization, add caching, or route easy requests to a smaller model.`
        : 'Within both SLOs. Validate against a real load test with production prompt/output lengths before committing GPU capacity.';

  return (
    <div className="ml-lab-shell">
      <div className="ml-lab-head">
        <div>
          <div className="ml-kicker">Lab 04 · Inference serving &amp; GPU economics</div>
          <h2 className="ml-h3" style={{ marginTop: '0.25rem' }}>
            Serving &amp; GPU Cost Lab
          </h2>
        </div>
        <span className={cn('ml-chip', result.fits && result.meetsLatencySlo && result.meetsCostSlo ? 'ml-chip-ok' : 'ml-chip-warn')}>
          {!result.fits ? 'OOM plan' : result.meetsLatencySlo && result.meetsCostSlo ? 'SLO pass' : 'SLO trade-off'}
        </span>
      </div>

      <div className="ml-lab-body">
        <div className="ml-lab-controls">
          <div className="ml-control-group">
            <div className="ml-control-head">
              <span>Quick profiles</span>
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <div className="ml-stack ml-gap-xs">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="ml-btn ml-btn-sm ml-btn-outline"
                  onClick={() => {
                    setGpuId(preset.config.gpuId);
                    setModelB(preset.config.modelB);
                    setPrecision(preset.config.precision);
                    setBatchSize(preset.config.batchSize);
                    setCacheHit(preset.config.cacheHit);
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ml-control-group">
            <label htmlFor="serving-lab-gpu" className="ml-control-head">
              <span>GPU</span>
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            </label>
            <select
              id="serving-lab-gpu"
              className="ml-select"
              value={gpuId}
              onChange={(event) => setGpuId(event.target.value)}
            >
              {GPU_PROFILES.map((gpu) => (
                <option key={gpu.id} value={gpu.id}>
                  {gpu.name} · {gpu.vramGb}GB · ${gpu.costPerHour}/h
                </option>
              ))}
            </select>
            <label htmlFor="serving-lab-model" className="ml-control-head" style={{ marginTop: '0.6rem' }}>
              <span>Model parameters</span>
              <strong>{modelB}B</strong>
            </label>
            <select
              id="serving-lab-model"
              className="ml-select"
              value={modelB}
              onChange={(event) => setModelB(Number(event.target.value) as ModelSizeB)}
            >
              {MODEL_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}B parameters
                </option>
              ))}
            </select>
          </div>

          <div className="ml-control-group">
            <div className="ml-control-head">
              <span>Precision</span>
              <strong>{QUANTIZATION[precision].label}</strong>
            </div>
            <div className="ml-tab-row" role="group" aria-label="Precision">
              {(Object.keys(QUANTIZATION) as Quantization[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  className={cn('ml-tab', precision === key && 'is-active')}
                  aria-pressed={precision === key}
                  onClick={() => setPrecision(key)}
                >
                  {QUANTIZATION[key].label}
                </button>
              ))}
            </div>
          </div>

          <div className="ml-control-group">
            <label htmlFor="serving-lab-batch" className="ml-control-head">
              <span>Batch size</span>
              <strong>{batchSize}</strong>
            </label>
            <input
              id="serving-lab-batch"
              type="range"
              min={1}
              max={32}
              step={1}
              value={batchSize}
              onChange={(event) => setBatchSize(Number(event.target.value))}
              className="ml-range"
            />
            <label htmlFor="serving-lab-cache" className="ml-control-head" style={{ marginTop: '0.65rem' }}>
              <span>Cache hit rate</span>
              <strong>{cacheHit}%</strong>
            </label>
            <input
              id="serving-lab-cache"
              type="range"
              min={0}
              max={80}
              step={5}
              value={cacheHit}
              onChange={(event) => setCacheHit(Number(event.target.value))}
              className="ml-range"
            />
          </div>
        </div>

        <div className="ml-lab-stage ml-stack ml-gap-md">
          {!result.fits ? (
            <div className="ml-feedback is-bad" role="status" data-testid="serving-status">
              <strong>OOM — does not fit on {result.gpu.name}.</strong> Estimated VRAM need is{' '}
              {result.vramGb.toFixed(1)} GB for weights, KV cache, and overhead. Reduce precision
              or pick a larger GPU.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
                gap: '0.55rem',
              }}
            >
              <div className="ml-metric">
                <span>p95 latency</span>
                <strong data-testid="serving-latency" className={result.meetsLatencySlo ? 'ml-ok' : 'ml-warn'}>
                  {result.p95LatencyMs} ms
                </strong>
              </div>
              <div className="ml-metric">
                <span>Cost / 1M tokens</span>
                <strong data-testid="serving-cost" className={result.meetsCostSlo ? 'ml-ok' : 'ml-warn'}>
                  ${result.costPerMillion.toFixed(2)}
                </strong>
              </div>
              <div className="ml-metric">
                <span>Effective throughput</span>
                <strong data-testid="serving-throughput">{result.effectiveTps} tok/s</strong>
              </div>
              <div className="ml-metric">
                <span>Single-stream speed</span>
                <strong>{result.singleStreamTps} tok/s</strong>
              </div>
              <div className="ml-metric">
                <span>VRAM used</span>
                <strong>
                  {result.vramGb.toFixed(1)} / {result.gpu.vramGb} GB
                </strong>
              </div>
            </div>
          )}

          <div className="ml-card-flat" style={{ padding: '0.85rem' }}>
            <div className="ml-stack ml-gap-sm">
              <div>
                <div className="ml-row ml-between">
                  <span className="ml-mono-label">VRAM utilization</span>
                  <span className="ml-mono-label">
                    {result.vramGb.toFixed(1)} GB / {result.gpu.vramGb} GB
                  </span>
                </div>
                <div className="ml-meter is-danger" style={{ marginTop: '0.3rem' }} aria-hidden="true">
                  <span
                    style={{
                      width: `${Math.min(100, (result.vramGb / result.gpu.vramGb) * 100)}%`,
                      background: result.fits ? 'var(--ml-teal-solid)' : 'var(--ml-danger)',
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="ml-row ml-between">
                  <span className="ml-mono-label">p95 latency vs {LATENCY_SLO_MS} ms SLO</span>
                  <span className="ml-mono-label">
                    {result.fits ? `${result.p95LatencyMs} ms` : 'n/a'}
                  </span>
                </div>
                <div className="ml-meter is-teal" style={{ marginTop: '0.3rem' }} aria-hidden="true">
                  <span
                    style={{
                      width: result.fits
                        ? `${Math.min(100, (result.p95LatencyMs / (LATENCY_SLO_MS * 2)) * 100)}%`
                        : '0%',
                      background: result.fits && result.meetsLatencySlo ? 'var(--ml-ok)' : 'var(--ml-warn)',
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="ml-row ml-between">
                  <span className="ml-mono-label">Cost / 1M tokens vs ${COST_SLO_PER_MILLION} SLO</span>
                  <span className="ml-mono-label">
                    {result.fits ? `$${result.costPerMillion.toFixed(2)}` : 'n/a'}
                  </span>
                </div>
                <div className="ml-meter" style={{ marginTop: '0.3rem' }} aria-hidden="true">
                  <span
                    style={{
                      width: result.fits
                        ? `${Math.min(100, (result.costPerMillion / (COST_SLO_PER_MILLION * 2)) * 100)}%`
                        : '0%',
                      background: result.fits && result.meetsCostSlo ? 'var(--ml-ok)' : 'var(--ml-warn)',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div
            className={cn(
              'ml-feedback',
              result.fits && result.meetsLatencySlo && result.meetsCostSlo ? 'is-ok' : 'is-bad',
            )}
            aria-live="polite"
            data-testid="serving-advice"
          >
            <span className="ml-row ml-gap-sm" style={{ alignItems: 'flex-start' }}>
              <Server className="h-4 w-4" style={{ flex: '0 0 auto', marginTop: '2px' }} aria-hidden="true" />
              <span>{advice}</span>
            </span>
          </div>

          <p className="ml-body" style={{ fontSize: '0.74rem' }}>
            Transparent planning model: weights × precision bytes + KV/overhead for VRAM,
            GPU throughput scaled by model size and precision, logarithmic batching gain,
            cache offload, and 96 output tokens per request. Real latency depends on kernels,
            sequence lengths, concurrency, and load-test measurements.
          </p>
        </div>
      </div>
    </div>
  );
}
