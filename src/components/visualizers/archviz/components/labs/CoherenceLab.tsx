'use client';

import React, { useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import {
  INITIAL_COHERENCE,
  MESI_META,
  stepCoherence,
  type CoherenceAction,
  type CoherenceState,
  type MesiState,
} from '../../lib/coherence';

const STATE_STYLE: Record<MesiState, string> = {
  M: 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300',
  E: 'border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-300',
  S: 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
  I: 'border-border bg-muted/30 text-muted-foreground',
};

interface HistoryEntry {
  action: string;
  bus: string;
  note: string;
  after: CoherenceState;
}

export function CoherenceLab() {
  const [state, setState] = useState<CoherenceState>(INITIAL_COHERENCE);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [lastBus, setLastBus] = useState<string>('—');

  const act = (action: CoherenceAction) => {
    const step = stepCoherence(state, action);
    setState(step.state);
    setLastBus(step.bus);
    setHistory((h) =>
      [
        {
          action: `Core${action.core} ${action.op}`,
          bus: step.bus,
          note: step.note,
          after: step.state,
        },
        ...h,
      ].slice(0, 8),
    );
  };

  const reset = () => {
    setState(INITIAL_COHERENCE);
    setHistory([]);
    setLastBus('—');
  };

  const corePanel = (core: 0 | 1, mesi: MesiState) => {
    const meta = MESI_META[mesi];
    return (
      <div className="min-w-0 rounded-xl border p-4 text-center space-y-2" style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)' }}>
        <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--arch-muted)' }}>
          Core {core} · L1
        </div>
        <div key={mesi} className={`arch-pop mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-2 font-mono text-3xl font-black transition-all ${STATE_STYLE[mesi]}`}>
          {mesi}
        </div>
        <div className="text-xs font-bold" style={{ color: 'var(--arch-text)' }}>{meta.label}</div>
        <div className="text-[11px] leading-snug" style={{ color: 'var(--arch-muted)' }}>{meta.meaning}</div>
      </div>
    );
  };

  return (
    <div className="min-w-0 space-y-5">
      <div className="grid min-w-0 gap-4 sm:grid-cols-[1fr_auto_1fr] items-stretch">
        {corePanel(0, state.core0)}
        <div className="flex sm:flex-col items-center justify-center gap-2 px-2 py-2">
          <ArrowRight className="w-5 h-5 rotate-90 sm:rotate-0 text-violet-500" />
          <div className="text-center">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--arch-muted)' }}>shared line X</div>
            <div className="font-mono text-xs font-bold text-violet-600 dark:text-violet-300">{lastBus}</div>
            <div className="font-mono text-[10px]" style={{ color: 'var(--arch-muted)' }}>memory v{state.memoryVersion}</div>
          </div>
          <ArrowRight className="w-5 h-5 rotate-90 sm:rotate-180 text-violet-500" />
        </div>
        {corePanel(1, state.core1)}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wider mr-1" style={{ color: 'var(--arch-muted)' }}>Core 0</span>
        <button type="button" onClick={() => act({ core: 0, op: 'read' })} className="px-3 py-1.5 rounded-lg border border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300 text-xs font-bold transition-colors hover:bg-sky-500/20">
          Read X
        </button>
        <button type="button" onClick={() => act({ core: 0, op: 'write' })} className="px-3 py-1.5 rounded-lg border border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors hover:bg-rose-500/20">
          Write X
        </button>
        <span className="text-xs font-bold uppercase tracking-wider ml-4 mr-1" style={{ color: 'var(--arch-muted)' }}>Core 1</span>
        <button type="button" onClick={() => act({ core: 1, op: 'read' })} className="px-3 py-1.5 rounded-lg border border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300 text-xs font-bold transition-colors hover:bg-sky-500/20">
          Read X
        </button>
        <button type="button" onClick={() => act({ core: 1, op: 'write' })} className="px-3 py-1.5 rounded-lg border border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors hover:bg-rose-500/20">
          Write X
        </button>
        <button
          type="button"
          onClick={reset}
          className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset line
        </button>
      </div>

      <div className="rounded-xl border p-4" style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)' }}>
        <h3 className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--arch-muted)' }}>
          Bus transaction log
        </h3>
        {history.length === 0 ? (
          <p className="font-mono text-[11px] text-muted-foreground">
            No transactions yet — both cores start Invalid. Try: Core0 read (→E), Core1 read (both S), Core0 write (BusUpgr), Core1 read (BusRd writeback).
          </p>
        ) : (
          <ul className="space-y-2">
            {history.map((h, i) => (
              <li key={i} className="text-xs leading-relaxed border-b border-border/60 pb-2 last:border-0">
                <span className="font-bold" style={{ color: 'var(--arch-text)' }}>{h.action}</span>{' '}
                <span className="font-mono text-violet-600 dark:text-violet-300 font-bold">{h.bus}</span>{' '}
                <span style={{ color: 'var(--arch-muted)' }}>
                  → C0:{h.after.core0} C1:{h.after.core1} · mem v{h.after.memoryVersion}
                </span>
                <div style={{ color: 'var(--arch-muted)' }}>{h.note}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
