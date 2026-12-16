'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, Pause, Play, RotateCcw } from 'lucide-react';
import {
  TRAFFIC_FSM,
  TRAFFIC_OUTPUTS,
  runFsm,
  stepDFlipFlop,
  stepJKFlipFlop,
  stepSrLatch,
  stepTFlipFlop,
  type LogicValue,
} from '../../lib/boolean';

type FfType = 'SR' | 'D' | 'JK' | 'T';

function ToggleBtn({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      aria-pressed={value}
      className={`px-3 py-2 rounded-lg border font-mono text-sm font-bold transition-colors ${
        value
          ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
          : 'border-border text-muted-foreground hover:bg-muted/50'
      }`}
    >
      {label} = {value ? '1' : '0'}
    </button>
  );
}

function Lamp({ on, invalid, label }: { on: boolean; invalid?: boolean; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={`h-12 w-12 rounded-full border-2 transition-all ${
          invalid
            ? 'border-dashed border-rose-500 bg-rose-500/10'
            : on
              ? 'bg-amber-400 border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.5)]'
              : 'bg-muted border-border'
        }`}
      />
      <span className="font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--dl-muted)' }}>
        {label} = {invalid ? 'X' : on ? '1' : '0'}
      </span>
    </div>
  );
}

export function SequentialLab() {
  const [ffType, setFfType] = useState<FfType>('D');
  const [s, setS] = useState(false);
  const [r, setR] = useState(false);
  const [d, setD] = useState(true);
  const [j, setJ] = useState(true);
  const [k, setK] = useState(false);
  const [t, setT] = useState(true);
  const [q, setQ] = useState<boolean>(false);
  const [history, setHistory] = useState<LogicValue[]>([]);

  const isSr = ffType === 'SR';
  const srQ: LogicValue = useMemo(() => stepSrLatch({ q }, s, r).q, [q, s, r]);
  const displayQ: LogicValue = isSr ? srQ : q;
  const invalid = isSr && s && r;

  // SR latch is level-sensitive: record settled value whenever inputs change.
  const lastSrRef = useRef<LogicValue>(srQ);
  useEffect(() => {
    if (!isSr) return;
    if (srQ !== lastSrRef.current) {
      lastSrRef.current = srQ;
      setHistory((h) => [...h.slice(-15), srQ]);
    }
  }, [isSr, srQ]);

  const clockEdge = () => {
    let next: boolean;
    if (ffType === 'D') next = stepDFlipFlop(q, d, true);
    else if (ffType === 'JK') next = stepJKFlipFlop(q, j, k);
    else if (ffType === 'T') next = stepTFlipFlop(q, t);
    else return;
    setQ(next);
    setHistory((h) => [...h.slice(-15), next]);
  };

  // ---- Traffic-light FSM demo ----
  const [fsmInputs, setFsmInputs] = useState<string[]>([]);
  const [fsmAuto, setFsmAuto] = useState(false);
  const fsmTrace = useMemo(() => runFsm(TRAFFIC_FSM, fsmInputs), [fsmInputs]);
  const currentState = fsmTrace.final;
  const outputs = TRAFFIC_OUTPUTS[currentState];

  useEffect(() => {
    if (!fsmAuto) return;
    const id = setInterval(() => setFsmInputs((prev) => [...prev.slice(-11), 'tick']), 1400);
    return () => clearInterval(id);
  }, [fsmAuto]);

  const ffTypes: { id: FfType; label: string; hint: string }[] = [
    { id: 'SR', label: 'SR latch', hint: 'level-sensitive, S=R=1 forbidden' },
    { id: 'D', label: 'D flip-flop', hint: 'Q⁺ = D at ↑clock' },
    { id: 'JK', label: 'JK flip-flop', hint: 'set / reset / hold / toggle' },
    { id: 'T', label: 'T flip-flop', hint: 'toggle when T=1' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 rounded-xl border p-4 space-y-4" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}>
          <h3 className="text-sm font-bold" style={{ color: 'var(--dl-text)' }}>Flip-flop explorer</h3>
          <div className="flex flex-wrap gap-1.5">
            {ffTypes.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFfType(f.id);
                  setQ(false);
                  setHistory([]);
                  lastSrRef.current = f.id === 'SR' ? stepSrLatch({ q: false }, s, r).q : false;
                }}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                  ffType === f.id
                    ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-border text-muted-foreground hover:bg-muted/50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <p className="text-xs" style={{ color: 'var(--dl-muted)' }}>
            {ffTypes.find((f) => f.id === ffType)?.hint}
            {isSr ? ' — reacts instantly to input changes (no clock).' : ' — change inputs freely; Q moves only on the clock edge.'}
          </p>

          <div className="flex flex-wrap gap-2">
            {ffType === 'SR' && (
              <>
                <ToggleBtn label="S" value={s} onChange={setS} />
                <ToggleBtn label="R" value={r} onChange={setR} />
              </>
            )}
            {ffType === 'D' && <ToggleBtn label="D" value={d} onChange={setD} />}
            {ffType === 'JK' && (
              <>
                <ToggleBtn label="J" value={j} onChange={setJ} />
                <ToggleBtn label="K" value={k} onChange={setK} />
              </>
            )}
            {ffType === 'T' && <ToggleBtn label="T" value={t} onChange={setT} />}
          </div>

          {invalid && (
            <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs text-rose-600 dark:text-rose-400 font-semibold">
              S = R = 1: forbidden state — outputs collapse to X. Real designs never drive SR this way; JK exists to fix it.
            </div>
          )}

          <div className="flex flex-wrap items-end gap-4 sm:gap-6">
            <Lamp on={displayQ === true} invalid={displayQ === 'X'} label="Q" />
            <Lamp on={displayQ === false} invalid={displayQ === 'X'} label="Q̅" />
            {!isSr && (
              <button
                type="button"
                onClick={clockEdge}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold transition-colors"
              >
                <ArrowUp className="w-4 h-4" /> Clock ↑ edge
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setQ(false);
                setHistory([]);
                lastSrRef.current = stepSrLatch({ q: false }, s, r).q;
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Q=0
            </button>
          </div>

          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--dl-muted)' }}>
              Q history (oldest → newest)
            </div>
            <div className="flex flex-wrap gap-1">
              {history.length === 0 && <span className="font-mono text-[11px] text-muted-foreground">— no samples yet —</span>}
              {history.map((v, i) => (
                <span
                  key={i}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-md border font-mono text-xs font-bold ${
                    v === 'X'
                      ? 'border-dashed border-rose-500 text-rose-500'
                      : v
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-border text-muted-foreground'
                  }`}
                >
                  {v === 'X' ? 'X' : v ? '1' : '0'}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="min-w-0 rounded-xl border p-4 space-y-4" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold mr-auto" style={{ color: 'var(--dl-text)' }}>FSM stepper — traffic light (Moore)</h3>
            <button
              type="button"
              onClick={() => setFsmAuto((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              {fsmAuto ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {fsmAuto ? 'Pause auto' : 'Auto-cycle'}
            </button>
            <button
              type="button"
              onClick={() => setFsmInputs([])}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <div className="flex flex-col gap-2 p-3 rounded-2xl border" style={{ borderColor: 'var(--dl-border)', backgroundColor: '#111827' }}>
              <span className={`h-9 w-9 rounded-full border-2 transition-all ${outputs.r ? 'bg-red-500 border-red-400 shadow-[0_0_16px_rgba(239,68,68,0.7)]' : 'bg-zinc-800 border-zinc-700'}`} aria-label="Red lamp" />
              <span className={`h-9 w-9 rounded-full border-2 transition-all ${outputs.y ? 'bg-amber-400 border-amber-300 shadow-[0_0_16px_rgba(245,158,11,0.7)]' : 'bg-zinc-800 border-zinc-700'}`} aria-label="Yellow lamp" />
              <span className={`h-9 w-9 rounded-full border-2 transition-all ${outputs.g ? 'bg-emerald-500 border-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.7)]' : 'bg-zinc-800 border-zinc-700'}`} aria-label="Green lamp" />
            </div>
            <div className="space-y-2">
              <div className="font-mono text-sm font-bold" style={{ color: 'var(--dl-text)' }}>
                state = {currentState} <span style={{ color: 'var(--dl-muted)' }}>→ {outputs.label}</span>
              </div>
              <div className="flex gap-1.5">
                {['GREEN', 'YELLOW', 'RED'].map((st) => (
                  <span
                    key={st}
                    className={`px-2 py-1 rounded-md border font-mono text-[10px] font-bold transition-all ${
                      currentState === st
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-border text-muted-foreground'
                    }`}
                  >
                    {st}
                  </span>
                ))}
              </div>
              <p className="text-[11px] max-w-xs" style={{ color: 'var(--dl-muted)' }}>
                Moore machine: lamps are a pure function of state. <code className="font-mono">ped</code> hurries GREEN to YELLOW; RED ignores ped and holds until tick.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFsmInputs((p) => [...p.slice(-23), 'tick'])}
              className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors"
            >
              tick →
            </button>
            <button
              type="button"
              onClick={() => setFsmInputs((p) => [...p.slice(-23), 'ped'])}
              className="px-3.5 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              pedestrian request
            </button>
          </div>

          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--dl-muted)' }}>
              State trace
            </div>
            <p className="font-mono text-xs break-all" style={{ color: 'var(--dl-text)' }}>
              {fsmTrace.states.join(' → ')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
