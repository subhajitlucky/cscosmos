'use client';

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { CACHE_TRACES, amat, simulateCache } from '../../lib/cache';

export function CacheLab() {
  const [traceId, setTraceId] = useState<string>('loop');
  const [numSets, setNumSets] = useState(16);
  const [ways, setWays] = useState(1);
  const [blockSize, setBlockSize] = useState(16);
  const [stepIdx, setStepIdx] = useState(-1);

  const trace = CACHE_TRACES.find((t) => t.id === traceId) ?? CACHE_TRACES[0];

  const result = useMemo(
    () => simulateCache(trace.addresses, { numSets, ways, blockSize }),
    [trace, numSets, ways, blockSize],
  );

  const shown = stepIdx < 0 ? result.accesses.length : stepIdx + 1;
  const partial = useMemo(
    () => simulateCache(trace.addresses.slice(0, shown), { numSets, ways, blockSize }),
    [trace, shown, numSets, ways, blockSize],
  );

  const hitRate = partial.accesses.length === 0 ? 0 : partial.hits / partial.accesses.length;
  const current = stepIdx >= 0 ? result.accesses[stepIdx] : undefined;

  const resetConfig = () => setStepIdx(-1);

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {CACHE_TRACES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTraceId(t.id);
              setStepIdx(-1);
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
              traceId === t.id
                ? 'border-violet-500 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                : 'border-border text-muted-foreground hover:bg-muted/50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="text-xs" style={{ color: 'var(--arch-muted)' }}>{trace.note}</p>

      <div className="flex flex-wrap items-end gap-4">
        <label className="space-y-1 block">
          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--arch-muted)' }}>Sets</span>
          <div className="flex gap-1.5">
            {[4, 8, 16, 64].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setNumSets(n);
                  resetConfig();
                }}
                className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold transition-colors ${
                  numSets === n
                    ? 'border-violet-500 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                    : 'border-border text-muted-foreground hover:bg-muted/50'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </label>
        <label className="space-y-1 block">
          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--arch-muted)' }}>Ways</span>
          <div className="flex gap-1.5">
            {[1, 2, 4, 8].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setWays(n);
                  resetConfig();
                }}
                className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold transition-colors ${
                  ways === n
                    ? 'border-violet-500 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                    : 'border-border text-muted-foreground hover:bg-muted/50'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </label>
        <label className="space-y-1 block">
          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--arch-muted)' }}>Block size (B)</span>
          <div className="flex gap-1.5">
            {[16, 64].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setBlockSize(n);
                  resetConfig();
                }}
                className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold transition-colors ${
                  blockSize === n
                    ? 'border-violet-500 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                    : 'border-border text-muted-foreground hover:bg-muted/50'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </label>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStepIdx(-1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset trace
          </button>
        </div>
      </div>

      <div className="rounded-xl border p-4 space-y-4" style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)' }}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={stepIdx <= -1}
            onClick={() => setStepIdx((v) => Math.max(-1, v - 1))}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
            aria-label="Previous access"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="range"
            min={-1}
            max={trace.addresses.length - 1}
            value={stepIdx}
            onChange={(e) => setStepIdx(Number(e.target.value))}
            className="flex-1 max-w-sm accent-violet-600"
            aria-label="Trace step"
          />
          <button
            type="button"
            disabled={stepIdx >= trace.addresses.length - 1}
            onClick={() => setStepIdx((v) => Math.min(trace.addresses.length - 1, v + 1))}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
            aria-label="Next access"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs" style={{ color: 'var(--arch-muted)' }}>
            access {shown}/{trace.addresses.length}
            {current
              ? ` · addr ${current.address} → set ${current.setIndex}, tag ${current.tag}, offset ${current.offset} · ${current.hit ? 'HIT' : current.evictedTag !== null ? `MISS (evict tag ${current.evictedTag})` : 'MISS (fill)'}`
              : ' · full trace settled'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
          {[
            { label: 'hits', value: String(partial.hits) },
            { label: 'misses', value: String(partial.misses) },
            { label: 'hit rate', value: `${Math.round(hitRate * 100)}%` },
            { label: 'AMAT (1ns + rate×100ns)', value: `${amat(1, 100, partial.accesses.length === 0 ? 0 : partial.misses / partial.accesses.length).toFixed(1)} ns` },
          ].map((s) => (
            <div key={s.label} className="rounded-lg border p-2.5 text-center" style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface-2)' }}>
              <div className="text-base font-black" style={{ color: 'var(--arch-text)' }}>{s.value}</div>
              <div style={{ color: 'var(--arch-muted)' }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
          {partial.finalSets.map((setTags, setIdx) => {
            const isCurrentSet = current?.setIndex === setIdx;
            return (
              <div
                key={`${setIdx}-${isCurrentSet ? shown : 'idle'}`}
                className={`rounded-lg border p-2 transition-all ${isCurrentSet ? 'arch-pop ring-2 ring-violet-400' : ''}`}
                style={{
                  borderColor: isCurrentSet ? 'var(--arch-primary)' : 'var(--arch-border)',
                  backgroundColor: 'var(--arch-surface-2)',
                }}
              >
                <div className="font-mono text-[10px] font-bold mb-1" style={{ color: 'var(--arch-muted)' }}>
                  set {setIdx}
                </div>
                <div className="flex flex-wrap gap-1">
                  {setTags.map((tag, wi) => {
                    const isCurrent =
                      current !== undefined && !current.hit && current.setIndex === setIdx && wi === setTags.length - 1;
                    const wasEvicted = false;
                    void wasEvicted;
                    return (
                      <span
                        key={`${tag}-${wi}`}
                        className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold border ${
                          isCurrent
                            ? 'border-violet-500 bg-violet-500/20 text-violet-700 dark:text-violet-200'
                            : 'border-border bg-card text-foreground'
                        }`}
                      >
                        t{tag}
                      </span>
                    );
                  })}
                  {setTags.length === 0 && <span className="font-mono text-[10px] text-muted-foreground">∅</span>}
                </div>
                <div className="text-[9px] font-mono mt-1" style={{ color: 'var(--arch-muted)' }}>LRU→MRU</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
