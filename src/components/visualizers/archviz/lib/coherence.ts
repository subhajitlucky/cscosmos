// MESI cache-coherence stepper for a single shared cache line across two cores.
// Implements the classic snooping bus transactions: BusRd, BusRdX, BusUpgr.

export type MesiState = 'M' | 'E' | 'S' | 'I';

export interface CoherenceState {
  core0: MesiState;
  core1: MesiState;
  /** Memory data version: bumps when a dirty (M) copy is written back / invalidated. */
  memoryVersion: number;
}

export type CoherenceAction = { core: 0 | 1; op: 'read' | 'write' };

export interface CoherenceStep {
  state: CoherenceState;
  bus: string;
  note: string;
  hit: boolean;
}

export const INITIAL_COHERENCE: CoherenceState = { core0: 'I', core1: 'I', memoryVersion: 0 };

export function stepCoherence(state: CoherenceState, action: CoherenceAction): CoherenceStep {
  const mineKey = action.core === 0 ? 'core0' : 'core1';
  const otherKey = action.core === 0 ? 'core1' : 'core0';
  const mine = state[mineKey];
  const other = state[otherKey];
  const next: CoherenceState = { ...state };
  const setMine = (s: MesiState) => {
    if (action.core === 0) next.core0 = s;
    else next.core1 = s;
  };
  const setOther = (s: MesiState) => {
    if (action.core === 0) next.core1 = s;
    else next.core0 = s;
  };

  if (action.op === 'read') {
    if (mine !== 'I') {
      return { state: next, bus: '— (hit)', note: `Core${action.core} already holds the line in ${mine} — no bus traffic.`, hit: true };
    }
    if (other === 'M') {
      setOther('S');
      setMine('S');
      next.memoryVersion += 1; // dirty data written back to memory
      return {
        state: next,
        bus: 'BusRd',
        note: `Core${action.core} misses → BusRd; Core${1 - action.core} supplies dirty data and downgrades M→S (writeback, memory v${next.memoryVersion}). Both now Shared.`,
        hit: false,
      };
    }
    if (other === 'E') {
      setOther('S');
      setMine('S');
      return {
        state: next,
        bus: 'BusRd',
        note: `Core${action.core} misses → BusRd; the Exclusive copy is shared out (E→S). Both cores now hold clean Shared copies.`,
        hit: false,
      };
    }
    if (other === 'S') {
      setMine('S');
      return {
        state: next,
        bus: 'BusRd',
        note: `Core${action.core} misses → BusRd; another core already shares it, so this core joins as Shared (S). Memory stays current.`,
        hit: false,
      };
    }
    setMine('E');
    return {
      state: next,
      bus: 'BusRd',
      note: `Core${action.core} misses everywhere → BusRd; sole copy arrives Exclusive (E) — clean, but only this core has it.`,
      hit: false,
    };
  }

  // write
  if (mine === 'M') {
    next.memoryVersion += 1;
    return { state: next, bus: '— (hit, dirty)', note: `Core${action.core} writes its Modified copy locally — memory is stale until writeback (memory v${next.memoryVersion} on flush).`, hit: true };
  }
  if (mine === 'E') {
    setMine('M');
    next.memoryVersion += 1;
    return { state: next, bus: '— (silent upgrade)', note: `Exclusive→Modified silently: nobody else holds the line, so no bus transaction is needed.`, hit: true };
  }
  if (mine === 'S') {
    const hadOther = other !== 'I';
    setOther('I');
    setMine('M');
    next.memoryVersion += 1;
    return {
      state: next,
      bus: 'BusUpgr',
      note: hadOther
        ? `Core${action.core} wants to write a Shared line → BusRdX/BusUpgr invalidates Core${1 - action.core} (→I); this core becomes Modified.`
        : `Core${action.core} upgrades Shared→Modified (no other holders to invalidate).`,
      hit: false,
    };
  }
  // mine === 'I'
  const otherDirty = other === 'M';
  setOther('I');
  setMine('M');
  next.memoryVersion += 1;
  return {
    state: next,
    bus: 'BusRdX',
    note: otherDirty
      ? `Core${action.core} read-for-ownership: dirty data transfers from Core${1 - action.core} (writeback, memory v${next.memoryVersion}), other copy invalidated; writer is Modified.`
      : `Core${action.core} read-for-ownership (BusRdX): line fetched and invalidated elsewhere; writer becomes Modified.`,
    hit: false,
  };
}

export const MESI_META: Record<MesiState, { label: string; meaning: string; color: string }> = {
  M: { label: 'Modified', meaning: 'Dirty, exclusive owner — memory stale', color: 'rose' },
  E: { label: 'Exclusive', meaning: 'Clean, sole copy — memory current', color: 'sky' },
  S: { label: 'Shared', meaning: 'Clean, may be replicated — read-only', color: 'emerald' },
  I: { label: 'Invalid', meaning: 'No valid copy', color: 'zinc' },
};
