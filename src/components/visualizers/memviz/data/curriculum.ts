export type MemLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type MemCategory =
  | 'Foundations'
  | 'Mechanics'
  | 'Growth & Policy';

export interface MemChapter {
  id: string;
  number: number;
  title: string;
  category: MemCategory;
  difficulty: MemLevel;
  estimatedMinutes: number;
  summary: string;
  concepts: string[];
  prerequisites: string[];
  visualizerKey?: 'heapmap' | 'path' | 'threshold';
}

export const memCategories: readonly (MemCategory | 'All')[] = [
  'All',
  'Foundations',
  'Mechanics',
  'Growth & Policy',
] as const;

export const memChapters: MemChapter[] = [
  {
    id: 'heap-anatomy',
    number: 1,
    title: 'Anatomy of the Heap',
    category: 'Foundations',
    difficulty: 'Beginner',
    estimatedMinutes: 10,
    summary:
      'The process address space as a living map: text, data, heap growing up, mmap valley, stack growing down — and the wilderness (top chunk) every allocation carves from.',
    concepts: [
      'Address-space layout: code, data, heap, mmap valley, stack',
      'Top chunk (wilderness): the unallocated tail allocators carve from',
      'sbrk growth vs mmap for the main heap',
      'malloc header: size + flags every chunk carries',
    ],
    prerequisites: ['c-programming'],
    visualizerKey: 'heapmap',
  },
  {
    id: 'bins-taxonomy',
    number: 2,
    title: 'Bins: tcache → Fastbins → Smallbins → Largebins',
    category: 'Foundations',
    difficulty: 'Intermediate',
    estimatedMinutes: 12,
    summary:
      'The allocator\u2019s speed ladder: per-thread tcache by size class, lock-free fastbins, exact-fit smallbins, best-fit largebins — each request walks the ladder until it finds a home.',
    concepts: [
      'tcache: per-thread, per-size-class stacks (≤1032 B, 7 deep)',
      'Fastbins: singly-linked free lists by exact size, no coalescing',
      'Smallbins (exact) and largebins (best-fit search)',
      'Routing order and why the first hit wins',
    ],
    prerequisites: ['heap-anatomy'],
    visualizerKey: 'path',
  },
  {
    id: 'fragmentation',
    number: 3,
    title: 'Fragmentation: Internal, External & the 50% Rule',
    category: 'Mechanics',
    difficulty: 'Intermediate',
    estimatedMinutes: 13,
    summary:
      'Why heaps waste space two ways — inside chunks (internal) and between them (external) — measured live as allocation/free sequences carve the heap apart.',
    concepts: [
      'Internal fragmentation: chunk rounding + header overhead',
      'External fragmentation: free bytes no single allocation can use',
      'The fifty-percent rule of thumb for dynamic storage',
      'Measuring fragmentation: largest-free vs total-free',
    ],
    prerequisites: ['heap-anatomy'],
    visualizerKey: 'heapmap',
  },
  {
    id: 'split-coalesce',
    number: 4,
    title: 'Split & Coalesce: Surgery on Free Space',
    category: 'Mechanics',
    difficulty: 'Intermediate',
    estimatedMinutes: 11,
    summary:
      'Allocations split oversized free blocks; frees merge with free neighbours — boundary tags make both O(1) — and fastbins deliberately skip coalescing to stay fast.',
    concepts: [
      'Splitting: carve needed size, remainder returns to its bin',
      'Coalescing with physical neighbours via boundary tags',
      'Why fastbins/tcache refuse to coalesce (speed over tidiness)',
      'Splitting thresholds: when the remainder is too small to bother',
    ],
    prerequisites: ['bins-taxonomy', 'fragmentation'],
    visualizerKey: 'heapmap',
  },
  {
    id: 'mmap-threshold',
    number: 5,
    title: 'The mmap Threshold: When the Heap Ends',
    category: 'Growth & Policy',
    difficulty: 'Advanced',
    estimatedMinutes: 12,
    summary:
      'Allocations past the mmap threshold (128 KB default) bypass the heap entirely — own anonymous mapping, freed back to the OS — while the dynamic threshold adapts between there and 32 MB.',
    concepts: [
      'Default 128 KB mmap threshold and glibc\u2019s adaptive raising (to 32 MB)',
      'mmap\u2019d chunks: dedicated VMA per allocation, munmap on free',
      'Why huge allocations mmap: no fragmentation pressure, no copy on free',
      'trim_threshold: returning the top of heap to the OS',
    ],
    prerequisites: ['heap-anatomy', 'bins-taxonomy'],
    visualizerKey: 'threshold',
  },
  {
    id: 'arenas-threads',
    number: 6,
    title: 'Arenas: One Heap per Thread (Almost)',
    category: 'Growth & Policy',
    difficulty: 'Advanced',
    estimatedMinutes: 13,
    summary:
      'glibc arenas give threads private heaps to kill lock contention — 64 MB mmap\u2019d arenas, a contended main arena otherwise, and the memory-bloat trade-off every server operator meets.',
    concepts: [
      'Arena = independent heap with its own bins and lock',
      'Main arena (sbrk-grown) vs mmap\u2019d thread arenas',
      'Arena count limits (8×cores default cap) and contention tuning',
      'The bloat trade: per-thread arenas retain freed memory per arena',
    ],
    prerequisites: ['mmap-threshold'],
    visualizerKey: 'threshold',
  },
];

export const memChapterById = new Map(memChapters.map((c) => [c.id, c]));

export function getMemChapter(id: string | undefined): MemChapter | undefined {
  return id ? memChapterById.get(id) : undefined;
}

export function getAdjacentMemChapters(id: string): {
  previous?: MemChapter;
  next?: MemChapter;
} {
  const index = memChapters.findIndex((c) => c.id === id);
  if (index < 0) return {};
  return {
    previous: index > 0 ? memChapters[index - 1] : undefined,
    next: index < memChapters.length - 1 ? memChapters[index + 1] : undefined,
  };
}
