'use client';

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { BRANCH_TRACES, runBranchTrace } from '../../lib/branch';

const STATE_LABELS = ['SN', 'WN', 'WT', 'ST'];

export function BranchLab() {
  const [traceId, setTraceId] = useState<string>('loop');
  const [tableSize, setTableSize] = useState(8);
  const [stepIdx, setStepIdx] = useState(-1);

  const traceDef = BRANCH_TRACES[traceId];
  const result = useMemo(
    () => runBranchTrace(traceDef.outcomes, tableSize),
    [traceDef, tableSize],
  );
  const shown = stepIdx < 0 ? result.steps.length : stepIdx + 1;
  const partial = result.steps.slice(0, shown);
  const partialCorrect = partial.filter((s) => s.correct).length;
  const current = stepIdx >= 0 ? result.steps[stepIdx] : undefined;

  const countersNow = useMemo(() => {
    const counters = new Array<number>(tableSize).fill(1);
    for (const s of partial) counters[s.index] = s.counterAfter;
    return counters;
  }, [partial, tableSize]);

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {Object.entries(BRANCH_TRACES).map(([id, t]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTraceId(id);
              setStepIdx(-1);
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
              traceId === id
                ? 'border-violet-500 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                : 'border-border text-muted-foreground hover:bg-muted/50'
            }`}
          >
            {t.label}
          </button>
        ))}
        <label className="flex items-center gap-2 text-xs font-medium ml-auto" style={{ color: 'var(--arch-muted)' }}>
          Table entries
          <select
            value={tableSize}
            onChange={(e) => {
              setTableSize(Number(e.target.value));
              setStepIdx(-1);
            }}
            className="px-2 py-1.5 rounded-lg border border-border bg-card text-xs font-bold text-foreground"
            aria-label="Predictor table size"
          >
            {[4, 8, 16].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="text-xs" style={{ color: 'var(--arch-muted)' }}>{traceDef.note}</p>

      <div className="rounded-xl border p-4 space-y-4" style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)' }}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStepIdx(-1)}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            aria-label="Reset trace"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={stepIdx <= -1}
            onClick={() => setStepIdx((v) => Math.max(-1, v - 1))}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
            aria-label="Previous branch"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="range"
            min={-1}
            max={result.steps.length - 1}
            value={stepIdx}
            onChange={(e) => setStepIdx(Number(e.target.value))}
            className="flex-1 max-w-sm accent-violet-600"
            aria-label="Branchtrace step"
          />
          <button
            type="button"
            disabled={stepIdx >= result.steps.length - 1}
            onClick={() => setStepIdx((v) => Math.min(result.steps.length - 1, v + 1))}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
            aria-label="Next branch"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs ml-auto" style={{ color: 'var(--arch-muted)' }}>
            {current
              ? `${current.id}: actual ${current.taken ? 'T' : 'NT'} · predicted ${current.predictedTaken ? 'T' : 'NT'} · counter ${current.counterBefore}→${current.counterAfter} · entry ${current.index}`
              : 'full trace settled'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 font-mono text-xs">
          <span className="px-2.5 py-1.5 rounded-lg border" style={{ borderColor: 'var(--arch-border)', color: 'var(--arch-muted)' }}>
            accuracy {partialCorrect}/{partial.length}
            {partial.length > 0 ? ` (${Math.round((partialCorrect / partial.length) * 100)}%)` : ''}
          </span>
          <span className="px-2.5 py-1.5 rounded-lg border" style={{ borderColor: 'var(--arch-border)', color: 'var(--arch-muted)' }}>
            always-taken static: {Math.round(result.staticTakenAccuracy * 100)}%
          </span>
          <span className="px-2.5 py-1.5 rounded-lg border" style={{ borderColor: 'var(--arch-border)', color: 'var(--arch-muted)' }}>
            mispredicts so far: {partial.length - partialCorrect}
          </span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {countersNow.map((counter, i) => {
            const isCurrent = current?.index === i;
            return (
              <div
                key={i}
                className={`rounded-lg border p-2 text-center transition-all ${isCurrent ? 'ring-2 ring-violet-400 scale-105' : ''}`}
                style={{
                  borderColor: isCurrent ? 'var(--arch-primary)' : 'var(--arch-border)',
                  backgroundColor: 'var(--arch-surface-2)',
                }}
              >
                <div className="font-mono text-[9px] font-bold" style={{ color: 'var(--arch-muted)' }}>#{i}</div>
                <div className="flex justify-center gap-0.5 my-1.5">
                  {[0, 1, 2, 3].map((lvl) => (
                    <span
                      key={lvl}
                      className={`h-4 w-2.5 rounded-sm transition-all duration-300 ${lvl <= counter ? (counter >= 2 ? 'bg-violet-500' : 'bg-violet-500/40') : 'bg-muted'}`}
                    />
                  ))}
                </div>
                <div className="font-mono text-[10px] font-black" style={{ color: 'var(--arch-text)' }}>
                  {STATE_LABELS[counter]}
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[11px]" style={{ color: 'var(--arch-muted)' }}>
          SN/WN predict not-taken, WT/ST predict taken. One contrary outcome moves the needle by one step —
          hysteresis is why loops cost ~2 mispredicts, not one per iteration.
        </p>

        <div className="flex flex-wrap gap-1">
          {result.steps.map((s, i) => {
            const seen = i < shown;
            return (
              <span
                key={i}
                title={`${s.id}: actual ${s.taken ? 'T' : 'NT'}, predicted ${s.predictedTaken ? 'T' : 'NT'}`}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-md border font-mono text-[10px] font-bold ${
                  !seen
                    ? 'border-border text-muted-foreground/50'
                    : s.correct
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                } ${i === stepIdx ? 'ring-2 ring-violet-400' : ''}`}
              >
                {s.taken ? 'T' : 'N'}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
