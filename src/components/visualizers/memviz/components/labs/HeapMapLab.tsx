'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { HeapSim, type HeapSnapshot } from '../../lib/heapSim';

interface Op {
  kind: 'alloc' | 'free';
  label: string;
  units?: number;
  caption: string;
}

const SCENARIO: Op[] = [
  { kind: 'alloc', label: 'A', units: 6, caption: 'First allocation carves from the top chunk (wilderness).' },
  { kind: 'alloc', label: 'B', units: 4, caption: 'B landsbeside A — the heap is a simple frontier.' },
  { kind: 'alloc', label: 'C', units: 10, caption: 'C (10u) exceeds the tcache/fastbin class range — general path.' },
  { kind: 'free', label: 'B', caption: 'Freeing 4u B: small enough for tcache — it stays put, unmerged, labelled.' },
  { kind: 'alloc', label: 'E', units: 4, caption: 'malloc(4u) hits tcache exactly — the express drawer pays off.' },
  { kind: 'alloc', label: 'F', units: 20, caption: 'F is large: split from the top chunk, remainder stays top.' },
  { kind: 'free', label: 'C', caption: 'Freeing C (10u): coalesces with nothing — neighbours A and E are live. It becomes a smallbin hole.' },
  { kind: 'free', label: 'A', caption: 'Freeing A (6u): straight into tcache — now TWO tcache blocks fence the heap.' },
  { kind: 'alloc', label: 'G', units: 30, caption: 'G needs 30u: no hole fits (largest free is the top remainder) — carve top again.' },
  { kind: 'free', label: 'E', caption: 'Freeing E (4u) back to tcache. Watch external fragmentation: free space exists, but in shards.' },
  { kind: 'alloc', label: 'H', units: 40, caption: 'Huge request ≥ mmap threshold in sim scale → dedicated mmap region, heap untouched.' },
];

function replay(ops: Op[], upto: number): { snap: HeapSnapshot; log: string[] } {
  const sim = new HeapSim();
  for (let i = 0; i < upto; i += 1) {
    const op = ops[i];
    if (op.kind === 'alloc') sim.alloc(op.units ?? 1, op.label);
    else sim.freeByLabel(op.label);
  }
  return { snap: sim.snapshot(), log: [...sim.log] };
}

const BIN_COLORS: Record<string, string> = {
  tcache: '#0ea5e9',
  fastbin: '#22c55e',
  smallbin: '#a855f7',
  largebins: '#ec4899',
  top: '#f59e0b',
};

export function HeapMapLab() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const series = useMemo(() => {
    return SCENARIO.map((_, i) => {
      const { snap } = replay(SCENARIO, i + 1);
      return {
        op: i + 1,
        externalFrag: Math.round(snap.metrics.externalFrag * 100),
        internalWaste: snap.metrics.internalWasteUnits,
        freeUnits: snap.metrics.freeUnits,
      };
    });
  }, []);

  const { snap, log } = useMemo(() => replay(SCENARIO, step), [step]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStep((s) => {
        if (s >= SCENARIO.length) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 1300);
    return () => clearInterval(id);
  }, [playing]);

  const currentOp = step > 0 ? SCENARIO[step - 1] : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setStep(0);
          }}
          className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          aria-label="Reset scenario"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          type="button"
          disabled={step <= 0}
          onClick={() => {
            setPlaying(false);
            setStep((s) => Math.max(0, s - 1));
          }}
          className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
          aria-label="Previous operation"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <input
          type="range"
          min={0}
          max={SCENARIO.length}
          value={step}
          onChange={(e) => {
            setPlaying(false);
            setStep(Number(e.target.value));
          }}
          className="flex-1 max-w-xs accent-emerald-600"
          aria-label="Scenario step"
        />
        <button
          type="button"
          disabled={step >= SCENARIO.length}
          onClick={() => {
            setPlaying(false);
            setStep((s) => Math.min(SCENARIO.length, s + 1));
          }}
          className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
          aria-label="Next operation"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            if (step >= SCENARIO.length) setStep(0);
            setPlaying((p) => !p);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {playing ? 'Pause' : step >= SCENARIO.length ? 'Replay' : 'Play'}
        </button>
        <span className="font-mono text-xs ml-auto" style={{ color: 'var(--mem-muted)' }}>
          op {step}/{SCENARIO.length}
        </span>
      </div>

      {currentOp && (
        <div className="font-mono text-xs rounded-lg border px-3 py-2" style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-surface-2)', color: 'var(--mem-text)' }}>
          {currentOp.kind === 'alloc' ? `malloc(${currentOp.label}, ${currentOp.units}u)` : `free(${currentOp.label})`}
          <span className="block mt-1 text-[11px]" style={{ color: 'var(--mem-muted)' }}>{currentOp.caption}</span>
        </div>
      )}

      <div className="rounded-xl border p-4 space-y-3" style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-surface)' }}>
        <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--mem-muted)' }}>
          Main heap — 64 units (1 unit = 16 B, toy scale)
        </div>
        <div className="flex w-full gap-0.5" role="img" aria-label="Heap block layout">
          {snap.blocks.map((b, i) => {
            const isTop = !b.free && false;
            void isTop;
            return (
              <div
                key={`${b.start}-${i}`}
                className="flex flex-col items-center justify-center rounded-md border font-mono transition-all duration-500 overflow-hidden"
                style={{
                  flexGrow: b.size,
                  flexBasis: 0,
                  minHeight: 54,
                  borderColor: b.free ? (BIN_COLORS[b.bin ?? ''] ?? 'var(--mem-border)') : 'var(--mem-primary)',
                  backgroundColor: b.free
                    ? `${BIN_COLORS[b.bin ?? ''] ?? '#94a3b8'}22`
                    : 'var(--mem-primary-soft)',
                  color: 'var(--mem-text)',
                }}
                title={`${b.id ?? 'free'} · ${b.size}u · bin=${b.bin ?? '—'}`}
              >
                <span className="text-[10px] font-black truncate max-w-full px-0.5">{b.id ?? 'free'}</span>
                <span className="text-[9px]" style={{ color: 'var(--mem-muted)' }}>{b.size}u</span>
                <span className="text-[8px] font-bold uppercase" style={{ color: b.free ? (BIN_COLORS[b.bin ?? ''] ?? 'var(--mem-muted)') : 'var(--mem-primary)' }}>
                  {b.free ? b.bin ?? '' : ''}
                </span>
              </div>
            );
          })}
        </div>
        {snap.mmapRegions.length > 0 && (
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--mem-muted)' }}>mmap regions:</span>
            {snap.mmapRegions.map((r, i) => (
              <span key={i} className="px-2 py-1 rounded-md border border-sky-500/50 bg-sky-500/10 font-mono text-[10px] font-bold text-sky-600 dark:text-sky-300">
                {r.label} · {r.size}u
              </span>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2 font-mono text-[11px]">
          <span className="px-2 py-1 rounded-full border" style={{ borderColor: 'var(--mem-border)', color: 'var(--mem-muted)' }}>
            used {snap.metrics.usedUnits}u · free {snap.metrics.freeUnits}u
          </span>
          <span className="px-2 py-1 rounded-full border" style={{ borderColor: 'var(--mem-border)', color: 'var(--mem-muted)' }}>
            largest free {snap.metrics.largestFree}u
          </span>
          <span
            className={`px-2 py-1 rounded-full border font-bold ${snap.metrics.externalFrag > 0.4 ? 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400' : ''}`}
            style={snap.metrics.externalFrag > 0.4 ? undefined : { borderColor: 'var(--mem-border)', color: 'var(--mem-muted)' }}
          >
            external frag {Math.round(snap.metrics.externalFrag * 100)}%
          </span>
          <span className="px-2 py-1 rounded-full border" style={{ borderColor: 'var(--mem-border)', color: 'var(--mem-muted)' }}>
            internal waste {snap.metrics.internalWasteUnits}u
          </span>
          <span className="px-2 py-1 rounded-full border" style={{ borderColor: 'var(--mem-border)', color: 'var(--mem-muted)' }}>
            tcache {JSON.stringify(snap.tcacheCounts)}
          </span>
        </div>
      </div>

      <div className="rounded-xl border p-4" style={{ borderColor: 'var(--mem-border)', backgroundColor: 'var(--mem-surface)' }}>
        <div className="text-xs font-bold mb-2" style={{ color: 'var(--mem-text)' }}>
          Fragmentation over operations
        </div>
        <div className="h-44">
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
        </div>
        <p className="text-[11px] mt-2" style={{ color: 'var(--mem-muted)' }}>
          External fragmentation climbs as freed holes scatter — free memory exists, but usable runs shrink. Step back to op 7–8 to watch it spike.
        </p>
        {log.length > 0 && (
          <p className="font-mono text-[10px] mt-2 truncate" style={{ color: 'var(--mem-muted)' }} title={log[log.length - 1]}>
            last: {log[log.length - 1]}
          </p>
        )}
      </div>
    </div>
  );
}
