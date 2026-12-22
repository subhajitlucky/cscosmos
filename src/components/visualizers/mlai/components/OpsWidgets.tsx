'use client';

import { useMemo, useState } from 'react';
import { Activity, BarChart3, Gauge, GitCommitHorizontal, ShieldCheck } from 'lucide-react';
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

/* -------------------------------------------------------------------------- */
/* TrackingWidget                                                             */
/* -------------------------------------------------------------------------- */

const TRACKING_FIELDS = [
  { id: 'code', label: 'Git commit + diff', detail: 'a1b2c3d · clean tree' },
  { id: 'data', label: 'Dataset snapshot + split', detail: 'churn-2026-10-01 · sha 9f2c' },
  { id: 'config', label: 'Hyperparameters', detail: 'lr=0.03 · leaves=31 · seed=42' },
  { id: 'env', label: 'Environment lock', detail: 'python 3.12 · lightgbm 4.5' },
  { id: 'metrics', label: 'Metrics + artifact', detail: 'val_auc=0.842 · model.bin' },
] as const;

export function TrackingWidget() {
  const [logged, setLogged] = useState<Record<string, boolean>>({
    code: true,
    data: true,
    config: true,
    env: false,
    metrics: true,
  });
  const [compareRun, setCompareRun] = useState(true);
  const count = TRACKING_FIELDS.filter((field) => logged[field.id]).length;
  const complete = count === TRACKING_FIELDS.length;

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Run ledger completeness</span>
        <GitCommitHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div className="ml-stack ml-gap-xs">
        {TRACKING_FIELDS.map((field) => {
          const on = Boolean(logged[field.id]);
          return (
            <button
              key={field.id}
              type="button"
              className="ml-row ml-between ml-gap-sm ml-card-flat"
              style={{
                padding: '0.5rem 0.65rem',
                textAlign: 'left',
                cursor: 'pointer',
                borderColor: on ? 'var(--ml-ok-line)' : 'var(--ml-warn-line)',
                background: on ? 'var(--ml-ok-soft)' : 'var(--ml-warn-soft)',
              }}
              aria-pressed={on}
              onClick={() =>
                setLogged((current) => ({ ...current, [field.id]: !current[field.id] }))
              }
            >
              <span style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ml-ink)' }}>
                  {field.label}
                </strong>
                <span className="ml-mono-label" style={{ textTransform: 'none', letterSpacing: '0.02em' }}>
                  {field.detail}
                </span>
              </span>
              <span className={cn('ml-chip', on ? 'ml-chip-ok' : 'ml-chip-warn')}>
                {on ? 'logged' : 'missing'}
              </span>
            </button>
          );
        })}
      </div>
      <div className="ml-row ml-between" style={{ marginTop: '0.65rem' }}>
        <span className="ml-mono-label">Run reproducibility</span>
        <strong className="ml-font-mono" style={{ fontSize: '0.85rem' }}>
          {count}/{TRACKING_FIELDS.length} fields
        </strong>
      </div>
      <div className="ml-meter" style={{ marginTop: '0.3rem' }} aria-hidden="true">
        <span
          style={{
            width: `${(count / TRACKING_FIELDS.length) * 100}%`,
            background: complete ? 'var(--ml-ok)' : 'var(--ml-warn)',
          }}
        />
      </div>
      <button
        type="button"
        className={cn('ml-switch', compareRun && 'is-on')}
        style={{ marginTop: '0.65rem' }}
        aria-pressed={compareRun}
        onClick={() => setCompareRun((value) => !value)}
      >
        Compare Run A vs Run B on the same evaluation set
      </button>
      <p className={cn('ml-feedback ml-margin-top', complete && compareRun ? 'is-ok' : 'is-bad')}>
        {complete && compareRun
          ? 'Auditable: anyone can rebuild the run from the ledger and compare deltas fairly.'
          : !complete
            ? 'Missing fields mean the best run cannot be regenerated or trusted. Log data snapshot, code, config, environment, and artifacts automatically.'
            : 'Comparing runs without the same evaluation set or schema can make noise look like an improvement.'}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ServingWidget (serving + gpu-cost modes)                                   */
/* -------------------------------------------------------------------------- */

export function ServingWidget({ mode = 'serving' }: { mode?: 'serving' | 'gpu-cost' }) {
  const [gpuId, setGpuId] = useState(mode === 'gpu-cost' ? 'h100' : 'a10g');
  const [modelB, setModelB] = useState<ModelSizeB>(mode === 'gpu-cost' ? 70 : 7);
  const [precision, setPrecision] = useState<Quantization>(mode === 'gpu-cost' ? 'int4' : 'fp16');
  const [batchSize, setBatchSize] = useState(8);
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

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>{mode === 'gpu-cost' ? 'GPU cost & fit calculator' : 'Inference serving planner'}</span>
        <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div className="ml-grid-2 ml-gap-sm">
        <div>
          <label htmlFor="ml-serving-gpu" className="ml-mono-label" style={{ display: 'block', marginBottom: '0.3rem' }}>
            GPU
          </label>
          <select
            id="ml-serving-gpu"
            className="ml-select"
            value={gpuId}
            onChange={(event) => setGpuId(event.target.value)}
          >
            {GPU_PROFILES.map((gpu) => (
              <option key={gpu.id} value={gpu.id}>
                {gpu.name} · ${gpu.costPerHour}/h
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ml-serving-model" className="ml-mono-label" style={{ display: 'block', marginBottom: '0.3rem' }}>
            Model size
          </label>
          <select
            id="ml-serving-model"
            className="ml-select"
            value={modelB}
            onChange={(event) => setModelB(Number(event.target.value) as ModelSizeB)}
          >
            {MODEL_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}B params
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="ml-row ml-wrap ml-gap-xs" style={{ marginTop: '0.6rem' }} role="group" aria-label="Precision">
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

      <div style={{ marginTop: '0.65rem' }}>
        <label htmlFor="ml-serving-batch" className="ml-control-head">
          <span>Batch size</span>
          <strong>{batchSize}</strong>
        </label>
        <input
          id="ml-serving-batch"
          type="range"
          min={1}
          max={32}
          step={1}
          value={batchSize}
          onChange={(event) => setBatchSize(Number(event.target.value))}
          className="ml-range"
        />
      </div>
      <div style={{ marginTop: '0.55rem' }}>
        <label htmlFor="ml-serving-cache" className="ml-control-head">
          <span>Prompt / response cache hit</span>
          <strong>{cacheHit}%</strong>
        </label>
        <input
          id="ml-serving-cache"
          type="range"
          min={0}
          max={80}
          step={5}
          value={cacheHit}
          onChange={(event) => setCacheHit(Number(event.target.value))}
          className="ml-range"
        />
      </div>

      {!result.fits ? (
        <div className="ml-feedback is-bad ml-margin-top">
          Out of memory: {result.gpu.name} has {result.gpu.vramGb} GB VRAM but this setup needs
          about {result.vramGb.toFixed(1)} GB including KV cache and overhead. Use INT4/INT8 or a
          larger GPU.
        </div>
      ) : (
        <>
          <div className="ml-metric-grid" style={{ marginTop: '0.7rem' }}>
            <div className="ml-metric">
              <span>p95 latency</span>
              <strong className={result.meetsLatencySlo ? 'ml-ok' : 'ml-warn'}>
                {result.p95LatencyMs} ms
              </strong>
            </div>
            <div className="ml-metric">
              <span>$ / 1M tokens</span>
              <strong className={result.meetsCostSlo ? 'ml-ok' : 'ml-warn'}>
                ${result.costPerMillion.toFixed(2)}
              </strong>
            </div>
            <div className="ml-metric">
              <span>Throughput</span>
              <strong>{result.effectiveTps} tok/s</strong>
            </div>
            <div className="ml-metric">
              <span>VRAM used</span>
              <strong>
                {result.vramGb.toFixed(1)} / {result.gpu.vramGb} GB
              </strong>
            </div>
          </div>
          <div className="ml-row ml-wrap ml-gap-xs" style={{ marginTop: '0.6rem' }}>
            <span className={cn('ml-chip', result.meetsLatencySlo ? 'ml-chip-ok' : 'ml-chip-warn')}>
              latency SLO {LATENCY_SLO_MS} ms
            </span>
            <span className={cn('ml-chip', result.meetsCostSlo ? 'ml-chip-ok' : 'ml-chip-warn')}>
              cost SLO ${COST_SLO_PER_MILLION}/1M
            </span>
          </div>
        </>
      )}
      <p className="ml-feedback ml-margin-top">
        {mode === 'gpu-cost'
          ? 'Cost per million tokens = GPU $/h ÷ effective tokens/s ÷ 3600 × 1e6. Raise utilization with batching and caching, then right-size the GPU to the model.'
          : 'Planning estimate from parameter memory, precision speed, batching gain, and cache offload — validate against real load tests before capacity commitments.'}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* DriftWidget                                                                */
/* -------------------------------------------------------------------------- */

const DRIFT_REF = [3, 8, 15, 21, 19, 14, 9, 6, 3, 2];
const DRIFT_SHIFTED = [1, 2, 4, 8, 14, 20, 22, 26, 21, 17];

export function DriftWidget() {
  const [shift, setShift] = useState(35);

  const { live, psi } = useMemo(() => {
    const s = shift / 100;
    const refSum = DRIFT_REF.reduce((a, b) => a + b, 0);
    const shiftedSum = DRIFT_SHIFTED.reduce((a, b) => a + b, 0);
    const liveRaw = DRIFT_REF.map(
      (ref, index) =>
        (ref / refSum) * (1 - s) + (DRIFT_SHIFTED[index] / shiftedSum) * s,
    );
    const total = liveRaw.reduce((a, b) => a + b, 0);
    const liveNorm = liveRaw.map((value) => value / total);
    const refNorm = DRIFT_REF.map((value) => value / refSum);
    let psiValue = 0;
    for (let i = 0; i < refNorm.length; i += 1) {
      const p = Math.max(1e-4, refNorm[i]);
      const q = Math.max(1e-4, liveNorm[i]);
      psiValue += (q - p) * Math.log(q / p);
    }
    return { live: liveNorm, psi: psiValue };
  }, [shift]);

  const verdict = psi < 0.1 ? 'stable' : psi < 0.25 ? 'investigate' : 'significant shift';

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Feature distribution drift · PSI</span>
        <Activity className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: '4px', height: '92px', alignItems: 'end' }} aria-hidden="true">
        {DRIFT_REF.map((ref, index) => {
          const refNorm = ref / DRIFT_REF.reduce((a, b) => a + b, 0);
          return (
            <div key={index} style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '100%' }}>
              <div style={{ flex: 1, height: `${refNorm * 260}%`, background: 'var(--ml-teal-solid)', borderRadius: '3px 3px 0 0', minHeight: '4px' }} />
              <div style={{ flex: 1, height: `${live[index] * 260}%`, background: 'var(--ml-accent-fill)', borderRadius: '3px 3px 0 0', minHeight: '4px' }} />
            </div>
          );
        })}
      </div>
      <div className="ml-row ml-wrap ml-gap-sm" style={{ marginTop: '0.4rem' }}>
        <span className="ml-mono-label" style={{ color: 'var(--ml-teal-text)' }}>
          ■ reference window
        </span>
        <span className="ml-mono-label" style={{ color: 'var(--ml-accent-text)' }}>
          ■ live window
        </span>
      </div>
      <div style={{ marginTop: '0.65rem' }}>
        <label htmlFor="ml-drift-slider" className="ml-control-head">
          <span>Shift intensity</span>
          <strong>{shift}%</strong>
        </label>
        <input
          id="ml-drift-slider"
          type="range"
          min={0}
          max={100}
          step={5}
          value={shift}
          onChange={(event) => setShift(Number(event.target.value))}
          className="ml-range"
        />
      </div>
      <div className="ml-metric-grid" style={{ marginTop: '0.65rem' }}>
        <div className="ml-metric">
          <span>PSI</span>
          <strong className={verdict === 'stable' ? 'ml-ok' : verdict === 'investigate' ? 'ml-warn' : 'ml-danger'}>
            {psi.toFixed(3)}
          </strong>
        </div>
        <div className="ml-metric">
          <span>Status</span>
          <strong className={verdict === 'stable' ? 'ml-ok' : verdict === 'investigate' ? 'ml-warn' : 'ml-danger'}>
            {verdict}
          </strong>
        </div>
      </div>
      <p className="ml-feedback ml-margin-top">
        {verdict === 'stable'
          ? 'Distribution matches the reference. Keep monitoring score distribution and delayed labels.'
          : verdict === 'investigate'
            ? 'Drift is rising. Check which features moved, whether a known product change explains it, and how predictions and outcomes respond.'
            : 'Significant shift: inspect schema/upstream bugs first, then correlate with delayed labels and business KPIs before retraining.'}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* AbTestWidget                                                               */
/* -------------------------------------------------------------------------- */

function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t *
      Math.exp(-ax * ax);
  return sign * y;
}

function normCdf(x: number): number {
  return 0.5 * (1 + erf(x / Math.SQRT2));
}

export function AbTestWidget() {
  const [baselinePct, setBaselinePct] = useState(12);
  const [liftPp, setLiftPp] = useState(1.5);
  const [nPerArm, setNPerArm] = useState(12000);

  const { p2, z, pValue, requiredN, verdict } = useMemo(() => {
    const p1 = baselinePct / 100;
    const treatment = Math.min(0.95, Math.max(0.001, p1 + liftPp / 100));
    const diff = treatment - p1;
    const se = Math.sqrt(
      (p1 * (1 - p1)) / nPerArm + (treatment * (1 - treatment)) / nPerArm,
    );
    const zScore = se === 0 ? 0 : diff / se;
    const twoSided = 2 * (1 - normCdf(Math.abs(zScore)));
    const needed =
      diff === 0
        ? Number.POSITIVE_INFINITY
        : Math.round(((1.96 + 0.84) ** 2 * (p1 * (1 - p1) + treatment * (1 - treatment))) / (diff * diff));
    const state =
      twoSided < 0.05 && nPerArm >= needed
        ? diff > 0
          ? 'significant lift'
          : 'significant drop'
        : nPerArm < needed
          ? 'underpowered'
          : 'not significant';
    return { p2: treatment, z: zScore, pValue: twoSided, requiredN: needed, verdict: state };
  }, [baselinePct, liftPp, nPerArm]);

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>A/B test power & significance planner</span>
        <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div style={{ marginTop: '0.15rem' }}>
        <label htmlFor="ml-ab-baseline" className="ml-control-head">
          <span>Baseline conversion</span>
          <strong>{baselinePct}%</strong>
        </label>
        <input
          id="ml-ab-baseline"
          type="range"
          min={2}
          max={40}
          step={1}
          value={baselinePct}
          onChange={(event) => setBaselinePct(Number(event.target.value))}
          className="ml-range"
        />
      </div>
      <div style={{ marginTop: '0.5rem' }}>
        <label htmlFor="ml-ab-lift" className="ml-control-head">
          <span>Treatment lift</span>
          <strong>
            {liftPp >= 0 ? '+' : ''}
            {liftPp.toFixed(1)} pp
          </strong>
        </label>
        <input
          id="ml-ab-lift"
          type="range"
          min={-3}
          max={8}
          step={0.5}
          value={liftPp}
          onChange={(event) => setLiftPp(Number(event.target.value))}
          className="ml-range"
        />
      </div>
      <div style={{ marginTop: '0.5rem' }}>
        <label htmlFor="ml-ab-n" className="ml-control-head">
          <span>Users per arm</span>
          <strong>{nPerArm.toLocaleString()}</strong>
        </label>
        <input
          id="ml-ab-n"
          type="range"
          min={1000}
          max={60000}
          step={1000}
          value={nPerArm}
          onChange={(event) => setNPerArm(Number(event.target.value))}
          className="ml-range"
        />
      </div>

      <div className="ml-stack ml-gap-xs" style={{ marginTop: '0.65rem' }}>
        {[
          { label: 'A · baseline', value: baselinePct, color: 'var(--ml-teal-solid)' },
          { label: 'B · treatment', value: p2 * 100, color: 'var(--ml-accent-fill)' },
        ].map((row) => (
          <div key={row.label} style={{ display: 'grid', gridTemplateColumns: '88px 1fr 48px', gap: '0.45rem', alignItems: 'center' }}>
            <span className="ml-mono-label">{row.label}</span>
            <div className="ml-meter" style={{ height: '9px' }} aria-hidden="true">
              <span style={{ width: `${Math.min(100, row.value * 2.5)}%`, background: row.color }} />
            </div>
            <span className="ml-font-mono" style={{ fontSize: '0.68rem', textAlign: 'right' }}>
              {row.value.toFixed(1)}%
            </span>
          </div>
        ))}
      </div>

      <div className="ml-metric-grid" style={{ marginTop: '0.65rem' }}>
        <div className="ml-metric">
          <span>p-value (2-sided)</span>
          <strong className={pValue < 0.05 ? 'ml-ok' : ''}>
            {pValue < 0.001 ? '<0.001' : pValue.toFixed(3)}
          </strong>
        </div>
        <div className="ml-metric">
          <span>Required n / arm</span>
          <strong>{Number.isFinite(requiredN) ? requiredN.toLocaleString() : '∞'}</strong>
        </div>
        <div className="ml-metric">
          <span>z-score</span>
          <strong>{z.toFixed(2)}</strong>
        </div>
        <div className="ml-metric">
          <span>Verdict</span>
          <strong className={verdict === 'significant lift' ? 'ml-ok' : verdict === 'significant drop' || verdict === 'underpowered' ? 'ml-warn' : ''}>
            {verdict}
          </strong>
        </div>
      </div>
      <p className="ml-feedback ml-margin-top">
        {verdict === 'underpowered'
          ? `Too few users: you need about ${Number.isFinite(requiredN) ? requiredN.toLocaleString() : 'more'} per arm at this lift. Do not stop early on a peek — pre-register sample size and guardrails.`
          : verdict === 'significant lift'
            ? 'Statistically significant and adequately powered. Still validate guardrails (latency, complaints, revenue) before full rollout.'
            : verdict === 'significant drop'
              ? 'The treatment is significantly worse — roll back and investigate before spending more traffic.'
              : 'No significant difference at this sample size and lift. Check power and whether the effect is meaningful for the business.'}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SystemDesignWidget                                                         */
/* -------------------------------------------------------------------------- */

const DESIGN_COMPONENTS = [
  { id: 'features', label: 'Feature store / shared transforms', detail: 'Prevents train–serve skew' },
  { id: 'cache', label: 'Prediction / embedding cache', detail: 'Cuts latency and GPU cost' },
  { id: 'fallback', label: 'Rule baseline fallback', detail: 'Keeps serving when ML fails' },
  { id: 'guardrails', label: 'Output & tool guardrails', detail: 'Constrains unsafe actions' },
  { id: 'monitoring', label: 'Canary + drift monitoring', detail: 'Detects decay and enables rollback' },
] as const;

export function SystemDesignWidget() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    features: true,
    cache: false,
    fallback: false,
    guardrails: false,
    monitoring: true,
  });

  const scores = useMemo(() => {
    let reliability = 42;
    let latency = 56;
    let cost = 50;
    let safety = 36;
    if (enabled.features) {
      reliability += 15;
      latency -= 8;
      cost -= 5;
    }
    if (enabled.cache) {
      reliability += 3;
      latency += 18;
      cost += 12;
    }
    if (enabled.fallback) {
      reliability += 20;
      safety += 5;
    }
    if (enabled.guardrails) {
      safety += 26;
      latency -= 6;
      cost -= 4;
    }
    if (enabled.monitoring) {
      reliability += 12;
      safety += 10;
      cost -= 2;
    }
    const clamp = (value: number) => Math.max(8, Math.min(100, Math.round(value)));
    return {
      reliability: clamp(reliability),
      latency: clamp(latency),
      cost: clamp(cost),
      safety: clamp(safety),
    };
  }, [enabled]);

  const missing = DESIGN_COMPONENTS.filter((item) => !enabled[item.id]);
  const average = Math.round((scores.reliability + scores.latency + scores.cost + scores.safety) / 4);

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Production readiness board</span>
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div className="ml-stack ml-gap-xs">
        {DESIGN_COMPONENTS.map((component) => {
          const on = Boolean(enabled[component.id]);
          return (
            <button
              key={component.id}
              type="button"
              className={cn('ml-row ml-between ml-gap-sm ml-card-flat')}
              style={{
                padding: '0.5rem 0.65rem',
                textAlign: 'left',
                cursor: 'pointer',
                borderColor: on ? 'var(--ml-accent-line)' : 'var(--ml-line)',
                background: on ? 'var(--ml-accent-soft)' : 'transparent',
              }}
              aria-pressed={on}
              onClick={() =>
                setEnabled((current) => ({ ...current, [component.id]: !current[component.id] }))
              }
            >
              <span style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ml-ink)' }}>
                  {component.label}
                </strong>
                <span className="ml-body" style={{ fontSize: '0.7rem' }}>
                  {component.detail}
                </span>
              </span>
              <span className={cn('ml-chip', on ? 'ml-chip-ok' : '')}>
                {on ? 'on' : 'off'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="ml-metric-grid" style={{ marginTop: '0.7rem' }}>
        {(
          [
            ['Reliability', scores.reliability],
            ['Latency', scores.latency],
            ['Cost efficiency', scores.cost],
            ['Safety', scores.safety],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="ml-metric">
            <span>{label}</span>
            <strong className={value >= 70 ? 'ml-ok' : value >= 50 ? '' : 'ml-warn'}>
              {value}
            </strong>
            <div className="ml-meter" style={{ marginTop: '0.35rem', height: '5px' }} aria-hidden="true">
              <span style={{ width: `${value}%` }} />
            </div>
          </div>
        ))}
      </div>

      <p className="ml-feedback ml-margin-top">
        {missing.length === 0
          ? 'All core production layers are in place. Next: define SLOs, canary thresholds, and retraining triggers.'
          : `Readiness ${average}/100. Still missing: ${missing.map((item) => item.label).join(', ')}.`}
      </p>
    </div>
  );
}
