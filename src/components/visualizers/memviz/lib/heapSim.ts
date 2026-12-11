// Simplified glibc-inspired heap allocator simulation for teaching.
// Scale: 1 unit = 16 bytes, main heap = 64 units (1 KB toy heap).
// Real glibc defaults referenced: tcache (≤1032 B, 7/bin), fastbins (≤1032 B on 64-bit,
// no coalescing), smallbins/largebins, mmap threshold 128 KB default — scaled down
// here (MMAP_THRESHOLD_UNITS) so the whole story fits one screen.

export const UNIT_BYTES = 16;
export const HEAP_CAPACITY_UNITS = 64;
export const MMAP_THRESHOLD_UNITS = 32; // sim scale (real default: 128 KB)
export const TCACHE_MAX_UNITS = 8; // sim scale (real: 1032 bytes)
export const TCACHE_PER_BIN = 7;

export type BinLabel = 'tcache' | 'fastbin' | 'smallbin' | 'largebins' | 'top' | null;

export interface SimBlock {
  /** Allocation label for used blocks; null for free blocks. */
  id: string | null;
  start: number; // unit offset
  size: number; // units
  requested: number; // units the program asked for (internal waste = size - requested)
  free: boolean;
  bin: BinLabel;
}

export interface MmapRegion {
  label: string;
  size: number; // units
}

export interface HeapSnapshot {
  blocks: SimBlock[];
  mmapRegions: MmapRegion[];
  tcacheCounts: Record<number, number>;
  metrics: {
    usedUnits: number;
    freeUnits: number;
    externalFrag: number; // 0..1 = 1 - largestFree/totalFree
    internalWasteUnits: number;
    largestFree: number;
  };
}

export type AllocPath = 'tcache' | 'fastbin' | 'smallbins' | 'largebins' | 'top' | 'mmap';

export function sizeClassOf(units: number): Exclude<BinLabel, 'tcache' | 'top'> {
  if (units <= TCACHE_MAX_UNITS) return 'fastbin';
  if (units <= 32) return 'smallbin';
  return 'largebins';
}

/** Which path a request of this size typically takes (ignoring cache occupancy). */
export function routeForSize(units: number): AllocPath {
  if (units >= MMAP_THRESHOLD_UNITS) return 'mmap';
  if (units <= TCACHE_MAX_UNITS) return 'tcache';
  if (units <= 32) return 'smallbins';
  return 'largebins';
}

export class HeapSim {
  private blocks: SimBlock[] = [];
  private mmapRegions: MmapRegion[] = [];
  private tcacheCounts = new Map<number, number>();
  private counter = 0;
  readonly log: string[] = [];

  constructor() {
    this.blocks = [{ id: null, start: 0, size: HEAP_CAPACITY_UNITS, requested: 0, free: true, bin: 'top' }];
  }

  private blockIndexAt(start: number): number {
    return this.blocks.findIndex((b) => b.start === start);
  }

  /** Allocate `units` units; returns the path taken. */
  alloc(units: number, label?: string): AllocPath {
    this.counter += 1;
    const id = label ?? `alloc-${this.counter}`;
    const need = Math.max(1, Math.ceil(units));

    // mmap route for large requests
    if (need >= MMAP_THRESHOLD_UNITS) {
      this.mmapRegions.push({ label: id, size: need });
      this.log.push(`alloc ${need}u → mmap (≥ ${MMAP_THRESHOLD_UNITS}u threshold, syscall-backed region)`);
      return 'mmap';
    }

    // 1) tcache: exact size class, up to 7 cached
    if (need <= TCACHE_MAX_UNITS && (this.tcacheCounts.get(need) ?? 0) > 0) {
      const idx = this.blocks.findIndex((b) => b.free && b.bin === 'tcache' && b.size === need);
      if (idx >= 0) {
        const blk = this.blocks[idx];
        blk.free = false;
        blk.id = id;
        blk.requested = need;
        blk.bin = null;
        this.tcacheCounts.set(need, (this.tcacheCounts.get(need) ?? 1) - 1);
        this.log.push(`alloc ${need}u → tcache hit (per-size-class cache, no locks)`);
        return 'tcache';
      }
    }

    // 2) fastbin: exact size class fit
    if (need <= TCACHE_MAX_UNITS) {
      const idx = this.blocks.findIndex((b) => b.free && b.bin === 'fastbin' && b.size === need);
      if (idx >= 0) {
        const blk = this.blocks[idx];
        blk.free = false;
        blk.id = id;
        blk.requested = need;
        blk.bin = null;
        this.log.push(`alloc ${need}u → fastbin reuse (exact size class)`);
        return 'fastbin';
      }
    }

    // 3) general free-block search: first fit among non-tcache/fastbin free blocks
    for (let i = 0; i < this.blocks.length; i += 1) {
      const blk = this.blocks[i];
      if (!blk.free || blk.bin === 'tcache' || blk.bin === 'fastbin') continue;
      if (blk.size < need) continue;
      const wasTop = blk.bin === 'top';
      const path: AllocPath = wasTop ? 'top' : sizeClassOf(blk.size) === 'smallbin' ? 'smallbins' : 'largebins';
      if (blk.size > need) {
        const remainder: SimBlock = {
          id: null,
          start: blk.start + need,
          size: blk.size - need,
          requested: 0,
          free: true,
          bin: wasTop ? 'top' : sizeClassOf(blk.size - need),
        };
        blk.size = need;
        blk.free = false;
        blk.id = id;
        blk.requested = need;
        blk.bin = null;
        this.blocks.splice(i + 1, 0, remainder);
      } else {
        blk.free = false;
        blk.id = id;
        blk.requested = need;
        blk.bin = null;
      }
      this.log.push(
        wasTop
          ? `alloc ${need}u → split top chunk (wilderness)`
          : `alloc ${need}u → ${path} fit in free block at ${blk.start}`,
      );
      return path;
    }

    this.log.push(`alloc ${need}u → FAILED (heap exhausted in this simulation)`);
    return 'top';
  }

  /** Free the used block at `start` (unit offset). Returns a human-readable outcome. */
  freeBlockAt(start: number): string {
    const idx = this.blockIndexAt(start);
    if (idx < 0) return `no block starts at unit ${start}`;
    const blk = this.blocks[idx];
    if (blk.free) return `"${blk.id ?? 'free block'}" at ${start} is already free`;

    const label = blk.id ?? `block@${start}`;
    blk.free = true;
    blk.id = null;

    if (blk.size <= TCACHE_MAX_UNITS && (this.tcacheCounts.get(blk.size) ?? 0) < TCACHE_PER_BIN) {
      blk.bin = 'tcache';
      this.tcacheCounts.set(blk.size, (this.tcacheCounts.get(blk.size) ?? 0) + 1);
      this.log.push(`free ${label} (${blk.size}u) → tcache[${blk.size}u] (fast path, no coalescing)`);
      return `→ tcache`;
    }
    if (blk.size <= TCACHE_MAX_UNITS) {
      blk.bin = 'fastbin';
      this.log.push(`free ${label} (${blk.size}u) → fastbin[${blk.size}u] (tcache full; no coalescing)`);
      return `→ fastbin`;
    }

    // General path: coalesce with free neighbours (fastbin/tcache blocks are barriers)
    let merged = blk;
    let mergedIdx = idx;
    const canCoalesce = (b: SimBlock) => b.free && b.bin !== 'tcache' && b.bin !== 'fastbin';
    if (mergedIdx + 1 < this.blocks.length && canCoalesce(this.blocks[mergedIdx + 1])) {
      const nextBlock = this.blocks[mergedIdx + 1];
      merged.size += nextBlock.size;
      this.blocks.splice(mergedIdx + 1, 1);
    }
    if (mergedIdx > 0 && canCoalesce(this.blocks[mergedIdx - 1])) {
      const prev = this.blocks[mergedIdx - 1];
      prev.size += merged.size;
      this.blocks.splice(mergedIdx, 1);
      merged = prev;
      mergedIdx -= 1;
    }
    const touchesEnd = merged.start + merged.size >= HEAP_CAPACITY_UNITS;
    merged.bin = touchesEnd ? 'top' : sizeClassOf(merged.size);
    merged.requested = 0;
    this.log.push(
      `free ${label} → coalesced into ${merged.bin} block (${merged.size}u @ ${merged.start})`,
    );
    return `→ coalesced (${merged.bin})`;
  }

  /** Free by allocation label (first match). */
  freeByLabel(label: string): string {
    const blk = this.blocks.find((b) => !b.free && b.id === label);
    if (!blk) return `no live allocation named ${label}`;
    return this.freeBlockAt(blk.start);
  }

  snapshot(): HeapSnapshot {
    const usedUnits = this.blocks
      .filter((b) => !b.free)
      .reduce((n, b) => n + b.size, 0);
    const freeBlocks = this.blocks.filter((b) => b.free);
    const freeUnits = freeBlocks.reduce((n, b) => n + b.size, 0);
    const largestFree = freeBlocks.reduce((n, b) => Math.max(n, b.size), 0);
    const externalFrag = freeUnits === 0 ? 0 : 1 - largestFree / freeUnits;
    const internalWasteUnits = this.blocks
      .filter((b) => !b.free)
      .reduce((n, b) => n + Math.max(0, b.size - b.requested), 0);
    return {
      blocks: this.blocks.map((b) => ({ ...b })),
      mmapRegions: [...this.mmapRegions],
      tcacheCounts: Object.fromEntries(this.tcacheCounts),
      metrics: { usedUnits, freeUnits, externalFrag, internalWasteUnits, largestFree },
    };
  }
}

export function usedMemoryOf(snap: HeapSnapshot): number {
  return snap.blocks.filter((b) => !b.free).reduce((n, b) => n + b.size, 0);
}
