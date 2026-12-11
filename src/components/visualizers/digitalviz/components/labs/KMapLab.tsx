'use client';

import React, { useMemo, useState } from 'react';
import { Eraser, Sparkles } from 'lucide-react';
import { minimizeSOP, VAR_NAMES } from '../../lib/boolean';

type CellVal = 0 | 1 | 'X';

const PALETTE = ['#f59e0b', '#0ea5e9', '#22c55e', '#a855f7', '#ec4899', '#14b8a6', '#f97316', '#6366f1'];
const GRAY2 = [0, 1, 3, 2]; // 00, 01, 11, 10

function layoutFor(numVars: number): { rows: number[]; cols: number[]; rowBits: number; colBits: number } {
  if (numVars === 2) return { rows: [0, 1], cols: [0, 1], rowBits: 1, colBits: 1 };
  if (numVars === 3) return { rows: [0, 1], cols: GRAY2, rowBits: 1, colBits: 2 };
  return { rows: GRAY2, cols: GRAY2, rowBits: 2, colBits: 2 };
}

function bitsLabel(value: number, bits: number): string {
  return value.toString(2).padStart(Math.max(1, bits), '0');
}

export function KMapLab() {
  const [numVars, setNumVars] = useState<2 | 3 | 4>(3);
  const [cells, setCells] = useState<Map<number, CellVal>>(new Map());

  const layout = layoutFor(numVars);

  const result = useMemo(() => {
    const ones: number[] = [];
    const dcs: number[] = [];
    for (const [m, v] of cells) {
      if (v === 1) ones.push(m);
      else if (v === 'X') dcs.push(m);
    }
    return minimizeSOP(numVars, ones, dcs);
  }, [cells, numVars]);

  const cycleCell = (minterm: number) => {
    setCells((prev) => {
      const next = new Map(prev);
      const cur = next.get(minterm) ?? 0;
      if (cur === 0) next.set(minterm, 1);
      else if (cur === 1) next.set(minterm, 'X');
      else next.delete(minterm);
      return next;
    });
  };

  const applyPreset = (preset: 'majority' | 'notc' | 'xor2') => {
    const next = new Map<number, CellVal>();
    if (preset === 'majority') {
      // F = Σm(3,5,6,7) over A,B,C — at least two 1s
      if (numVars !== 3) setNumVars(3);
      for (const m of [3, 5, 6, 7]) next.set(m, 1);
    } else if (preset === 'notc') {
      if (numVars !== 3) setNumVars(3);
      for (const m of [0, 2, 4, 6]) next.set(m, 1);
    } else {
      if (numVars !== 2) setNumVars(2);
      next.set(1, 1);
      next.set(2, 1);
    }
    setCells(next);
  };

  const mintermFor = (row: number, col: number) => row * 2 ** layout.colBits + col;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {[2, 3, 4].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => {
              setNumVars(n as 2 | 3 | 4);
              setCells(new Map());
            }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
              numVars === n
                ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-border text-muted-foreground hover:bg-muted/50'
            }`}
          >
            {n} variables
          </button>
        ))}
        <span className="text-[11px] text-muted-foreground mx-1">presets:</span>
        <button type="button" onClick={() => applyPreset('majority')} className="px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors">
          Majority (Σm 3,5,6,7)
        </button>
        <button type="button" onClick={() => applyPreset('notc')} className="px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors">
          ¬C (Σm 0,2,4,6)
        </button>
        <button type="button" onClick={() => applyPreset('xor2')} className="px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors">
          XOR (2-var)
        </button>
        <button
          type="button"
          onClick={() => setCells(new Map())}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors ml-auto"
        >
          <Eraser className="w-3.5 h-3.5" /> Clear
        </button>
      </div>

      <p className="text-xs" style={{ color: 'var(--dl-muted)' }}>
        Click a cell to cycle 0 → 1 → don&apos;t-care (×) → 0. Adjacent cells differ by one variable (Gray order) —
        the minimal SOP below is computed by Quine–McCluskey, and colours show each prime implicant&apos;s group.
      </p>

      <div className="grid gap-4 lg:grid-cols-[auto_1fr]">
        <div className="overflow-x-auto rounded-xl border p-4 w-fit" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}>
          <table className="border-collapse font-mono text-sm">
            <thead>
              <tr>
                <th className="p-1.5 text-[10px] font-bold" style={{ color: 'var(--dl-muted)' }}>
                  {VAR_NAMES.slice(0, layout.rowBits).join('')} \\ {VAR_NAMES.slice(layout.rowBits, numVars).join('')}
                </th>
                {layout.cols.map((c) => (
                  <th key={c} className="p-1.5 text-[11px]" style={{ color: 'var(--dl-muted)' }}>
                    {bitsLabel(c, layout.colBits)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {layout.rows.map((r) => (
                <tr key={r}>
                  <th className="p-1.5 text-[11px] text-right" style={{ color: 'var(--dl-muted)' }}>
                    {bitsLabel(r, layout.rowBits)}
                  </th>
                  {layout.cols.map((c) => {
                    const minterm = mintermFor(r, c);
                    const val = cells.get(minterm) ?? 0;
                    const coverIdx = result.mintermToCoverIndex.get(minterm);
                    const color = coverIdx !== undefined ? PALETTE[coverIdx % PALETTE.length] : undefined;
                    return (
                      <td key={c} className="p-1">
                        <button
                          type="button"
                          onClick={() => cycleCell(minterm)}
                          aria-label={`minterm ${minterm}, value ${val}`}
                          className="h-12 w-12 sm:h-14 sm:w-14 rounded-lg border-2 font-mono text-base font-bold transition-all duration-200 hover:scale-105 active:scale-95"
                          style={
                            val === 1
                              ? {
                                  borderColor: color ?? 'var(--dl-primary)',
                                  backgroundColor: color ? `${color}33` : 'var(--dl-primary-soft)',
                                  color: 'var(--dl-text)',
                                }
                              : val === 'X'
                                ? {
                                    borderColor: 'var(--dl-border-strong)',
                                    backgroundColor: 'var(--dl-surface-2)',
                                    color: 'var(--dl-muted)',
                                  }
                                : { borderColor: 'var(--dl-border)', color: 'var(--dl-muted)' }
                          }
                        >
                          {val === 1 ? '1' : val === 'X' ? '×' : '0'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-xl border p-4 space-y-3 h-fit" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--dl-muted)' }}>
            <Sparkles className="w-4 h-4 text-amber-500" /> Minimal SOP (Quine–McCluskey)
          </div>
          <div className="font-mono text-lg sm:text-xl font-bold break-all" style={{ color: 'var(--dl-text)' }}>
            F = {result.expression}
          </div>
          <div className="space-y-1.5">
            {result.cover.map((term, i) => (
              <div key={i} className="flex items-center gap-2 font-mono text-xs">
                <span className="h-3 w-3 rounded-sm border shrink-0" style={{ backgroundColor: `${PALETTE[i % PALETTE.length]}55`, borderColor: PALETTE[i % PALETTE.length] }} />
                <span style={{ color: 'var(--dl-text)' }}>term {i + 1}: covers {[...result.mintermToCoverIndex.entries()].filter(([, ci]) => ci === i).map(([m]) => m).join(', ') || '—'}</span>
              </div>
            ))}
            {result.cover.length === 0 && (
              <p className="text-xs" style={{ color: 'var(--dl-muted)' }}>No 1s yet — click cells to set minterms.</p>
            )}
          </div>
          <p className="text-[11px]" style={{ color: 'var(--dl-muted)' }}>
            {result.primes.length} prime implicant(s) found · {result.cover.length} in the minimal cover.
            Wraparound edges count as adjacent — try grouping across the border.
          </p>
        </div>
      </div>
    </div>
  );
}
