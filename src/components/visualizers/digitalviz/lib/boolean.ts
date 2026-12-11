// Pure digital-logic primitives: gates, adders, minimization, flip-flops, FSMs.
// Everything here is deterministic and unit-tested; UI labs are thin views over these.

export type GateType = 'AND' | 'OR' | 'NAND' | 'NOR' | 'XOR' | 'XNOR' | 'NOT' | 'BUF';

export const GATE_TYPES: GateType[] = ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR', 'NOT', 'BUF'];

export function evalGate(gate: GateType, inputs: boolean[]): boolean {
  if (inputs.length === 0) return false;
  if (gate === 'NOT') return !inputs[0];
  if (gate === 'BUF') return inputs[0];
  const all = inputs.every(Boolean);
  const any = inputs.some(Boolean);
  switch (gate) {
    case 'AND': return all;
    case 'NAND': return !all;
    case 'OR': return any;
    case 'NOR': return !any;
    case 'XOR': return inputs.filter(Boolean).length % 2 === 1;
    case 'XNOR': return inputs.filter(Boolean).length % 2 === 0;
    default: return false;
  }
}

export const GATE_SYMBOL: Record<GateType, string> = {
  AND: '∧',
  OR: '∨',
  NAND: '⊼',
  NOR: '⊽',
  XOR: '⊕',
  XNOR: '⊙',
  NOT: '¬',
  BUF: '▷',
};

export function halfAdder(a: boolean, b: boolean): { sum: boolean; carry: boolean } {
  return { sum: a !== b, carry: a && b };
}

export function fullAdder(a: boolean, b: boolean, cin: boolean): { sum: boolean; carry: boolean } {
  const sum = a !== b !== cin;
  const carry = (a && b) || (cin && (a !== b));
  return { sum, carry };
}

export interface RippleStep {
  bit: number;
  a: boolean;
  b: boolean;
  carryIn: boolean;
  sum: boolean;
  carryOut: boolean;
}

export interface RippleResult {
  /** Result bits, LSB-first (index 0 = least significant). */
  sumBits: boolean[];
  steps: RippleStep[];
  carryOut: boolean;
  /** Signed (two's complement) overflow for the given width. */
  overflow: boolean;
  sum: number;
  sumSigned: number;
}

export function bitsOf(value: number, width: number): boolean[] {
  const out: boolean[] = [];
  for (let i = 0; i < width; i += 1) out.push(((value >> i) & 1) === 1);
  return out;
}

export function fromBits(bits: boolean[]): number {
  return bits.reduce((acc, bit, i) => acc + (bit ? 2 ** i : 0), 0);
}

export function toSigned(value: number, width: number): number {
  const mod = 2 ** width;
  const unsigned = ((value % mod) + mod) % mod;
  return unsigned >= 2 ** (width - 1) ? unsigned - mod : unsigned;
}

export function rippleAdd(a: number, b: number, width: number): RippleResult {
  const aBits = bitsOf(a, width);
  const bBits = bitsOf(b, width);
  const steps: RippleStep[] = [];
  let carry = false;
  for (let i = 0; i < width; i += 1) {
    const { sum, carry: carryOut } = fullAdder(aBits[i], bBits[i], carry);
    steps.push({ bit: i, a: aBits[i], b: bBits[i], carryIn: carry, sum, carryOut });
    carry = carryOut;
  }
  const sumBits = steps.map((s) => s.sum);
  const sum = fromBits(sumBits);
  const signA = aBits[width - 1];
  const signB = bBits[width - 1];
  const signSum = sumBits[width - 1];
  const overflow = signA === signB && signSum !== signA;
  return { sumBits, steps, carryOut: carry, overflow, sum, sumSigned: toSigned(sum, width) };
}

// ---------------------------------------------------------------------------
// Quine–McCluskey minimization (SOP), exact cover via essential primes + greedy.
// Terms are represented as { bits, dash } bitmasks over numVars bits, where a 1 in
// `dash` marks an eliminated variable. Bit position (numVars-1-i) belongs to VAR_NAMES[i].
// ---------------------------------------------------------------------------

export const VAR_NAMES = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export interface ImplicantTerm {
  bits: number;
  dash: number;
}

function termKey(t: ImplicantTerm, numVars: number): string {
  let out = '';
  for (let i = 0; i < numVars; i += 1) {
    const bitPos = numVars - 1 - i;
    out += (t.dash & (1 << bitPos)) !== 0 ? '-' : ((t.bits >> bitPos) & 1).toString();
  }
  return out;
}

function popcount(n: number): number {
  let c = 0;
  let x = n;
  while (x) {
    c += x & 1;
    x >>= 1;
  }
  return c;
}

function covers(term: ImplicantTerm, minterm: number): boolean {
  return (minterm & ~term.dash) === (term.bits & ~term.dash);
}

export interface MinimizationResult {
  primes: ImplicantTerm[];
  cover: ImplicantTerm[];
  expression: string;
  /** For each covered minterm, index into cover to highlight groupings (K-map). */
  mintermToCoverIndex: Map<number, number>;
}

export function termToString(term: ImplicantTerm, numVars: number): string {
  const literals: string[] = [];
  for (let i = 0; i < numVars; i += 1) {
    const bitPos = numVars - 1 - i;
    if ((term.dash & (1 << bitPos)) !== 0) continue;
    const name = VAR_NAMES[i];
    literals.push(((term.bits >> bitPos) & 1) === 1 ? name : `¬${name}`);
  }
  return literals.length === 0 ? '1' : literals.join('·');
}

export function minimizeSOP(
  numVars: number,
  minterms: number[],
  dontCares: number[] = [],
): MinimizationResult {
  const ones = [...new Set(minterms)];
  if (ones.length === 0) {
    return { primes: [], cover: [], expression: '0', mintermToCoverIndex: new Map() };
  }
  const seedTerms: ImplicantTerm[] = [
    ...ones.map((m) => ({ bits: m, dash: 0 })),
    ...dontCares.map((m) => ({ bits: m, dash: 0 })),
  ];

  // Combine step: repeatedly merge terms differing in exactly one non-dash bit.
  let current = seedTerms;
  const primeSet = new Map<string, ImplicantTerm>();
  for (;;) {
    const used = new Set<number>();
    const nextByKey = new Map<string, ImplicantTerm>();
    for (let i = 0; i < current.length; i += 1) {
      for (let j = i + 1; j < current.length; j += 1) {
        const a = current[i];
        const b = current[j];
        if (a.dash !== b.dash) continue;
        const diff = a.bits ^ b.bits;
        if (diff !== 0 && (diff & (diff - 1)) === 0) {
          used.add(i);
          used.add(j);
          const merged: ImplicantTerm = { bits: a.bits & ~diff, dash: a.dash | diff };
          nextByKey.set(termKey(merged, numVars), merged);
        }
      }
    }
    current.forEach((t, idx) => {
      if (!used.has(idx)) primeSet.set(termKey(t, numVars), t);
    });
    if (nextByKey.size === 0) break;
    current = [...nextByKey.values()];
  }

  const primes = [...primeSet.values()];
  const coversOf = (p: ImplicantTerm) => ones.filter((m) => covers(p, m));

  // Essential primes: sole cover of some minterm.
  const cover: ImplicantTerm[] = [];
  const covered = new Set<number>();
  for (const m of ones) {
    const candidates = primes.filter((p) => covers(p, m));
    if (candidates.length === 1 && !cover.includes(candidates[0])) {
      cover.push(candidates[0]);
      for (const mm of coversOf(candidates[0])) covered.add(mm);
    }
  }

  // Greedy remainder: pick the prime covering the most uncovered minterms
  // (tie-break: fewer literals, then lexicographic term string for determinism).
  const remaining = primes.filter((p) => !cover.includes(p));
  while (covered.size < ones.length) {
    let best: ImplicantTerm | null = null;
    let bestGain = 0;
    for (const p of remaining) {
      if (cover.includes(p)) continue;
      const gain = coversOf(p).filter((m) => !covered.has(m)).length;
      if (gain === 0) continue;
      if (
        gain > bestGain ||
        (gain === bestGain &&
          best !== null &&
          popcount((~p.dash) & ((1 << numVars) - 1)) <
            popcount((~best.dash) & ((1 << numVars) - 1)))
      ) {
        best = p;
        bestGain = gain;
      }
    }
    if (!best) break;
    cover.push(best);
    for (const mm of coversOf(best)) covered.add(mm);
  }

  cover.sort((a, b) =>
    termToString(a, numVars).localeCompare(termToString(b, numVars)),
  );

  const mintermToCoverIndex = new Map<number, number>();
  ones.forEach((m) => {
    const idx = cover.findIndex((t) => covers(t, m));
    if (idx >= 0) mintermToCoverIndex.set(m, idx);
  });

  return {
    primes,
    cover,
    expression: cover.map((t) => termToString(t, numVars)).join(' + '),
    mintermToCoverIndex,
  };
}

// ---------------------------------------------------------------------------
// Sequential logic: latches and edge-triggered flip-flops as pure steppers.
// ---------------------------------------------------------------------------

export type LogicValue = boolean | 'X';

export interface SRLatchState {
  q: LogicValue;
}

/** Gated SR latch level behaviour; S=R=1 is the forbidden state → 'X'. */
export function stepSrLatch(state: SRLatchState, s: boolean, r: boolean): SRLatchState {
  if (s && r) return { q: 'X' };
  if (s) return { q: true };
  if (r) return { q: false };
  return state;
}

export function stepDFlipFlop(prevQ: boolean, d: boolean, risingEdge: boolean): boolean {
  return risingEdge ? d : prevQ;
}

export function stepJKFlipFlop(prevQ: boolean, j: boolean, k: boolean): boolean {
  if (j && k) return !prevQ;
  if (j) return true;
  if (k) return false;
  return prevQ;
}

export function stepTFlipFlop(prevQ: boolean, t: boolean): boolean {
  return t ? !prevQ : prevQ;
}

// ---------------------------------------------------------------------------
// Finite state machines.
// ---------------------------------------------------------------------------

export interface FsmDef {
  initial: string;
  transitions: Record<string, Record<string, string>>;
}

export function runFsm(def: FsmDef, inputs: string[]): { states: string[]; final: string } {
  const states = [def.initial];
  let current = def.initial;
  for (const input of inputs) {
    const next = def.transitions[current]?.[input];
    if (next === undefined) break;
    current = next;
    states.push(current);
  }
  return { states, final: current };
}

export const TRAFFIC_FSM: FsmDef = {
  initial: 'GREEN',
  transitions: {
    GREEN: { tick: 'YELLOW', ped: 'YELLOW' },
    YELLOW: { tick: 'RED' },
    RED: { tick: 'GREEN' },
  },
};

export const TRAFFIC_OUTPUTS: Record<string, { r: boolean; y: boolean; g: boolean; label: string }> = {
  GREEN: { r: false, y: false, g: true, label: 'GO' },
  YELLOW: { r: false, y: true, g: false, label: 'CAUTION' },
  RED: { r: true, y: false, g: false, label: 'STOP' },
};
