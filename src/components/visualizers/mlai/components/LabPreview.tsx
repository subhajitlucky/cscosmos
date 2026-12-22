import type { MlaiLabMeta } from '../lib/routes';

const C = {
  bg: '#0c1116',
  grid: 'rgba(241,238,230,0.075)',
  ink: '#f2f0e9',
  muted: '#98a3ad',
  accent: '#ff6a3d',
  accentSoft: 'rgba(255,106,61,0.16)',
  teal: '#5ad8d2',
  tealSoft: 'rgba(90,216,210,0.16)',
  blue: '#86b3ff',
  mono: "'JetBrains Mono', ui-monospace, monospace",
} as const;

function Grid({ step = 40 }: { step?: number }) {
  const cols = Array.from({ length: Math.floor(520 / step) + 1 }, (_, i) => i * step);
  const rows = Array.from({ length: Math.floor(180 / step) + 1 }, (_, i) => i * step);
  return (
    <g stroke={C.grid} strokeWidth="1">
      {cols.map((x) => (
        <line key={`v${x}`} x1={x} y1="0" x2={x} y2="180" />
      ))}
      {rows.map((y) => (
        <line key={`h${y}`} x1="0" y1={y} x2="520" y2={y} />
      ))}
    </g>
  );
}

function TrainingPreview() {
  const points = [
    [70, 48, 0], [98, 60, 0], [128, 40, 0], [152, 66, 0], [86, 82, 0], [118, 86, 0],
    [422, 46, 0], [452, 62, 0], [476, 40, 0], [438, 86, 0], [480, 82, 0],
    [78, 132, 1], [110, 142, 1], [142, 122, 1], [164, 148, 1], [92, 158, 1],
    [410, 134, 1], [442, 146, 1], [474, 124, 1], [452, 160, 1], [396, 154, 1],
  ] as const;
  return (
    <svg viewBox="0 0 520 180" className="ml-preview" aria-hidden="true">
      <rect width="520" height="180" fill={C.bg} />
      <Grid />
      {/* decision surface */}
      <path
        d="M0 0 H170 C160 54 132 92 112 100 C86 110 48 108 0 92 Z"
        fill={C.tealSoft}
      />
      <path d="M350 0 H520 V88 C470 104 424 106 396 96 C374 88 356 52 350 0 Z" fill={C.tealSoft} />
      <path d="M170 0 H350 C356 52 374 88 396 96 C424 106 470 104 520 88 V180 H0 V92 C48 108 86 110 112 100 C132 92 160 54 170 0 Z" fill={C.accentSoft} />
      <path
        d="M0 92 C48 108 86 110 112 100 C132 92 160 54 170 0"
        fill="none"
        stroke={C.teal}
        strokeWidth="1.6"
      />
      <path
        d="M350 0 C356 52 374 88 396 96 C424 106 470 104 520 88"
        fill="none"
        stroke={C.teal}
        strokeWidth="1.6"
      />
      {points.map(([x, y, label], index) => (
        <g key={index}>
          {label === 0 ? (
            <circle cx={x} cy={y} r="4.2" fill={C.teal} stroke={C.bg} strokeWidth="1.5" />
          ) : (
            <rect x={x - 4} y={y - 4} width="8" height="8" fill={C.accent} stroke={C.bg} strokeWidth="1.5" />
          )}
        </g>
      ))}
      <text x="24" y="164" fill={C.muted} fontSize="10" fontFamily={C.mono}>
        2 → 6 → 1 · tanh
      </text>
      <text x="496" y="164" textAnchor="end" fill={C.teal} fontSize="10" fontFamily={C.mono}>
        val acc 94%
      </text>
    </svg>
  );
}

function EvaluationPreview() {
  return (
    <svg viewBox="0 0 520 180" className="ml-preview" aria-hidden="true">
      <rect width="520" height="180" fill={C.bg} />
      <Grid />
      {/* ROC axes */}
      <g transform="translate(36 26)">
        <rect width="142" height="118" fill="rgba(12,17,22,0.65)" stroke="rgba(241,238,230,0.14)" />
        <line x1="0" y1="118" x2="142" y2="0" stroke={C.muted} strokeDasharray="3 4" strokeWidth="1" />
        <path
          d="M0 118 C32 62 58 24 142 0"
          fill="none"
          stroke={C.teal}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="48" cy="51" r="4.4" fill={C.accent} stroke={C.bg} strokeWidth="1.6" />
        <line x1="48" y1="51" x2="48" y2="118" stroke="rgba(255,106,61,0.5)" strokeDasharray="2 3" />
        <text x="70" y="136" fill={C.muted} fontSize="9.5" fontFamily={C.mono}>
          ROC · AUC 0.91
        </text>
      </g>
      {/* PR axes */}
      <g transform="translate(206 26)">
        <rect width="142" height="118" fill="rgba(12,17,22,0.65)" stroke="rgba(241,238,230,0.14)" />
        <path
          d="M0 16 C24 14 46 24 68 42 C94 62 114 88 142 118"
          fill="none"
          stroke={C.accent}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="68" cy="42" r="4.4" fill={C.teal} stroke={C.bg} strokeWidth="1.6" />
        <text x="70" y="136" fill={C.muted} fontSize="9.5" fontFamily={C.mono}>
          PR · threshold 0.46
        </text>
      </g>
      {/* readouts */}
      <g transform="translate(376 34)">
        {[
          ['precision', '0.84', C.teal],
          ['recall', '0.71', C.accent],
          ['F1', '0.77', C.ink],
        ].map(([label, value, color], i) => (
          <g key={label} transform={`translate(0 ${i * 38})`}>
            <text x="0" y="10" fill={C.muted} fontSize="9.5" fontFamily={C.mono}>
              {label}
            </text>
            <text x="0" y="28" fill={color} fontSize="17" fontFamily={C.mono} fontWeight="600">
              {value}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

function RagPreview() {
  const rows = [
    { label: 'Refund & Cancellation Policy', score: 0.93, cite: '[1]', color: C.accent, w: 138 },
    { label: 'Billing & Invoicing', score: 0.74, cite: '[2]', color: C.teal, w: 110 },
    { label: 'Service Level Agreement', score: 0.61, cite: '[3]', color: C.blue, w: 90 },
  ];
  return (
    <svg viewBox="0 0 520 180" className="ml-preview" aria-hidden="true">
      <rect width="520" height="180" fill={C.bg} />
      <Grid />
      <g transform="translate(26 20)">
        <rect width="468" height="32" fill="rgba(241,238,230,0.05)" stroke="rgba(241,238,230,0.16)" />
        <circle cx="16" cy="16" r="4" fill="none" stroke={C.teal} strokeWidth="1.5" />
        <line x1="19" y1="19" x2="23" y2="23" stroke={C.teal} strokeWidth="1.5" />
        <text x="34" y="20" fill={C.ink} fontSize="11" fontFamily={C.mono}>
          refund policy after 30 days?
        </text>
        <text x="454" y="20" textAnchor="end" fill={C.muted} fontSize="10" fontFamily={C.mono}>
          top-k 4
        </text>
      </g>
      {rows.map((row, index) => (
        <g key={row.label} transform={`translate(26 ${70 + index * 32})`}>
          <text x="0" y="18" fill={row.color} fontSize="10" fontFamily={C.mono}>
            {row.cite}
          </text>
          <text x="32" y="18" fill={C.ink} fontSize="10.5" fontFamily={C.mono}>
            {row.label}
          </text>
          <rect x="288" y="8" width="148" height="5" rx="1" fill="rgba(241,238,230,0.1)" />
          <rect x="288" y="8" width={row.w} height="5" rx="1" fill={row.color} />
          <text x="462" y="15" textAnchor="end" fill={C.ink} fontSize="10" fontFamily={C.mono}>
            {row.score.toFixed(2)}
          </text>
        </g>
      ))}
      <text x="26" y="170" fill={C.muted} fontSize="9.5" fontFamily={C.mono}>
        signed-hash TF-IDF · cosine + keyword hybrid · rerank
      </text>
    </svg>
  );
}

function ServingPreview() {
  return (
    <svg viewBox="0 0 520 180" className="ml-preview" aria-hidden="true">
      <rect width="520" height="180" fill={C.bg} />
      <Grid />
      {/* GPU VRAM grid */}
      <g transform="translate(26 24)">
        <text x="0" y="0" fill={C.muted} fontSize="10" fontFamily={C.mono}>
          A10G · 24 GB · INT8
        </text>
        <rect width="196" height="86" fill="rgba(241,238,230,0.04)" stroke="rgba(241,238,230,0.16)" />
        {Array.from({ length: 8 }).map((_, i) => (
          <rect
            key={i}
            x={10 + (i % 4) * 45}
            y={12 + Math.floor(i / 4) * 36}
            width="35"
            height="26"
            fill={i < 6 ? C.accentSoft : 'rgba(241,238,230,0.04)'}
            stroke={i < 6 ? C.accent : 'rgba(241,238,230,0.14)'}
          />
        ))}
        <rect x="0" y="98" width="196" height="5" fill="rgba(241,238,230,0.1)" />
        <rect x="0" y="98" width="148" height="5" fill={C.accent} />
        <text x="0" y="122" fill={C.muted} fontSize="9.5" fontFamily={C.mono}>
          18.2 GB / 24 GB · batch 8 · cache 20%
        </text>
      </g>
      {/* metrics */}
      <g transform="translate(270 34)">
        {[
          ['p95 latency', '412 ms', C.teal],
          ['cost / 1M tok', '$0.84', C.accent],
          ['SLO', 'within budget', C.ink],
        ].map(([label, value, color], i) => (
          <g key={label} transform={`translate(0 ${i * 40})`}>
            <text x="0" y="10" fill={C.muted} fontSize="9.5" fontFamily={C.mono}>
              {label}
            </text>
            <text x="0" y="29" fill={color} fontSize="16" fontFamily={C.mono} fontWeight="600">
              {value}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

export function LabPreview({ id }: { id: MlaiLabMeta['id'] }) {
  if (id === 'training') return <TrainingPreview />;
  if (id === 'evaluation') return <EvaluationPreview />;
  if (id === 'rag') return <RagPreview />;
  return <ServingPreview />;
}
