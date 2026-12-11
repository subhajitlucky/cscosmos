export type MemProblemDifficulty = 'Easy' | 'Medium' | 'Hard';
export type MemProblemType = 'mcq' | 'scenario';

export interface MemProblem {
  id: string;
  number: number;
  chapterId: string;
  title: string;
  difficulty: MemProblemDifficulty;
  type: MemProblemType;
  prompt: string;
  context?: string;
  options: string[];
  answer: number;
  explanation: string;
  hint: string;
}

export const memProblems: MemProblem[] = [
  // Chapter 1 — heap-anatomy
  {
    id: 'heap-growth-direction',
    number: 1,
    chapterId: 'heap-anatomy',
    title: 'Growth Direction',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'In the classic process layout, the heap and stack grow:',
    options: [
      'Both upward',
      'Heap up, stack down — toward each other in the middle',
      'Both downward',
      'Heap is fixed-size, stack grows up',
    ],
    answer: 1,
    explanation:
      'Heap starts above data/BSS and grows up (sbrk raises the break); stack grows down from the top. Their collision is the classic stack-overflow-into-heap crash.',
    hint: 'They race toward the mmap valley from opposite ends.',
  },
  {
    id: 'top-chunk-split',
    number: 2,
    chapterId: 'heap-anatomy',
    title: 'Carving the Top',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'Heap blocks in use: [A 10u][B 8u]. Top chunk is 46u. malloc(16u) with no fitting bin carves from top. Resulting top size?',
    context: 'Carve from the front of the top chunk; remainder stays top',
    options: ['46u', '30u', '16u', '62u'],
    answer: 1,
    explanation: '46 − 16 = 30 units remain in the top chunk after carving the allocation from its front.',
    hint: 'Top shrinks by exactly the allocation.',
  },
  {
    id: 'chunk-header-cost',
    number: 3,
    chapterId: 'heap-anatomy',
    title: 'Header Overhead',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'A program makes 1,000,000 allocations of 24 bytes. Headers alone (16 B/chunk) consume at least:',
    context: 'Every chunk carries a size+flags header before user bytes',
    options: ['0 MB — headers are free', '16 MB', '1.6 MB', '160 MB'],
    answer: 1,
    explanation:
      '1,000,000 × 16 B = 16 MB of pure header overhead, before rounding waste — the tax tiny allocations pay at scale.',
    hint: 'Multiply count × header size.',
  },
  // Chapter 2 — bins-taxonomy
  {
    id: 'route-24-bytes',
    number: 4,
    chapterId: 'bins-taxonomy',
    title: 'Route: 24 Bytes',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'glibc malloc(24) on a worker thread. Which path serves it first when the size class is cached?',
    context: 'tcache caps at 1032 B with per-class stacks of 7',
    options: ['mmap', 'largebins', 'tcache', 'sbrk growth'],
    answer: 2,
    explanation: '24 B is a tcache size class: a cached chunk pops lock-free in nanoseconds — the express drawer.',
    hint: 'Smallest request, fastest drawer.',
  },
  {
    id: 'route-2000-bytes',
    number: 5,
    chapterId: 'bins-taxonomy',
    title: 'Route: 2,000 Bytes',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'malloc(2000) — beyond tcache/fastbin range (≤1032 B), below mmap threshold. Served from:',
    options: ['tcache', 'fastbin', 'smallbin/largebin range (exact/best fit)', 'mmap'],
    answer: 2,
    explanation:
      '2000 B exceeds the fast paths: it takes the smallbin/largebin general bins (best-fit search among free blocks), splitting if needed.',
    hint: 'Past 1032 B you leave the express lanes.',
  },
  {
    id: 'tcache-capacity',
    number: 6,
    chapterId: 'bins-taxonomy',
    title: 'tcache Depth',
    difficulty: 'Medium',
    type: 'mcq',
    prompt: 'Each tcache size-class bin holds at most how many chunks (glibc default)?',
    options: ['1', '7', '64', 'Unbounded'],
    answer: 1,
    explanation:
      '7 per class — deeper piles overflow into fastbins/consolidation paths. It bounds per-thread cached memory while covering burst reuse.',
    hint: 'Small, fixed depth — think single digits.',
  },
  // Chapter 3 — fragmentation
  {
    id: 'external-frag-math',
    number: 7,
    chapterId: 'fragmentation',
    title: 'External Fragmentation Math',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'Free blocks are 10u, 20u, 30u. External fragmentation?',
    context: 'extFrag = 1 − largestFree/totalFree',
    options: ['50%', '33%', '66%', '17%'],
    answer: 0,
    explanation:
      'Total free 60u, largest 30u → 1 − 30/60 = 50%. A 35u request fails despite 60u being free.',
    hint: 'Largest ÷ total, subtracted from 1.',
  },
  {
    id: 'internal-waste-rounding',
    number: 8,
    chapterId: 'fragmentation',
    title: 'Internal Waste',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'malloc(40) lands in a 48-byte chunk (class rounding + header). Internal waste for this allocation?',
    context: 'waste = chunk size − requested user bytes',
    options: ['0 B', '8 B', '16 B', '40 B'],
    answer: 1,
    explanation:
      '48 − 40 = 8 bytes sit unused inside the live chunk — internal fragmentation, paid per chunk.',
    hint: 'Chunk minus request.',
  },
  {
    id: 'fifty-percent-rule',
    number: 9,
    chapterId: 'fragmentation',
    title: 'The Fifty-Percent Rule',
    difficulty: 'Medium',
    type: 'mcq',
    prompt: 'Knuth\u2019s fifty-percent rule estimates steady-state external fragmentation under first-fit random traffic at roughly:',
    options: ['5% of memory', '15% of memory', '50% of memory', 'It grows without bound'],
    answer: 2,
    explanation:
      'Equilibrium settles near 50% wastage of the allocation pool — segregated-fit allocators improve the constant, the phenomenon remains.',
    hint: 'The rule is named after its number.',
  },
  // Chapter 4 — split-coalesce
  {
    id: 'split-remainder-bin',
    number: 10,
    chapterId: 'split-coalesce',
    title: 'Remainder Re-Binning',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'A 64u free block satisfies a 24u request by splitting. The 40u remainder goes to:',
    options: [
      'tcache (always)',
      'The bin matching its new size (largebin range here)',
      'The OS',
      'It is discarded',
    ],
    answer: 1,
    explanation:
      'After carving 24u, the 40u remainder re-enters the free lists under its own size class — ready for the next fitting request.',
    hint: 'Remainders are re-filed by their new size.',
  },
  {
    id: 'coalesce-neighbours',
    number: 11,
    chapterId: 'split-coalesce',
    title: 'Triple Merge on Free',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'Layout: [free 10u][used 16u][free 20u]. Freeing the middle used block (general path) produces:',
    context: 'Boundary tags let the freed block merge with BOTH free neighbours in O(1)',
    options: [
      'Three separate blocks remain',
      'One free block of 46u',
      'Free 16u middle only',
      'Merge only with the left neighbour',
    ],
    answer: 1,
    explanation:
      '10 + 16 + 20 = 46u in one coalesced free block — prev-inuse/footer tags make both merges O(1).',
    hint: 'Add the three sizes; check both directions.',
  },
  {
    id: 'fastbin-no-coalesce',
    number: 12,
    chapterId: 'split-coalesce',
    title: 'The Barrier Blocks',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'A freed small block lands in a fastbin between two large free blocks. The large blocks cannot merge because:',
    options: [
      'The fastbin block is a coalescing barrier — fastbins never coalesce',
      'The kernel forbids it',
      'They are already merged in tcache',
      'Merging only happens at exit',
    ],
    answer: 0,
    explanation:
      'Fastbin/tcache residents keep their identity and block neighbour merging — the deliberate speed-for-fragmentation trade at the small end.',
    hint: 'Fast paths skip neighbour surgery by design.',
  },
  // Chapter 5 — mmap-threshold
  {
    id: 'mmap-default-threshold',
    number: 13,
    chapterId: 'mmap-threshold',
    title: 'Default Threshold',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'glibc\u2019s default mmap threshold on 64-bit systems is:',
    options: ['4 KB (one page)', '128 KB', '16 MB', '1 GB'],
    answer: 1,
    explanation:
      '128 KB: at/above it, allocations get dedicated anonymous mmaps; below it, heap bins serve them.',
    hint: 'One hundred twenty-eight kilobytes.',
  },
  {
    id: 'adaptive-threshold-effect',
    number: 14,
    chapterId: 'mmap-threshold',
    title: 'Adaptive Threshold Effect',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'A workload repeatedly allocates and frees 1 MB blocks. After the first free, glibc\u2019s dynamic threshold tends to:',
    options: [
      'Drop to 4 KB',
      'Rise toward 1 MB (≤32 MB cap), so later 1 MB requests use the heap bins',
      'Disable mmap entirely',
      'Stay at 128 KB forever',
    ],
    answer: 1,
    explanation:
      'Frees of mmap\u2019d chunks ratchet the dynamic threshold up to that size (cap 32 MB): repeat offenders graduate to heap service and stop paying syscalls.',
    hint: 'The allocator remembers what you freed.',
  },
  {
    id: 'mmap-free-path',
    number: 15,
    chapterId: 'mmap-threshold',
    title: 'Freeing an mmap Chunk',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'Freeing an mmap\u2019d allocation does what with the memory?',
    options: [
      'Returns it to a bin for reuse',
      'munmap: pages go straight back to the OS',
      'Coalesces it into the top chunk',
      'Marks it in tcache',
    ],
    answer: 1,
    explanation:
      'mmap chunks own their VMA: free is munmap and the pages return to the kernel immediately — no heap residue, no fragmentation legacy.',
    hint: 'Own mapping in, own mapping out.',
  },
  // Chapter 6 — arenas-threads
  {
    id: 'arena-contention-symptom',
    number: 16,
    chapterId: 'arenas-threads',
    title: 'Contention Symptom',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'A 32-thread service shows high sys CPU and futex waits inside malloc. The arenas diagnosis is:',
    options: [
      'Too much RAM',
      'All threads serialize on the main arena\u2019s lock — privatize heaps per thread',
      'The cache is too small',
      'Page faults dominate',
    ],
    answer: 1,
    explanation:
      'One lock + its bouncing cache line throttle everyone. Per-thread arenas remove the shared lock from almost every allocation.',
    hint: 'Profile says lock waits in malloc — privatize.',
  },
  {
    id: 'arena-fallback',
    number: 17,
    chapterId: 'arenas-threads',
    title: 'Arena Limit Fallback',
    difficulty: 'Medium',
    type: 'mcq',
    prompt: 'A new thread arrives but the arena limit (8×cores default) is reached. It allocates from:',
    options: ['A fresh arena anyway', 'Its own new mmap heap', 'The contended main arena', 'A failure (ENOMEM)'],
    answer: 2,
    explanation:
      'Overflow threads share the main arena and its lock — contention returns for them, bounding total arena memory by design.',
    hint: 'The original shared heap is the fallback of last resort.',
  },
  {
    id: 'arena-bloat-cause',
    number: 18,
    chapterId: 'arenas-threads',
    title: 'RSS Without a Leak',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'RSS is 2 GB but live data is 200 MB across 64 threads, no leak found. Most likely cause:',
    options: [
      'Kernel bug',
      'Per-arena retained free space (64 tops/bins holding freed memory hostage)',
      'Stack growth',
      'Page-cache accounting',
    ],
    answer: 1,
    explanation:
      'Each arena keeps its freed blocks (below trim thresholds) per-thread. 64 arenas × retained wilderness ≈ the phantom GBs — tune M_ARENA_MAX/trim or use jemalloc/mimalloc.',
    hint: 'Fragmentation is per-arena; retention multiplies by thread count.',
  },
];

export const memProblemById = new Map(memProblems.map((p) => [p.id, p]));

export function getMemProblem(id: string | undefined): MemProblem | undefined {
  return id ? memProblemById.get(id) : undefined;
}

export function getAdjacentMemProblems(id: string): {
  previous?: MemProblem;
  next?: MemProblem;
} {
  const index = memProblems.findIndex((p) => p.id === id);
  if (index < 0) return {};
  return {
    previous: index > 0 ? memProblems[index - 1] : undefined,
    next: index < memProblems.length - 1 ? memProblems[index + 1] : undefined,
  };
}
