'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export type HeapMapChartPoint = {
  op: number;
  externalFrag: number;
  internalWaste: number;
  freeUnits: number;
};

export default function HeapMapChart({ series }: { series: HeapMapChartPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={series} margin={{ top: 5, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
        <XAxis dataKey="op" tick={{ fontSize: 10 }} label={{ value: 'operation', position: 'insideBottomRight', offset: -2, fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} />
        <Tooltip
          formatter={(v: unknown, name: unknown) => [`${String(v)}${name === 'externalFrag' ? '%' : 'u'}`, name === 'externalFrag' ? 'external frag' : 'internal waste']}
          contentStyle={{ fontSize: 11, borderRadius: 8 }}
        />
        <Area type="monotone" dataKey="externalFrag" stroke="#059669" fill="#059669" fillOpacity={0.18} strokeWidth={2} name="externalFrag" />
        <Area type="monotone" dataKey="internalWaste" stroke="#d97706" fill="#d97706" fillOpacity={0.12} strokeWidth={2} name="internalWaste" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
