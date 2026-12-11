'use client';

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { bitsOf, fromBits, rippleAdd, toSigned } from '../../lib/boolean';

export function AdderLab() {
  const [width, setWidth] = useState<4 | 8>(4);
  const [aValue, setAValue] = useState(5);
  const [bValue, setBValue] = useState(3);
  const [stepIdx, setStepIdx] = useState(-1); // -1 = show all, else highlight step

  const result = useMemo(() => rippleAdd(aValue, bValue, width), [aValue, bValue, width]);
  const aBits = bitsOf(aValue, width);
  const bBits = bitsOf(bValue, width);
  const maxVal = 2 ** width - 1;

  const setBit = (which: 'a' | 'b', bit: number, value: boolean) => {
    if (which === 'a') {
      const bits = bitsOf(aValue, width);
      bits[bit] = value;
      setAValue(fromBits(bits));
    } else {
      const bits = bitsOf(bValue, width);
      bits[bit] = value;
      setBValue(fromBits(bits));
    }
    setStepIdx(-1);
  };

  const displayBits = (bits: boolean[]) =>
    [...bits].reverse().map((b, i) => ({ bit: width - 1 - i, on: b }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1.5">
          {([4, 8] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => {
                setWidth(w);
                setAValue(0);
                setBValue(0);
                setStepIdx(-1);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                width === w
                  ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-border text-muted-foreground hover:bg-muted/50'
              }`}
            >
              {w}-bit
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--dl-muted)' }}>
          A = {aValue}
          <input
            type="range"
            min={0}
            max={maxVal}
            value={aValue}
            onChange={(e) => {
              setAValue(Number(e.target.value));
              setStepIdx(-1);
            }}
            className="accent-amber-600 w-36"
            aria-label="Value A"
          />
        </label>
        <label className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--dl-muted)' }}>
          B = {bValue}
          <input
            type="range"
            min={0}
            max={maxVal}
            value={bValue}
            onChange={(e) => {
              setBValue(Number(e.target.value));
              setStepIdx(-1);
            }}
            className="accent-amber-600 w-36"
            aria-label="Value B"
          />
        </label>
        <button
          type="button"
          onClick={() => {
            setAValue(0);
            setBValue(0);
            setStepIdx(-1);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Clear
        </button>
      </div>

      <p className="text-xs" style={{ color: 'var(--dl-muted)' }}>
        Click any bit to flip it. Then step bit-by-bit from LSB (right) to MSB (left) and watch the carry ripple.
      </p>

      <div className="overflow-x-auto rounded-xl border p-4" style={{ borderColor: 'var(--dl-border)', backgroundColor: 'var(--dl-surface)' }}>
        <div className="min-w-[480px] space-y-2 font-mono text-sm">
          {/* Operand A */}
          <div className="flex items-center gap-2">
            <span className="w-16 text-right text-xs font-bold" style={{ color: 'var(--dl-muted)' }}>A = {aValue}</span>
            {displayBits(aBits).map(({ bit, on }) => (
              <BitCell key={`a${bit}`} on={on} active={stepIdx === bit} onClick={() => setBit('a', bit, !on)} label={`A bit ${bit}`} />
            ))}
          </div>
          {/* Operand B */}
          <div className="flex items-center gap-2">
            <span className="w-16 text-right text-xs font-bold" style={{ color: 'var(--dl-muted)' }}>B = {bValue}</span>
            {displayBits(bBits).map(({ bit, on }) => (
              <BitCell key={`b${bit}`} on={on} active={stepIdx === bit} onClick={() => setBit('b', bit, !on)} label={`B bit ${bit}`} />
            ))}
          </div>
          {/* Carry row */}
          <div className="flex items-center gap-2">
            <span className="w-16 text-right text-[11px] font-bold" style={{ color: 'var(--dl-muted)' }}>carry</span>
            {[...result.steps].reverse().map((s) => (
              <span
                key={`c${s.bit}`}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-md border text-xs font-bold transition-all ${
                  stepIdx === s.bit
                    ? 'border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-200 scale-110'
                    : s.carryOut
                      ? 'border-amber-500/60 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      : 'border-border text-muted-foreground'
                }`}
              >
                {s.carryOut ? '1' : '0'}
              </span>
            ))}
            <span className="text-[10px] font-mono" style={{ color: 'var(--dl-muted)' }}>← carry out of this bit</span>
          </div>
          {/* Sum row */}
          <div className="flex items-center gap-2 pt-1 border-t" style={{ borderColor: 'var(--dl-border)' }}>
            <span className="w-16 text-right text-xs font-bold" style={{ color: 'var(--dl-primary)' }}>
              Σ = {result.sum}
            </span>
            {displayBits(result.sumBits).map(({ bit, on }) => (
              <span
                key={`s${bit}`}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-md border text-sm font-bold transition-all ${
                  stepIdx === bit
                    ? 'border-amber-500 bg-amber-500 text-white scale-110'
                    : on
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-200'
                      : 'border-border text-muted-foreground'
                }`}
              >
                {on ? '1' : '0'}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={stepIdx <= -1}
            onClick={() => setStepIdx((v) => Math.max(-1, v - 1))}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
            aria-label="Previous bit"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="range"
            min={-1}
            max={width - 1}
            value={stepIdx}
            onChange={(e) => setStepIdx(Number(e.target.value))}
            className="flex-1 max-w-xs accent-amber-600"
            aria-label="Carry step"
          />
          <button
            type="button"
            disabled={stepIdx >= width - 1}
            onClick={() => setStepIdx((v) => Math.min(width - 1, v + 1))}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
            aria-label="Next bit"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs" style={{ color: 'var(--dl-muted)' }}>
            {stepIdx < 0
              ? 'all bits settled'
              : `bit ${stepIdx}: ${result.steps[stepIdx].a ? 1 : 0} + ${result.steps[stepIdx].b ? 1 : 0} + carry ${result.steps[stepIdx].carryIn ? 1 : 0} → sum ${result.steps[stepIdx].sum ? 1 : 0}, carry ${result.steps[stepIdx].carryOut ? 1 : 0}`}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 font-mono text-[11px]">
          <span className="px-2 py-1 rounded-full border" style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-muted)' }}>
            unsigned Σ = {result.sum}
          </span>
          <span className="px-2 py-1 rounded-full border" style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-muted)' }}>
            signed Σ = {result.sumSigned}
          </span>
          <span
            className={`px-2 py-1 rounded-full border font-bold ${
              result.carryOut ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300' : ''
            }`}
            style={result.carryOut ? undefined : { borderColor: 'var(--dl-border)', color: 'var(--dl-muted)' }}
          >
            carry-out = {result.carryOut ? '1' : '0'}
          </span>
          <span
            className={`px-2 py-1 rounded-full border font-bold ${
              result.overflow ? 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400' : ''
            }`}
            style={result.overflow ? undefined : { borderColor: 'var(--dl-border)', color: 'var(--dl-muted)' }}
          >
            signed overflow = {result.overflow ? 'YES' : 'no'}
          </span>
          <span className="px-2 py-1 rounded-full border" style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-muted)' }}>
            {aValue} + {bValue} = {aValue + bValue}
            {toSigned(aValue, width)} + {toSigned(bValue, width)} = {toSigned(aValue, width) + toSigned(bValue, width)} (signed)
          </span>
        </div>
      </div>
    </div>
  );
}

function BitCell({
  on,
  active,
  onClick,
  label,
}: {
  on: boolean;
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={on}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-md border font-mono text-sm font-bold transition-all ${
        active
          ? 'border-amber-500 bg-amber-500/20 scale-110 text-amber-700 dark:text-amber-200'
          : on
            ? 'border-amber-500/60 bg-amber-500/10 text-amber-700 dark:text-amber-200'
            : 'border-border text-muted-foreground hover:bg-muted/50'
      }`}
    >
      {on ? '1' : '0'}
    </button>
  );
}
