'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import type { AllocatorPathChartDatum } from './AllocatorPathChart';
import { ArrowDown } from 'lucide-react';
import { routeForSize, type AllocPath } from '../../lib/heapSim';

const AllocatorPathChart = dynamic<{ data: AllocatorPathChartDatum[] }>(
  () => import('./AllocatorPathChart'),
  {
    ssr: false,
    loading: () => <div className="h-full w-full" aria-hidden="true" />,
  },
);

const PATHS: { id: AllocPath; label: string; latencyNs: number; blurb: string }[] = [
  { id: 'tcache', label: 'tcache', latencyNs: 17, blurb: 'Per-thread exact-size pop. No lock, no search.' },
  { id: 'fastbin', label: 'fastbin', latencyNs: 28, blurb: 'Exact class list, lock taken, still O(1).' },
  { id: 'smallbins', label: 'smallbins', latencyNs: 45, blurb: 'Exact-class FIFO lists in the general bins.' },
  { id: 'largebins', label: 'largebins', latencyNs: 130, blurb: 'Sorted lists; best-fit traversal and split.' },
  { id: 'top', label: 'top / sbrk', latencyNs: 90, blurb: 'Carve the wilderness — may grow the heap via sbrk.' },
  { id: 'mmap', label: 'mmap', latencyNs: 1500, blurb: 'Syscall-backed private region; munmap on free.' },
];

const SIZE_STEPS = [8, 16, 24, 48, 96, 128, 256, 512, 1024, 2048, 8192, 65536, 131072, 262144, 1048576];

function formatBytes(b: number): string {
  if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(b >= 4 * 1024 * 1024 ? 0 : 1)} MB`;
  if (b >= 1024) return `${Math.round(b / 1024)} KB`;
  return `${b} B`;
}

export function AllocatorPathLab() {
  const [stepIdx, setStepIdx] = useState(5);
  const sizeBytes = SIZE_STEPS[stepIdx];
  const units = Math.max(1, Math.ceil(sizeBytes / 16));
  const activePath = routeForSize(units);

  const chartData = useMemo(
    () =>
      PATHS.map((p) => ({
        name: p.label,
        ns: p.latencyNs,
        active: p.id === activePath,
      })),
    [activePath],
  );

  const activeIndex = PATHS.findIndex((p) => p.id === activePath);

  return (
    <div className="min-w-0 space-y-5">
      <div className="w-full max-w-md min-w-0 space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--mem-muted)' }}>
            Request size
          </span>
          <span className="font-mono text-lg font-black" style={{ color: 'var(--mem-text)' }}>
            {formatBytes(sizeBytes)}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={SIZE_STEPS.length - 1}
          value={stepIdx}
          onChange={(e) => setStepIdx(Number(e.target.value))}
          className="mobile-touch w-full min-w-0 accent-emerald-600"
          aria-label="Request size"
        />
        <div className="flex flex-wrap justify-between gap-x-2 font-mono text-[9px]" style={{ color: 'var(--mem-muted)' }}>
          <span>8 B</span>
          <span>128 KB default mmap threshold</span>
          <span>1 MB</span>
        </div>
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-[300px_1fr]">
        <div className="min-w-0 rounded-xl border p-4 space-y-1.5" style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-surface)' }}>
          <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--mem-muted)' }}>
            Routing ladder (first hit wins)
          </div>
          {PATHS.map((p, i) => {
            const active = p.id === activePath;
            const passed = i < activeIndex;
            return (
              <React.Fragment key={p.id}>
                <div
                  className={`rounded-lg border px-3 py-2 transition-all duration-300 ${
                    active ? 'scale-[1.03] shadow-lg' : passed ? 'opacity-55' : 'opacity-85'
                  }`}
                  style={{
                    borderColor: active ? 'var(--mem-primary)' : 'var(--mem-border)',
                    backgroundColor: active ? 'var(--mem-primary-soft)' : 'var(--mem-surface-2)',
                  }}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-xs font-black" style={{ color: active ? 'var(--mem-primary)' : 'var(--mem-text)' }}>
                      {p.label}
                    </span>
                    <span className="font-mono text-[10px]" style={{ color: 'var(--mem-muted)' }}>~{p.latencyNs} ns</span>
                  </div>
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--mem-muted)' }}>{p.blurb}</p>
                </div>
                {i < PATHS.length - 1 && (
                  <div className="flex justify-center" aria-hidden="true">
                    <ArrowDown className={`h-3.5 w-3.5 ${passed ? 'text-emerald-500' : ''}`} style={{ color: passed ? undefined : 'var(--mem-muted)' }} />
                  </div>
                )}
              </React.Fragment>
            );
          })}
          <p className="text-[11px] pt-1" style={{ color: 'var(--mem-muted)' }}>
            Sim scale: mmap threshold = 32 units (real glibc default 128 KB). Latencies below are representative
            orders of magnitude, not benchmarks.
          </p>
        </div>

        <div className="min-w-0 rounded-xl border p-4" style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-surface)' }}>
          <div className="text-xs font-bold mb-2" style={{ color: 'var(--mem-text)' }}>
            Typical serving latency by path (representative, ns — log feel, linear scale)
          </div>
          <div className="h-64 w-full min-w-0">
            <AllocatorPathChart data={chartData} />
          </div>
          <p className="text-[11px] mt-2" style={{ color: 'var(--mem-muted)' }}>
            The mmap bar is ~50–90× the tcache bar — that cliff is why the adaptive threshold exists:
            repeated large frees teach glibc to serve that size from the heap instead.
          </p>
        </div>
      </div>
    </div>
  );
}
