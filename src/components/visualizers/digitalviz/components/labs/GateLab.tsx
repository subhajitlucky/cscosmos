'use client';

import React, { useState } from 'react';
import { GATE_SYMBOL, GATE_TYPES, evalGate, type GateType } from '../../lib/boolean';

function Lamp({ on, label }: { on: boolean; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        className={`h-14 w-14 rounded-full border-2 transition-all duration-300 ${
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
      className={`px-3.5 py-2 rounded-lg border font-mono text-sm font-bold transition-all duration-300 ${
        value
          ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300 shadow-[0_0_14px_rgba(245,158,11,0.25)]'
          : 'border-border bg-card text-muted-foreground hover:bg-muted/50'
      }`}
    >
      {label} = {value ? '1' : '0'}
    </button>
  );
}

const WIRE_ON = '#f59e0b';
const WIRE_OFF = 'var(--dl-border-strong)';

function GateSymbol({ gate, a, b, out }: { gate: GateType; a: boolean; b: boolean; out: boolean }) {
  const unary = gate === 'NOT' || gate === 'BUF';
  const stroke = 'var(--dl-primary)';
  const fill = 'var(--dl-primary-soft)';
  const bubble = gate === 'NAND' || gate === 'NOR' || gate === 'XNOR' || gate === 'NOT';
  const cy = 75;
  const inAy = unary ? cy : 52;
  const inBy = 98;

  const wire = (on: boolean) => (on ? WIRE_ON : WIRE_OFF);
  const wireClass = (on: boolean) => (on ? 'dl-wire-live' : '');

  let shape: React.ReactNode = null;
  if (gate === 'AND' || gate === 'NAND') {
    shape = <path d="M150 38 L188 38 A37 37 0 0 1 188 112 L150 112 Z" fill={fill} stroke={stroke} strokeWidth="2.5" />;
  } else if (gate === 'OR' || gate === 'NOR') {
    shape = <path d="M150 38 Q178 75 150 112 L188 112 Q214 75 188 38 Z" fill={fill} stroke={stroke} strokeWidth="2.5" />;
  } else if (gate === 'XOR' || gate === 'XNOR') {
    shape = (
      <>
        <path d="M142 38 Q170 75 142 112" fill="none" stroke={stroke} strokeWidth="2.5" />
        <path d="M152 38 Q180 75 152 112 L190 112 Q216 75 190 38 Z" fill={fill} stroke={stroke} strokeWidth="2.5" />
      </>
    );
  } else {
    shape = <path d="M150 38 L150 112 L205 75 Z" fill={fill} stroke={stroke} strokeWidth="2.5" />;
  }

  const outX = gate === 'NOT' || gate === 'BUF' ? 205 : gate === 'XOR' || gate === 'XNOR' ? 216 : 225;

  return (
    <svg viewBox="0 0 360 150" className="w-full max-w-md" role="img" aria-label={`${gate} gate diagram`}>
      {/* input wires */}
      <line x1="40" y1={inAy} x2="150" y2={inAy} stroke={wire(a)} strokeWidth="3" className={wireClass(a)} />
      {!unary && <line x1="40" y1={inBy} x2="150" y2={inBy} stroke={wire(b)} strokeWidth="3" className={wireClass(b)} />}
      {/* input labels */}
      <circle cx="34" cy={inAy} r="4" fill={wire(a)} />
      <text x="18" y={inAy - 10} fontSize="13" fontFamily="monospace" fontWeight="700" fill="var(--dl-text)">A</text>
      {!unary && (
        <>
          <circle cx="34" cy={inBy} r="4" fill={wire(b)} />
          <text x="18" y={inBy + 22} fontSize="13" fontFamily="monospace" fontWeight="700" fill="var(--dl-text)">B</text>
        </>
      )}
      {/* gate body */}
      {shape}
      {bubble && <circle cx={outX + 6} cy={cy} r="7" fill="var(--dl-surface)" stroke={stroke} strokeWidth="2.5" />}
      {/* output wire + lamp */}
      <line x1={outX + (bubble ? 13 : 0)} y1={cy} x2="300" y2={cy} stroke={wire(out)} strokeWidth="3" className={wireClass(out)} />
      <circle
        cx="318"
        cy={cy}
        r="17"
        fill={out ? '#fbbf24' : 'var(--dl-surface-2)'}
        stroke={out ? '#f59e0b' : 'var(--dl-border-strong)'}
        strokeWidth="2.5"
        style={out ? { filter: 'drop-shadow(0 0 10px rgba(245,158,11,0.65))' } : undefined}
      />
      <text x="318" y={cy + 34} fontSize="12" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="var(--dl-muted)">
        Y={out ? '1' : '0'}
      </text>
      <text x="172" y={cy + 48} fontSize="11" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="var(--dl-muted)">
        {gate} {GATE_SYMBOL[gate]}
      </text>
      {unary && (
        <line x1="40" y1={cy} x2="150" y2={cy} stroke={wire(a)} strokeWidth="3" className={wireClass(a)} />
      )}
    </svg>
  );
}

function NandSymbol({ x, y, label, value }: { x: number; y: number; label: string; value: boolean }) {
  return (
    <g>
      <path d="M0 0 L14 0 A11 11 0 0 1 14 22 L0 22 Z" fill="var(--dl-primary-soft)" stroke="var(--dl-primary)" strokeWidth="2" transform={`translate(${x} ${y})`} />
      <circle cx={28} cy={11} r="3.5" fill="var(--dl-surface)" stroke="var(--dl-primary)" strokeWidth="1.8" transform={`translate(${x} ${y})`} />
      <text x={x + 14} y={y + 38} fontSize="11" fontFamily="monospace" fontWeight="700" textAnchor="middle" fill="var(--dl-muted)">
        {label}={value ? '1' : '0'}
      </text>
    </g>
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
                className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs font-bold transition-all duration-300 ${
                  gate === g
                    ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300 shadow-[0_0_14px_rgba(245,158,11,0.25)]'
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
            <div className="font-mono text-xl font-black px-4 py-2 rounded-xl border" style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-text)' }}>
              {gate} {GATE_SYMBOL[gate]} = {out ? '1' : '0'}
            </div>
          </div>

          <GateSymbol gate={gate} a={a} b={b} out={out} />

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
              <div className="flex flex-wrap items-center gap-4">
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
            <div className="space-y-3">
              <svg viewBox="0 0 340 150" className="w-full max-w-md" role="img" aria-label="XOR built from four NAND gates">
                <line x1="20" y1="30" x2="90" y2="30" stroke={pa ? WIRE_ON : WIRE_OFF} strokeWidth="3" className={pa ? 'dl-wire-live' : ''} />
                <line x1="20" y1="58" x2="90" y2="58" stroke={pb ? WIRE_ON : WIRE_OFF} strokeWidth="3" className={pb ? 'dl-wire-live' : ''} />
                <text x="8" y="26" fontSize="12" fontFamily="monospace" fontWeight="700" fill="var(--dl-text)">A</text>
                <text x="8" y="76" fontSize="12" fontFamily="monospace" fontWeight="700" fill="var(--dl-text)">B</text>
                <NandSymbol x={90} y={22} label="N1" value={xn.n1} />
                <line x1="122" y1="33" x2="180" y2="33" stroke={xn.n1 ? WIRE_ON : WIRE_OFF} strokeWidth="2.5" className={xn.n1 ? 'dl-wire-live' : ''} />
                <line x1="122" y1="44" x2="180" y2="44" stroke={xn.n1 ? WIRE_ON : WIRE_OFF} strokeWidth="2.5" className={xn.n1 ? 'dl-wire-live' : ''} />
                <NandSymbol x={180} y={22} label="N2" value={xn.n2} />
                <NandSymbol x={180} y={78} label="N3" value={xn.n3} />
                <line x1="212" y1="33" x2="250" y2="78" stroke={xn.n2 ? WIRE_ON : WIRE_OFF} strokeWidth="2.5" className={xn.n2 ? 'dl-wire-live' : ''} />
                <line x1="212" y1="89" x2="250" y2="100" stroke={xn.n3 ? WIRE_ON : WIRE_OFF} strokeWidth="2.5" className={xn.n3 ? 'dl-wire-live' : ''} />
                <NandSymbol x={250} y={78} label="Y" value={xn.outN} />
                <circle cx="322" cy="89" r="12" fill={xn.outN ? '#fbbf24' : 'var(--dl-surface-2)'} stroke={xn.outN ? '#f59e0b' : 'var(--dl-border-strong)'} strokeWidth="2.5" style={xn.outN ? { filter: 'drop-shadow(0 0 8px rgba(245,158,11,0.6))' } : undefined} />
              </svg>
              <p className="font-mono text-xs" style={{ color: 'var(--dl-muted)' }}>
                N1=NAND(A,B)={xn.n1 ? '1' : '0'} · N2=NAND(A,N1)={xn.n2 ? '1' : '0'} · N3=NAND(B,N1)={xn.n3 ? '1' : '0'} · Y=NAND(N2,N3)={xn.outN ? '1' : '0'} — identical to A⊕B
              </p>
            </div>
          )}

          {preset === 'comparator' && (
            <div className="flex flex-wrap items-start gap-5">
              <Lamp on={pa && !pb} label="A>B" />
              <Lamp on={pa === pb} label="A=B" />
              <Lamp on={!pa && pb} label="A<B" />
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
