'use client';

import React, { useMemo, useState } from 'react';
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
import { Lock, Unlock } from 'lucide-react';

const THRESHOLD = 128 * 1024;

function heapLatency(bytes: number): number {
  return 25 + Math.log2(Math.max(1, bytes)) * 6;
}
function mmapLatency(bytes: number): number {
  return 1200 + (bytes / 100000) * 8;
}
function effectiveLatency(bytes: number): number {
  return bytes >= THRESHOLD ? mmapLatency(bytes) : heapLatency(bytes);
}

const CHART_DATA = Array.from({ length: 25 }, (_, i) => {
  const bytes = Math.round(1024 * 2 ** (i / 2)); // 1 KB → 4 MB, half-octave steps
  return {
    bytes,
    label: bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(bytes >= 4 * 1024 * 1024 ? 0 : 1)}M` : `${Math.round(bytes / 1024)}K`,
    heap: Math.round(heapLatency(bytes)),
    mmap: Math.round(mmapLatency(bytes)),
    effective: Math.round(effectiveLatency(bytes)),
  };
});

function formatBytes(b: number): string {
  if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  if (b >= 1024) return `${Math.round(b / 1024)} KB`;
  return `${b} B`;
}

export function ThresholdLab() {
  const [expIdx, setExpIdx] = useState(14);
  const [threads, setThreads] = useState(6);
  const [cores, setCores] = useState(2);
  const sizeBytes = Math.round(1024 * 2 ** (expIdx / 2));
  const isMmap = sizeBytes >= THRESHOLD;
  const latency = Math.round(effectiveLatency(sizeBytes));

  const arenaCap = 8 * cores;
  const threadArenas = Math.max(0, Math.min(threads - 1, arenaCap));
  const overflowThreads = Math.max(0, threads - 1 - arenaCap);

  const arenaBoxes = useMemo(() => {
    const boxes: { name: string; main: boolean; members: number[]; contended: boolean }[] = [];
    const threadIds = Array.from({ length: threads }, (_, i) => i + 1);
    boxes.push({
      name: 'main arena (sbrk)',
      main: true,
      members: [1, ...threadIds.slice(1 + threadArenas)],
      contended: overflowThreads > 0,
    });
    for (let a = 0; a < threadArenas; a += 1) {
      boxes.push({
        name: `arena ${a + 1}`,
        main: false,
        members: [a + 2],
        contended: false,
      });
    }
    return boxes;
  }, [threads, threadArenas, overflowThreads]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border p-4 space-y-4" style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-surface)' }}>
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--mem-muted)' }}>
            Request size
          </span>
          <span className="font-mono text-2xl font-black" style={{ color: 'var(--mem-text)' }}>{formatBytes(sizeBytes)}</span>
          <span
            className={`px-2.5 py-1 rounded-full font-mono text-[11px] font-black ${
              isMmap ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/40' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/40'
            }`}
          >
            {isMmap ? 'mmap path (≥128 KB)' : 'heap bins path'}
          </span>
          <span className="font-mono text-xs ml-auto" style={{ color: 'var(--mem-muted)' }}>
            modelled latency ≈ {latency} ns
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={24}
          value={expIdx}
          onChange={(e) => setExpIdx(Number(e.target.value))}
          className="w-full accent-emerald-600"
          aria-label="Request size"
        />
        <div className="flex justify-between font-mono text-[9px]" style={{ color: 'var(--mem-muted)' }}>
          <span>1 KB</span>
          <span>128 KB threshold</span>
          <span>4 MB</span>
        </div>

        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={CHART_DATA} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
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
              <ReferenceLine x={THRESHOLD} stroke="#e11d48" strokeDasharray="5 4" label={{ value: '128 KB threshold', position: 'insideTopRight', fontSize: 10, fill: '#e11d48' }} />
              <Area type="monotone" dataKey="heap" stroke="#059669" fill="#059669" fillOpacity={0.08} strokeWidth={2} name="heap" />
              <Area type="monotone" dataKey="mmap" stroke="#0284c7" fill="#0284c7" fillOpacity={0.08} strokeWidth={2} name="mmap" />
              <Area type="stepAfter" dataKey="effective" stroke="#111827" strokeWidth={2.5} fillOpacity={0} name="effective" />
              <ReferenceDot x={sizeBytes} y={latency} r={6} fill="#059669" stroke="#fff" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <p className="text-[11px]" style={{ color: 'var(--mem-muted)' }}>
          Model curves (representative, not benchmarks): heap service grows slowly with size; mmap jumps by the
          syscall cost. The adaptive threshold learns from freed mmap sizes — drag back below 128 KB and the
          effective line drops instantly. glibc caps that learning at 32 MB.
        </p>
      </div>

      <div className="rounded-xl border p-4 space-y-3" style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-surface)' }}>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--mem-muted)' }}>
            Threads
            <input
              type="range"
              min={1}
              max={24}
              value={threads}
              onChange={(e) => setThreads(Number(e.target.value))}
              className="w-32 accent-emerald-600"
              aria-label="Thread count"
            />
            <span className="font-mono font-bold" style={{ color: 'var(--mem-text)' }}>{threads}</span>
          </label>
          <label className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--mem-muted)' }}>
            Cores
            <input
              type="range"
              min={1}
              max={16}
              value={cores}
              onChange={(e) => setCores(Number(e.target.value))}
              className="w-28 accent-emerald-600"
              aria-label="Core count"
            />
            <span className="font-mono font-bold" style={{ color: 'var(--mem-text)' }}>{cores}</span>
          </label>
          <span className="font-mono text-[11px] ml-auto" style={{ color: 'var(--mem-muted)' }}>
            arena cap = 8 × cores = {arenaCap}
          </span>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {arenaBoxes.map((box) => (
            <div
              key={box.name}
              className={`rounded-lg border p-3 space-y-2 transition-all ${
                box.contended ? 'border-rose-500 bg-rose-500/5' : ''
              }`}
              style={{
                borderColor: box.contended ? undefined : 'var(--mem-border)',
                backgroundColor: box.contended ? undefined : 'var(--mem-surface-2)',
              }}
            >
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-black uppercase tracking-wider" style={{ color: 'var(--mem-text)' }}>
                {box.contended ? <Lock className="h-3.5 w-3.5 text-rose-500" /> : <Unlock className="h-3.5 w-3.5 text-emerald-500" />}
                {box.name}
                {box.contended && <span className="text-rose-500">· contended</span>}
              </div>
              <div className="flex flex-wrap gap-1">
                {box.members.map((t) => (
                  <span key={t} className="px-1.5 py-0.5 rounded bg-card border border-border font-mono text-[10px] font-bold" style={{ color: 'var(--mem-text)' }}>
                    T{t}
                  </span>
                ))}
                {box.members.length === 0 && <span className="font-mono text-[10px]" style={{ color: 'var(--mem-muted)' }}>idle</span>}
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px]" style={{ color: 'var(--mem-muted)' }}>
          {overflowThreads > 0
            ? `${overflowThreads} thread(s) overflow into the contended main arena — the lock bottleneck arenas exist to remove. Raise cores or the arena cap (M_ARENA_MAX) to spread them out.`
            : 'Every thread has a private arena — allocations take only their own lock. The bill arrives as retained memory per arena (see the arenas lesson).'}
        </p>
      </div>
    </div>
  );
}
