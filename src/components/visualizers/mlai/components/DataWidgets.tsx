'use client';

import { useMemo, useState } from 'react';
import { Check, CircleAlert, GitCommitHorizontal, Link2, Pin, RotateCcw, Scissors, Target, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* FramingWidget                                                              */
/* -------------------------------------------------------------------------- */

const FRAMING_CASES = [
  {
    id: 'spam',
    name: 'Spam filter',
    decision: 'Block or allow an email in real time',
    primary: 'Recall at ≥ 99% precision',
    guardrail: 'False-positive rate < 0.1%',
    baseline: 'Keyword + blocklist rule',
    note: 'One blocked receipt costs more than ten spam emails. Fix precision first, then maximize recall inside that constraint.',
  },
  {
    id: 'fraud',
    name: 'Fraud alerts',
    decision: 'Send a transaction to the 150/day review queue',
    primary: 'Recall in top-150 daily alerts',
    guardrail: 'Queue precision ≥ 70%',
    baseline: 'Rule score + manual sampling',
    note: 'The review capacity fixes the operating point before modeling starts. Measure how many fraud cases land inside that capacity.',
  },
  {
    id: 'triage',
    name: 'Support routing',
    decision: 'Route each ticket to one of 8 queues',
    primary: 'Macro-F1 across queues',
    guardrail: 'p95 routing latency < 150 ms',
    baseline: 'Current keyword router (0.61 macro-F1)',
    note: 'Every queue matters equally, so macro-F1 prevents the model from ignoring rare queues.',
  },
  {
    id: 'recs',
    name: 'Recommendations',
    decision: 'Rank 20 items on the home feed',
    primary: 'Online session conversion (A/B)',
    guardrail: 'Diversity + complaint rate + p95 latency',
    baseline: 'Popularity ranking',
    note: 'Offline click AUC is only a proxy. The final metric is measured online with guardrails against feedback-loop harm.',
  },
] as const;

export function FramingWidget() {
  const [active, setActive] = useState<(typeof FRAMING_CASES)[number]['id']>('fraud');
  const framing = FRAMING_CASES.find((item) => item.id === active) ?? FRAMING_CASES[0];

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Problem frame builder</span>
        <Target className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div className="ml-tab-row" role="group" aria-label="Example ML product">
        {FRAMING_CASES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={cn('ml-tab', active === item.id && 'is-active')}
            aria-pressed={active === item.id}
            onClick={() => setActive(item.id)}
          >
            {item.name}
          </button>
        ))}
      </div>
      <dl className="ml-stack ml-gap-sm" style={{ marginTop: '0.85rem' }}>
        {[
          ['Decision', framing.decision],
          ['Primary metric', framing.primary],
          ['Guardrail', framing.guardrail],
          ['Baseline', framing.baseline],
        ].map(([label, value]) => (
          <div
            key={label}
            style={{
              display: 'grid',
              gridTemplateColumns: '88px minmax(0, 1fr)',
              gap: '0.65rem',
              alignItems: 'start',
              paddingBottom: '0.55rem',
              borderBottom: '1px solid var(--ml-line)',
            }}
          >
            <dt className="ml-mono-label" style={{ paddingTop: '2px' }}>
              {label}
            </dt>
            <dd style={{ margin: 0, fontSize: '0.8rem', fontWeight: 600 }}>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="ml-body" style={{ marginTop: '0.75rem', fontSize: '0.78rem' }}>
        {framing.note}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SplitsWidget (leakage mode + label noise mode)                             */
/* -------------------------------------------------------------------------- */

export function SplitsWidget() {
  const [strategy, setStrategy] = useState<'random' | 'time'>('random');
  const [cleanFeature, setCleanFeature] = useState(false);

  const offlineAuc =
    strategy === 'random' ? (cleanFeature ? 0.84 : 0.97) : cleanFeature ? 0.81 : 0.86;
  const prodAuc =
    strategy === 'random' ? (cleanFeature ? 0.8 : 0.66) : cleanFeature ? 0.79 : 0.71;
  const gap = offlineAuc - prodAuc;

  const cells = Array.from({ length: 18 }, (_, index) => {
    if (strategy === 'time') {
      if (index < 11) return 'train';
      if (index < 14) return 'val';
      return 'test';
    }
    const seed = (index * 7 + 3) % 11;
    if (seed < 7) return 'train';
    if (seed < 9) return 'val';
    return 'test';
  });

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Leakage simulator</span>
        <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div className="ml-row ml-wrap ml-gap-xs">
        <button
          type="button"
          className={cn('ml-tab', strategy === 'random' && 'is-active')}
          aria-pressed={strategy === 'random'}
          onClick={() => setStrategy('random')}
        >
          Random split
        </button>
        <button
          type="button"
          className={cn('ml-tab', strategy === 'time' && 'is-active')}
          aria-pressed={strategy === 'time'}
          onClick={() => setStrategy('time')}
        >
          Time-ordered split
        </button>
        <button
          type="button"
          className={cn('ml-switch', cleanFeature && 'is-on')}
          aria-pressed={cleanFeature}
          onClick={() => setCleanFeature((value) => !value)}
        >
          {cleanFeature ? 'Post-outcome feature removed' : 'Post-outcome feature included'}
        </button>
      </div>

      <div className="ml-row ml-gap-xs" style={{ marginTop: '0.8rem' }} aria-hidden="true">
        {cells.map((kind, index) => (
          <span
            key={index}
            style={{
              flex: 1,
              height: '26px',
              borderRadius: '4px',
              background:
                kind === 'train'
                  ? 'var(--ml-accent-soft)'
                  : kind === 'val'
                    ? 'var(--ml-teal-soft)'
                    : 'var(--ml-violet-soft)',
              border: `1px solid ${kind === 'train' ? 'var(--ml-accent-line)' : kind === 'val' ? 'var(--ml-teal-line)' : 'var(--ml-violet-line)'}`,
            }}
          />
        ))}
      </div>
      <div className="ml-row ml-wrap ml-gap-sm" style={{ marginTop: '0.45rem' }}>
        <span className="ml-mono-label">■ Train</span>
        <span className="ml-mono-label" style={{ color: 'var(--ml-teal-text)' }}>
          ■ Validation
        </span>
        <span className="ml-mono-label" style={{ color: 'var(--ml-violet-text)' }}>
          ■ Test
        </span>
      </div>

      <div className="ml-metric-grid" style={{ marginTop: '0.8rem' }}>
        <div className="ml-metric">
          <span>Offline AUC</span>
          <strong>{offlineAuc.toFixed(2)}</strong>
        </div>
        <div className="ml-metric">
          <span>Production AUC</span>
          <strong className={gap > 0.08 ? 'ml-warn' : 'ml-ok'}>
            {prodAuc.toFixed(2)}
          </strong>
        </div>
      </div>

      <p
        className={cn(
          'ml-feedback',
          gap > 0.08 ? 'is-bad' : 'is-ok',
          'ml-margin-top',
        )}
        style={{ marginTop: '0.75rem' }}
        aria-live="polite"
      >
        {!cleanFeature && strategy === 'random'
          ? 'Leak! The post-outcome feature and random split let the model see the future. Offline 0.97 collapses to 0.66 live.'
          : !cleanFeature && strategy === 'time'
            ? 'Better split, but the leaky feature still carries the outcome. Remove it before trusting the score.'
            : strategy === 'random'
              ? 'Clean features help, but random rows still share future structure. Prefer a time split for temporal data.'
              : 'Time-ordered split with point-in-time features: offline and production estimates line up.'}
      </p>
    </div>
  );
}

export function NoiseWidget() {
  const [noisePct, setNoisePct] = useState(12);
  const noise = noisePct / 100;
  const ceiling = Math.max(0, 1 - noise);
  const examples = Array.from({ length: 12 }, (_, index) => {
    const flipped = ((index + 1) * 37) % 100 < noisePct;
    return { id: index, flipped };
  });

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Label noise ceiling</span>
        <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <label htmlFor="ml-noise-slider" className="ml-control-head">
        <span>Mislabeled rows</span>
        <strong>{noisePct}%</strong>
      </label>
      <input
        id="ml-noise-slider"
        type="range"
        min={0}
        max={35}
        step={1}
        value={noisePct}
        onChange={(event) => setNoisePct(Number(event.target.value))}
        className="ml-range"
      />

      <div className="ml-metric-grid" style={{ marginTop: '0.8rem' }}>
        <div className="ml-metric">
          <span>Bayes ceiling</span>
          <strong>{(ceiling * 100).toFixed(0)}%</strong>
        </div>
        <div className="ml-metric">
          <span>Test set reliability</span>
          <strong className={noisePct > 15 ? 'ml-warn' : 'ml-ok'}>
            {noisePct > 20 ? 'Fragile' : noisePct > 10 ? 'Noisy' : 'Trustworthy'}
          </strong>
        </div>
      </div>

      <div className="ml-row ml-wrap ml-gap-xs" style={{ marginTop: '0.75rem' }} aria-hidden="true">
        {examples.map((example) => (
          <span
            key={example.id}
            className={cn('ml-chip', example.flipped ? 'ml-chip-danger' : 'ml-chip-ok')}
          >
            {example.flipped ? '✕ mislabeled' : '✓ clean'}
          </span>
        ))}
      </div>

      <p className="ml-feedback ml-margin-top" style={{ marginTop: '0.75rem' }}>
        With {noisePct}% wrong labels, even a perfect model tops out near{' '}
        {(ceiling * 100).toFixed(0)}% on this data. Clean the validation gold set first;
        then use label smoothing or loss reweighting for noisy training rows.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* EmbeddingWidget                                                            */
/* -------------------------------------------------------------------------- */

const EMBED_ITEMS = [
  { id: 'espresso', label: 'Espresso machine', x: 66, y: 58, family: 'product' },
  { id: 'latte', label: 'Latte art guide', x: 92, y: 74, family: 'product' },
  { id: 'grinder', label: 'Burr grinder', x: 58, y: 92, family: 'product' },
  { id: 'gpu', label: 'GPU pricing', x: 246, y: 62, family: 'infra' },
  { id: 'vllm', label: 'vLLM serving guide', x: 268, y: 88, family: 'infra' },
  { id: 'batching', label: 'Dynamic batching', x: 228, y: 98, family: 'infra' },
  { id: 'refund', label: 'Refund policy', x: 254, y: 176, family: 'policy' },
  { id: 'sla', label: 'SLA credits', x: 280, y: 192, family: 'policy' },
  { id: 'backup', label: 'Backup retention', x: 226, y: 198, family: 'policy' },
] as const;

const FAMILY_COLOR: Record<string, string> = {
  product: '#ff6a3d',
  infra: '#5ad8d2',
  policy: '#86b3ff',
};

export function EmbeddingWidget() {
  const [selected, setSelected] = useState<string>('gpu');
  const query = EMBED_ITEMS.find((item) => item.id === selected) ?? EMBED_ITEMS[0];

  const neighbors = useMemo(() => {
    return EMBED_ITEMS.filter((item) => item.id !== query.id)
      .map((item) => {
        const distance = Math.hypot(item.x - query.x, item.y - query.y);
        return { ...item, distance, similarity: Math.max(0.02, 1 - distance / 300) };
      })
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 3);
  }, [query]);

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Vector neighborhood explorer</span>
        <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div className="ml-row ml-wrap ml-gap-xs">
        {EMBED_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={cn('ml-tab', selected === item.id && 'is-active')}
            aria-pressed={selected === item.id}
            onClick={() => setSelected(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <svg
        viewBox="0 0 340 230"
        className="ml-plot"
        style={{ marginTop: '0.75rem' }}
        aria-hidden="true"
      >
        <rect x="0" y="0" width="340" height="230" fill="transparent" />
        {[0, 1, 2, 3, 4].map((row) => (
          <line
            key={`row-${row}`}
            x1="0"
            y1={row * 52 + 18}
            x2="340"
            y2={row * 52 + 18}
            stroke="var(--ml-line)"
          />
        ))}
        {[0, 1, 2, 3, 4, 5].map((col) => (
          <line
            key={`col-${col}`}
            x1={col * 68}
            y1="0"
            x2={col * 68}
            y2="230"
            stroke="var(--ml-line)"
          />
        ))}
        {neighbors.map((neighbor) => (
          <line
            key={neighbor.id}
            x1={query.x}
            y1={query.y}
            x2={neighbor.x}
            y2={neighbor.y}
            stroke="#ff6a3d"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.8"
          />
        ))}
        {EMBED_ITEMS.map((item) => {
          const isQuery = item.id === query.id;
          return (
            <g key={item.id}>
              <circle
                cx={item.x}
                cy={item.y}
                r={isQuery ? 7 : 5}
                fill={FAMILY_COLOR[item.family]}
                stroke={isQuery ? '#f2f0e8' : '#0c1116'}
                strokeWidth={isQuery ? 2 : 1.2}
              />
              <text
                x={item.x + 9}
                y={item.y + 3}
                fontSize="8"
                fill={isQuery ? '#f2f0e8' : '#92a0aa'}
                fontFamily="monospace"
              >
                {item.id}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="ml-stack ml-gap-xs" style={{ marginTop: '0.65rem' }}>
        <div className="ml-mono-label">Nearest neighbors of “{query.label}”</div>
        {neighbors.map((neighbor) => (
          <div key={neighbor.id} className="ml-row ml-between ml-gap-sm">
            <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>{neighbor.label}</span>
            <div className="ml-row ml-gap-xs">
              <span className="ml-mono-label">sim {neighbor.similarity.toFixed(2)}</span>
              <span
                className="ml-meter"
                style={{ width: '74px' }}
                aria-hidden="true"
              >
                <span
                  style={{
                    width: `${Math.round(neighbor.similarity * 100)}%`,
                    background: FAMILY_COLOR[neighbor.family],
                  }}
                />
              </span>
            </div>
          </div>
        ))}
      </div>
      <p className="ml-body" style={{ marginTop: '0.6rem', fontSize: '0.76rem' }}>
        Embeddings place similar entities close together so nearest-neighbor search and
        downstream models share one geometry.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ReproWidget (data versioning & experiment tracking)                        */
/* -------------------------------------------------------------------------- */

const REPRO_FIELDS = [
  { id: 'data', label: 'Dataset snapshot', detail: 'sha256: 9f2c… · events_2026_10' },
  { id: 'code', label: 'Code commit', detail: 'git: a1b2c3d' },
  { id: 'seed', label: 'Random seed', detail: 'seed = 42' },
  { id: 'env', label: 'Environment lock', detail: 'torch 2.5 · cuda 12.4' },
] as const;

export function ReproWidget({ mode = 'version' }: { mode?: 'version' | 'tracking' }) {
  const [pinned, setPinned] = useState<Record<string, boolean>>({
    data: true,
    code: true,
    seed: true,
    env: true,
  });
  const [changed, setChanged] = useState<Record<string, boolean>>({
    data: false,
    code: false,
    seed: false,
    hyperparams: false,
  });

  if (mode === 'tracking') {
    const fairData = !changed.data && !changed.seed;
    return (
      <div className="ml-widget-frame">
        <div className="ml-widget-title">
          <span>Are run A and run B comparable?</span>
          <GitCommitHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
        </div>
        <div className="ml-grid-2 ml-gap-sm">
          <div className="ml-metric">
            <span>Run A · val AUC</span>
            <strong>0.842</strong>
          </div>
          <div className="ml-metric">
            <span>Run B · val AUC</span>
            <strong>0.868</strong>
          </div>
        </div>
        <div className="ml-mono-label" style={{ marginTop: '0.75rem' }}>
          What changed in Run B?
        </div>
        <div className="ml-row ml-wrap ml-gap-xs" style={{ marginTop: '0.4rem' }}>
          {[
            ['data', 'Dataset / split'],
            ['code', 'Code'],
            ['seed', 'Seed'],
            ['hyperparams', 'Hyperparameters'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={cn('ml-switch', changed[id] && 'is-on')}
              aria-pressed={changed[id]}
              onClick={() =>
                setChanged((current) => ({ ...current, [id]: !current[id] }))
              }
            >
              {changed[id] ? 'Changed: ' : 'Same: '}
              {label}
            </button>
          ))}
        </div>
        <p
          className={cn('ml-feedback ml-margin-top', fairData ? 'is-ok' : 'is-bad')}
          style={{ marginTop: '0.75rem' }}
          aria-live="polite"
        >
          {fairData
            ? 'Fair comparison: data and seed are identical. Code or hyperparameter changes explain the delta, so the comparison is trustworthy.'
            : 'Not attributable: if the dataset or seed changed, the +0.026 delta may be noise or data shift, not your model change. Pin data, split, and seeds before comparing.'}
        </p>
      </div>
    );
  }

  const pinnedCount = REPRO_FIELDS.filter((field) => pinned[field.id]).length;
  const pct = Math.round((pinnedCount / REPRO_FIELDS.length) * 100);
  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Reproducibility contract</span>
        <Pin className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div className="ml-stack ml-gap-xs">
        {REPRO_FIELDS.map((field) => {
          const on = Boolean(pinned[field.id]);
          return (
            <button
              key={field.id}
              type="button"
              className={cn(
                'ml-row ml-between ml-gap-sm',
                'ml-card-flat',
              )}
              style={{
                padding: '0.55rem 0.7rem',
                borderColor: on ? 'var(--ml-ok-line)' : 'var(--ml-warn-line)',
                background: on ? 'var(--ml-ok-soft)' : 'var(--ml-warn-soft)',
                cursor: 'pointer',
              }}
              aria-pressed={on}
              onClick={() =>
                setPinned((current) => ({ ...current, [field.id]: !current[field.id] }))
              }
            >
              <span className="ml-row ml-gap-sm" style={{ minWidth: 0 }}>
                {on ? (
                  <Check className="h-4 w-4 ml-ok" aria-hidden="true" />
                ) : (
                  <TriangleAlert className="h-4 w-4 ml-warn" aria-hidden="true" />
                )}
                <span className="ml-stack" style={{ textAlign: 'left', minWidth: 0 }}>
                  <strong style={{ fontSize: '0.78rem' }}>{field.label}</strong>
                  <span className="ml-mono-label" style={{ letterSpacing: '0.02em', textTransform: 'none' }}>
                    {field.detail}
                  </span>
                </span>
              </span>
              <span className="ml-chip">{on ? 'pinned' : 'floating'}</span>
            </button>
          );
        })}
      </div>
      <div className="ml-row ml-between" style={{ marginTop: '0.75rem' }}>
        <span className="ml-mono-label">Reproducibility</span>
        <strong className="ml-font-mono" style={{ fontSize: '0.9rem' }}>
          {pct}%
        </strong>
      </div>
      <div className="ml-meter" style={{ marginTop: '0.35rem' }} aria-hidden="true">
        <span
          style={{
            width: `${pct}%`,
            background: pct === 100 ? 'var(--ml-ok)' : 'var(--ml-warn)',
          }}
        />
      </div>
      <p className="ml-feedback ml-margin-top" style={{ marginTop: '0.75rem' }}>
        {pct === 100
          ? 'Every ingredient is pinned. Someone else can regenerate this run and audit the result.'
          : 'Unpinned ingredients drift silently. A "reproducible" result is only as strong as its weakest floating field.'}
      </p>
      <button
        type="button"
        className="ml-btn ml-btn-sm ml-btn-outline"
        style={{ marginTop: '0.6rem' }}
        onClick={() =>
          setPinned({ data: true, code: true, seed: true, env: true })
        }
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Pin all
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ImbalanceWidget                                                            */
/* -------------------------------------------------------------------------- */

export function ImbalanceWidget() {
  const [prevalencePct, setPrevalencePct] = useState(1);
  const [strategy, setStrategy] = useState<'majority' | 'threshold' | 'weights'>('majority');
  const p = prevalencePct / 100;

  const metrics = useMemo(() => {
    if (strategy === 'majority') {
      return { label: 'Predict majority only', precision: 0, recall: 0, accuracy: 1 - p, alerts: 0 };
    }
    const recall = strategy === 'threshold' ? 0.86 : 0.82;
    const fpr = strategy === 'threshold' ? 0.05 : 0.02;
    const precision = (p * recall) / (p * recall + (1 - p) * fpr);
    const accuracy = p * recall + (1 - p) * (1 - fpr);
    const alerts = p * recall + (1 - p) * fpr;
    return { label: strategy === 'threshold' ? 'Move threshold' : 'Class weights', precision, recall, accuracy, alerts };
  }, [p, strategy]);

  return (
    <div className="ml-widget-frame">
      <div className="ml-widget-title">
        <span>Accuracy paradox lab</span>
        <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <label htmlFor="ml-prevalence-slider" className="ml-control-head">
        <span>Positive prevalence</span>
        <strong>{prevalencePct}%</strong>
      </label>
      <input
        id="ml-prevalence-slider"
        type="range"
        min={0.5}
        max={40}
        step={0.5}
        value={prevalencePct}
        onChange={(event) => setPrevalencePct(Number(event.target.value))}
        className="ml-range"
      />
      <div className="ml-tab-row" style={{ marginTop: '0.75rem' }} role="group" aria-label="Imbalance strategy">
        {(
          [
            ['majority', 'Majority baseline'],
            ['threshold', 'Move threshold'],
            ['weights', 'Class weights'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={cn('ml-tab', strategy === id && 'is-active')}
            aria-pressed={strategy === id}
            onClick={() => setStrategy(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="ml-metric-grid" style={{ marginTop: '0.75rem' }}>
        <div className="ml-metric">
          <span>Accuracy</span>
          <strong>{(metrics.accuracy * 100).toFixed(1)}%</strong>
        </div>
        <div className="ml-metric">
          <span>Precision</span>
          <strong>{(metrics.precision * 100).toFixed(1)}%</strong>
        </div>
        <div className="ml-metric">
          <span>Recall</span>
          <strong>{(metrics.recall * 100).toFixed(0)}%</strong>
        </div>
        <div className="ml-metric">
          <span>Alert rate</span>
          <strong>{(metrics.alerts * 100).toFixed(1)}%</strong>
        </div>
      </div>
      <p className="ml-feedback ml-margin-top" style={{ marginTop: '0.75rem' }}>
        {strategy === 'majority'
          ? `At ${prevalencePct}% positives, predicting "negative" every time already scores ${((1 - p) * 100).toFixed(1)}% accuracy while catching zero positives.`
          : strategy === 'threshold'
            ? `Threshold tuning catches ${(metrics.recall * 100).toFixed(0)}% of positives with ${(metrics.precision * 100).toFixed(1)}% precision — judge it on PR metrics, not accuracy.`
            : 'Class weighting teaches the model rare patterns while keeping the natural validation distribution; recalibrate probabilities before cost math.'}
      </p>
    </div>
  );
}
