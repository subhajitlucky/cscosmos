'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export type ThresholdChartPoint = {
  bytes: number;
  label: string;
  heap: number;
  mmap: number;
  effective: number;
};

export type ThresholdChartProps = {
  data: ThresholdChartPoint[];
  threshold: number;
  sizeBytes: number;
  latency: number;
};

function formatBytes(b: number): string {
  if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  if (b >= 1024) return `${Math.round(b / 1024)} KB`;
  return `${b} B`;
}

export default function ThresholdChart({ data, threshold, sizeBytes, latency }: ThresholdChartProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
        <XAxis
          dataKey="bytes"
          type="number"
          scale="log"
          domain={[1024, 4194304]}
          tickFormatter={(v: number) => formatBytes(v)}
          tick={{ fontSize: 10 }}
        />
        <YAxis tick={{ fontSize: 10 }} unit=" ns" width={52} />
        <Tooltip
          formatter={(v: unknown, name: unknown) => [`~${String(v)} ns`, name === 'heap' ? 'heap bins (model)' : name === 'mmap' ? 'mmap (model)' : 'effective (routed)']}
          labelFormatter={(_, payload) => {
            const p = (payload ?? [])[0]?.payload as { bytes?: number } | undefined;
            return p?.bytes ? formatBytes(p.bytes) : '';
          }}
          contentStyle={{ fontSize: 11, borderRadius: 8 }}
        />
        <ReferenceLine x={threshold} stroke="#e11d48" strokeDasharray="5 4" label={{ value: '128 KB threshold', position: 'insideTopRight', fontSize: 10, fill: '#e11d48' }} />
        <Area type="monotone" dataKey="heap" stroke="#059669" fill="#059669" fillOpacity={0.08} strokeWidth={2} name="heap" />
        <Area type="monotone" dataKey="mmap" stroke="#0284c7" fill="#0284c7" fillOpacity={0.08} strokeWidth={2} name="mmap" />
        <Area type="stepAfter" dataKey="effective" stroke="#111827" strokeWidth={2.5} fillOpacity={0} name="effective" />
        <ReferenceDot x={sizeBytes} y={latency} r={6} fill="#059669" stroke="#fff" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
