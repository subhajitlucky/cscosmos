'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export type AllocatorPathChartDatum = {
  name: string;
  ns: number;
  active: boolean;
};

export default function AllocatorPathChart({ data }: { data: AllocatorPathChartDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 5, right: 12, bottom: 0, left: -8 }}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} />
        <Tooltip
          formatter={(v: unknown) => [`~${String(v)} ns`, 'typical latency']}
          contentStyle={{ fontSize: 11, borderRadius: 8 }}
        />
        <Bar dataKey="ns" radius={[6, 6, 0, 0]}>
          {data.map((d) => (
            <Cell
              key={d.name}
              fill={d.active ? '#059669' : '#94a3b8'}
              fillOpacity={d.active ? 1 : 0.45}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
