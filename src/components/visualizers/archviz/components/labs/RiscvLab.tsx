'use client';

import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  decodeFields,
  encodeB,
  encodeI,
  encodeR,
  encodeS,
  OPCODE_OP,
  OPCODE_OP_IMM,
  OPCODE_LOAD,
  OPCODE_STORE,
  OPCODE_BRANCH,
  toBinary32,
  toHex32,
} from '../../lib/riscv';

type Fmt = 'R' | 'I' | 'S' | 'B';

const REG_NAMES = Array.from({ length: 32 }, (_, i) => `x${i}`);

function RegSelect({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="space-y-1 block">
      <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--arch-muted)' }}>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full px-2.5 py-2 rounded-lg border border-border bg-card font-mono text-sm text-foreground"
        aria-label={label}
      >
        {REG_NAMES.map((n, i) => (
          <option key={n} value={i}>{n}</option>
        ))}
      </select>
    </label>
  );
}

export function RiscvLab() {
  const [fmt, setFmt] = useState<Fmt>('R');
  const [rd, setRd] = useState(5);
  const [rs1, setRs1] = useState(6);
  const [rs2, setRs2] = useState(7);
  const [funct3, setFunct3] = useState(0);
  const [funct7, setFunct7] = useState(0);
  const [imm, setImm] = useState(-1);
  const [decodeHex, setDecodeHex] = useState('0x007302B3');

  const word = useMemo(() => {
    if (fmt === 'R') return encodeR({ funct7, rs2, rs1, funct3, rd, opcode: OPCODE_OP });
    if (fmt === 'I') return encodeI({ imm, rs1, funct3, rd, opcode: OPCODE_OP_IMM });
    if (fmt === 'S') return encodeS({ imm, rs2, rs1, funct3, opcode: OPCODE_STORE });
    return encodeB({ imm, rs2, rs1, funct3, opcode: OPCODE_BRANCH });
  }, [fmt, rd, rs1, rs2, funct3, funct7, imm]);

  const decoded = useMemo(() => {
    const parsed = Number.parseInt(decodeHex.trim().replace(/^0x/i, ''), 16);
    if (!Number.isFinite(parsed)) return null;
    return decodeFields(parsed >>> 0);
  }, [decodeHex]);

  const bits = toBinary32(word);
  const segments: { text: string; label: string; color: string }[] =
    fmt === 'R'
      ? [
          { text: bits.slice(0, 7), label: 'funct7', color: '#e11d48' },
          { text: bits.slice(7, 12), label: 'rs2', color: '#0284c7' },
          { text: bits.slice(12, 17), label: 'rs1', color: '#059669' },
          { text: bits.slice(17, 20), label: 'funct3', color: '#d97706' },
          { text: bits.slice(20, 25), label: 'rd', color: '#7c3aed' },
          { text: bits.slice(25), label: 'opcode', color: '#475569' },
        ]
      : fmt === 'I'
        ? [
            { text: bits.slice(0, 12), label: 'imm[11:0]', color: '#e11d48' },
            { text: bits.slice(12, 17), label: 'rs1', color: '#059669' },
            { text: bits.slice(17, 20), label: 'funct3', color: '#d97706' },
            { text: bits.slice(20, 25), label: 'rd', color: '#7c3aed' },
            { text: bits.slice(25), label: 'opcode', color: '#475569' },
          ]
        : fmt === 'S'
          ? [
              { text: bits.slice(0, 7), label: 'imm[11:5]', color: '#e11d48' },
              { text: bits.slice(7, 12), label: 'rs2', color: '#0284c7' },
              { text: bits.slice(12, 17), label: 'rs1', color: '#059669' },
              { text: bits.slice(17, 20), label: 'funct3', color: '#d97706' },
              { text: bits.slice(20, 25), label: 'imm[4:0]', color: '#7c3aed' },
              { text: bits.slice(25), label: 'opcode', color: '#475569' },
            ]
          : [
              { text: bits[0], label: 'imm[12]', color: '#e11d48' },
              { text: bits.slice(1, 7), label: 'imm[10:5]', color: '#e11d48' },
              { text: bits.slice(7, 12), label: 'rs2', color: '#0284c7' },
              { text: bits.slice(12, 17), label: 'rs1', color: '#059669' },
              { text: bits.slice(17, 20), label: 'funct3', color: '#d97706' },
              { text: bits.slice(20, 24), label: 'imm[4:1]', color: '#7c3aed' },
              { text: bits[24], label: 'imm[11]', color: '#7c3aed' },
              { text: bits.slice(25), label: 'opcode', color: '#475569' },
            ];

  const immMin = fmt === 'B' ? -4096 : -2048;
  const immMax = fmt === 'B' ? 4094 : 2047;

  const presets: { label: string; apply: () => void }[] = [
    {
      label: 'ADD x5,x6,x7',
      apply: () => {
        setFmt('R'); setFunct7(0); setFunct3(0); setRd(5); setRs1(6); setRs2(7);
        setDecodeHex('0x007302B3');
      },
    },
    {
      label: 'ADDI x5,x6,-1',
      apply: () => {
        setFmt('I'); setImm(-1); setRs1(6); setFunct3(0); setRd(5);
        setDecodeHex('0xFFF30293');
      },
    },
    {
      label: 'SW x7,8(x6)',
      apply: () => {
        setFmt('S'); setImm(8); setRs1(6); setRs2(7); setFunct3(2);
        setDecodeHex('0x00732423');
      },
    },
    {
      label: 'BEQ x6,x7,+8',
      apply: () => {
        setFmt('B'); setImm(8); setRs1(6); setRs2(7); setFunct3(0);
      },
    },
  ];

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {(['R', 'I', 'S', 'B'] as Fmt[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFmt(f)}
            className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold transition-colors ${
              fmt === f
                ? 'border-violet-500 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                : 'border-border text-muted-foreground hover:bg-muted/50'
            }`}
          >
            {f}-type
          </button>
        ))}
        <span className="text-[11px] text-muted-foreground mx-1">presets:</span>
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={p.apply}
            className="px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setRd(5); setRs1(6); setRs2(7); setFunct3(0); setFunct7(0); setImm(-1);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors ml-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset fields
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {fmt !== 'S' && fmt !== 'B' && <RegSelect label="rd" value={rd} onChange={setRd} />}
        <RegSelect label="rs1" value={rs1} onChange={setRs1} />
        {(fmt === 'R' || fmt === 'S' || fmt === 'B') && <RegSelect label="rs2" value={rs2} onChange={setRs2} />}
        <label className="space-y-1 block">
          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--arch-muted)' }}>funct3</span>
          <select
            value={funct3}
            onChange={(e) => setFunct3(Number(e.target.value))}
            className="w-full px-2.5 py-2 rounded-lg border border-border bg-card font-mono text-sm text-foreground"
            aria-label="funct3"
          >
            {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>{n.toString(2).padStart(3, '0')} ({n})</option>
            ))}
          </select>
        </label>
        {fmt === 'R' && (
          <label className="space-y-1 block">
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--arch-muted)' }}>funct7</span>
            <select
              value={funct7}
              onChange={(e) => setFunct7(Number(e.target.value))}
              className="w-full px-2.5 py-2 rounded-lg border border-border bg-card font-mono text-sm text-foreground"
              aria-label="funct7"
            >
              <option value={0}>0000000 (ADD/SLL/SLT…)</option>
              <option value={32}>0100000 (SUB/SRA)</option>
            </select>
          </label>
        )}
        {(fmt === 'I' || fmt === 'S' || fmt === 'B') && (
          <label className="space-y-1 block">
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--arch-muted)' }}>
              immediate [{immMin}..{immMax}]
            </span>
            <input
              type="number"
              value={imm}
              min={immMin}
              max={immMax}
              step={fmt === 'B' ? 2 : 1}
              onChange={(e) => {
                const v = Number(e.target.value);
                setImm(Math.max(immMin, Math.min(immMax, Number.isFinite(v) ? v : 0)));
              }}
              className="w-full px-2.5 py-2 rounded-lg border border-border bg-card font-mono text-sm text-foreground"
              aria-label="Immediate value"
            />
          </label>
        )}
      </div>

      <div className="rounded-xl border p-4 space-y-3" style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)' }}>
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="font-mono text-2xl font-black" style={{ color: 'var(--arch-text)' }}>{toHex32(word)}</span>
          <span className="font-mono text-xs" style={{ color: 'var(--arch-muted)' }}>
            opcode = {fmt === 'R' ? '0x33 OP' : fmt === 'I' ? '0x13 OP-IMM (shown; loads use 0x03)' : fmt === 'S' ? '0x23 STORE' : '0x63 BRANCH'}
          </span>
        </div>
        <div className="flex flex-wrap gap-1 font-mono text-sm">
          {segments.map((seg, i) => (
            <span key={i} className="flex flex-col items-center gap-1">
              <span
                title={seg.label}
                className="px-1.5 py-1 rounded border font-bold text-white transition-transform duration-200 hover:-translate-y-0.5"
                style={{ backgroundColor: seg.color }}
              >
                {seg.text}
              </span>
              <span className="text-[9px] font-bold uppercase tracking-wide" style={{ color: seg.color }}>
                {seg.label}
              </span>
            </span>
          ))}
        </div>
        <p className="font-mono text-[11px] break-all" style={{ color: 'var(--arch-muted)' }}>{toBinary32(word)}</p>
      </div>

      <div className="rounded-xl border p-4 space-y-3" style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)' }}>
        <label className="space-y-1 block max-w-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--arch-muted)' }}>Decode a hex word</span>
          <input
            value={decodeHex}
            onChange={(e) => setDecodeHex(e.target.value)}
            className="w-full px-2.5 py-2 rounded-lg border border-border bg-card font-mono text-sm text-foreground"
            aria-label="Hex word to decode"
            spellCheck={false}
          />
        </label>
        {decoded ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
            {[
              ['opcode', `0x${decoded.opcode.toString(16).padStart(2, '0')}`],
              ['rd', `x${decoded.rd}`],
              ['funct3', decoded.funct3.toString(2).padStart(3, '0')],
              ['rs1', `x${decoded.rs1}`],
              ['rs2', `x${decoded.rs2}`],
              ['funct7', decoded.funct7.toString(2).padStart(7, '0')],
              ['immI', String(decoded.immI)],
              ['immS', String(decoded.immS)],
              ['immB', String(decoded.immB)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg border px-2.5 py-2" style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface-2)' }}>
                <div className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--arch-muted)' }}>{k}</div>
                <div className="font-bold" style={{ color: 'var(--arch-text)' }}>{v}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-rose-500">Enter a valid hex word (e.g. 0x007302B3).</p>
        )}
        <p className="text-[11px]" style={{ color: 'var(--arch-muted)' }}>
          Opcode lives at the low end (bits [6:0]) in every format — decode starts there. Load instructions use opcode 0x03 with the I-format layout.
        </p>
      </div>
    </div>
  );
}
