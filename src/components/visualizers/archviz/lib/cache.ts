// Set-associative cache simulator: address split (tag/index/offset), LRU replacement
// within each set, and AMAT helpers. Pure and deterministic for testing/teaching.

export interface CacheConfig {
  numSets: number;
  ways: number;
  blockSize: number;
}

export interface CacheAccess {
  address: number;
  blockNumber: number;
  setIndex: number;
  tag: number;
  offset: number;
  hit: boolean;
  evictedTag: number | null;
}

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  accesses: CacheAccess[];
  /** Final line tags per set, LRU→MRU order. */
  finalSets: number[][];
}

export function splitAddress(address: number, blockSize: number, numSets: number) {
  const blockNumber = Math.floor(address / blockSize);
  const offset = address % blockSize;
  const setIndex = ((blockNumber % numSets) + numSets) % numSets;
  const tag = Math.floor(blockNumber / numSets);
  return { blockNumber, setIndex, tag, offset };
}

export function simulateCache(addresses: number[], config: CacheConfig): CacheStats {
  const { numSets, ways, blockSize } = config;
  const sets: number[][] = Array.from({ length: numSets }, () => []); // tags, LRU→MRU
  const accesses: CacheAccess[] = [];
  let hits = 0;
  let misses = 0;

  for (const address of addresses) {
    const { blockNumber, setIndex, tag, offset } = splitAddress(address, blockSize, numSets);
    const set = sets[setIndex];
    const at = set.indexOf(tag);
    if (at >= 0) {
      hits += 1;
      set.splice(at, 1);
      set.push(tag); // MRU
      accesses.push({ address, blockNumber, setIndex, tag, offset, hit: true, evictedTag: null });
    } else {
      misses += 1;
      let evictedTag: number | null = null;
      if (set.length >= ways) {
        evictedTag = set.shift() ?? null;
      }
      set.push(tag);
      accesses.push({ address, blockNumber, setIndex, tag, offset, hit: false, evictedTag });
    }
  }

  return {
    hits,
    misses,
    hitRate: accesses.length === 0 ? 0 : hits / accesses.length,
    accesses,
    finalSets: sets,
  };
}

/** Average memory access time: AMAT = hitTime + missRate × missPenalty. */
export function amat(hitTimeNs: number, missPenaltyNs: number, missRate: number): number {
  return hitTimeNs + missRate * missPenaltyNs;
}

export interface TracePreset {
  id: string;
  label: string;
  addresses: number[];
  note: string;
}

function strideTrace(start: number, stride: number, count: number, blockSize: number): number[] {
  return Array.from({ length: count }, (_, i) => start + i * stride * blockSize + (i % blockSize));
}

export const CACHE_TRACES: TracePreset[] = [
  {
    id: 'loop',
    label: 'Array sweep (working set fits)',
    addresses: strideTrace(0, 1, 24, 16),
    note: 'Sequential sweep over 24 blocks — after warm-up every access hits if the cache holds ≥24 lines.',
  },
  {
    id: 'thrash',
    label: 'Cyclic thrash (working set exceeds cache)',
    addresses: Array.from({ length: 24 }, (_, i) => (i % 8) * 16 * 8 + i),
    note: 'Cycling 8 distant blocks through a tiny cache: LRU degenerates to all-miss (the classic pathology).',
  },
  {
    id: 'hotset',
    label: 'Hot set + cold tail',
    addresses: [
      0, 16, 32, 48, 0, 16, 32, 48, 0, 16, 32, 48, 4096, 8192, 0, 16, 32, 48, 12288, 0, 16,
    ],
    note: 'Most accesses hit a 4-block hot set; rare cold accesses arrive from far offsets.',
  },
];
