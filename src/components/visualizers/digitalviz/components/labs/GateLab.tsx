'use client';

import React, { useState } from 'react';
import { GATE_SYMBOL, GATE_TYPES, evalGate, type GateType } from '../../lib/boolean';

function Lamp({ on, label }: { on: boolean; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        className={`h-14 w-14 rounded-full border-2 transition-all ${
          on
            ? 'bg-amber-400 border-amber-500 shadow-[0_0_24px_rgba(245,158,11,0.55)]'
            : 'bg-muted border-border'
        }`}
        aria-label={`${label} ${on ? 'on' : 'off'}`}
      />
      <span className="font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--dl-muted)' }}>
        {label} = {on ? '1' : '0'}
      </span>
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      aria-pressed={value}
      className={`px-3.5 py-2 rounded-lg border font-mono text-sm font-bold transition-all ${
        value
          ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
          : 'border-border bg-card text-muted-foreground hover:bg-muted/50'
      }`}
    >
      {label} = {value ? '1' : '0'}
    </button>
  );
}

type PresetId = 'majority' | 'xor-nand' | 'comparator';

export function GateLab() {
  const [gate, setGate] = useState<GateType>('AND');
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  const [preset, setPreset] = useState<PresetId>('majority');
  const [pa, setPa] = useState(true);
  const [pb, setPb] = useState(true);
  const [pc, setPc] = useState(false);

  const unary = gate === 'NOT' || gate === 'BUF';
  const out = evalGate(gate, unary ? [a] : [a, b]);

  const truthRows: { inputs: boolean[]; out: boolean }[] = unary
    ? [false, true].map((x) => ({ inputs: [x], out: evalGate(gate, [x]) }))
    : [
        [false, false],
        [false, true],
        [true, false],
        [true, true],
      ].map((inputs) => ({ inputs, out: evalGate(gate, inputs) }));

  const currentRowActive = (inputs: boolean[]) =>
    unary ? inputs[0] === a : inputs[0] === a && inputs[1] === b;

  const xorNandNodes = () => {
    const n1 = evalGate('NAND', [pa, pb]);
    const n2 = evalGate('NAND', [pa, n1]);
    const n3 = evalGate('NAND', [pb, n1]);
    const outN = evalGate('NAND', [n2, n3]);
    return { n1, n2, n3, outN };
  };
  const xn = xorNandNodes();

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border p-4 space-y-4" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}>
          <h3 className="text-sm font-bold" style={{ color: 'var(--dl-text)' }}>Single-gate explorer</h3>
          <div className="flex flex-wrap gap-1.5">
            {GATE_TYPES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGate(g)}
                className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold transition-colors ${
                  gate === g
                    ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-border text-muted-foreground hover:bg-muted/50'
                }`}
              >
                {g} {GATE_SYMBOL[g]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex gap-2">
              <Toggle label="A" value={a} onChange={setA} />
              {!unary && <Toggle label="B" value={b} onChange={setB} />}
            </div>
            <div className="font-mono text-2xl font-black px-4 py-2 rounded-xl border" style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-text)' }}>
              {gate} {GATE_SYMBOL[gate]} = {out ? '1' : '0'}
            </div>
            <Lamp on={out} label="Y" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr style={{ color: 'var(--dl-muted)' }}>
                  {unary ? <th className="p-2">A</th> : <><th className="p-2">A</th><th className="p-2">B</th></>}
                  <th className="p-2">Y</th>
                  <th className="p-2">now</th>
                </tr>
              </thead>
              <tbody>
                {truthRows.map((row, i) => (
                  <tr
                    key={i}
                    className={currentRowActive(row.inputs) ? 'bg-amber-500/10 font-bold' : ''}
                    style={{ color: 'var(--dl-text)' }}
                  >
                    {row.inputs.map((v, j) => (
                      <td key={j} className="p-2">{v ? '1' : '0'}</td>
                    ))}
                    <td className="p-2">{row.out ? '1' : '0'}</td>
                    <td className="p-2">{currentRowActive(row.inputs) ? '◀' : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border p-4 space-y-4" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}>
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-sm font-bold mr-2" style={{ color: 'var(--dl-text)' }}>Preset circuits</h3>
            {(
              [
                { id: 'majority', label: 'Majority of 3' },
                { id: 'xor-nand', label: 'XOR from 4×NAND' },
                { id: 'comparator', label: '1-bit comparator' },
              ] as { id: PresetId; label: string }[]
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPreset(p.id)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  preset === p.id
                    ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-border text-muted-foreground hover:bg-muted/50'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <Toggle label="A" value={pa} onChange={setPa} />
            <Toggle label="B" value={pb} onChange={setPb} />
            {preset === 'majority' && <Toggle label="C" value={pc} onChange={setPc} />}
          </div>

          {preset === 'majority' && (
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <Lamp on={[pa, pb, pc].filter(Boolean).length >= 2} label="Maj" />
                <p className="text-sm" style={{ color: 'var(--dl-muted)' }}>
                  Output is 1 when at least two of A, B, C are 1 — the carry function of a full adder,
                  and the core of every adder you will meet in this lab.
                </p>
              </div>
              <p className="font-mono text-xs" style={{ color: 'var(--dl-muted)' }}>
                Maj(A,B,C) = AB + AC + BC
              </p>
            </div>
          )}

          {preset === 'xor-nand' && (
            <div className="space-y-2 font-mono text-xs" style={{ color: 'var(--dl-text)' }}>
              <p>N1 = NAND(A,B) = {xn.n1 ? '1' : '0'}</p>
              <p>N2 = NAND(A,N1) = {xn.n2 ? '1' : '0'}</p>
              <p>N3 = NAND(B,N1) = {xn.n3 ? '1' : '0'}</p>
              <p className="font-bold">Y = NAND(N2,N3) = {xn.outN ? '1' : '0'} — identical to A⊕B</p>
              <p style={{ color: 'var(--dl-muted)' }}>
                Four NANDs, zero XOR gates: universality you can poke.
              </p>
            </div>
          )}

          {preset === 'comparator' && (
            <div className="flex flex-wrap items-start gap-5">
              <Lamp on={pa && !pb} label="A&gt;B" />
              <Lamp on={pa === pb} label="A=B" />
              <Lamp on={!pa && pb} label="A&lt;B" />
              <p className="text-sm max-w-xs" style={{ color: 'var(--dl-muted)' }}>
                Exactly one lamp lights: A&gt;B = A·¬B, A=B is XNOR, A&lt;B = ¬A·B. Scale the idea to n bits
                and you have the magnitude comparator inside every ALU.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
