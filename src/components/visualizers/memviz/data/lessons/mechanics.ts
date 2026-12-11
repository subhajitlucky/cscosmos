import type { MemLesson } from './types';

export const fragmentationLesson: MemLesson = {
  chapterId: 'fragmentation',
  hook: 'A heap can be half empty and still unable to seat one more guest — that\u2019s fragmentation, measured.',
  plainEnglish:
    'Internal fragmentation wastes space inside chunks; external fragmentation leaves free bytes in pieces too small to use. The Heap Map lab plots both numbers live as you allocate and free.',
  objectives: [
    'Compute external fragmentation from a free-block list',
    'Separate internal waste (headers + rounding) from external scatter',
    'State the fifty-percent rule and what it predicts',
  ],
  sections: [
    {
      title: 'External fragmentation: free, but unusable',
      body:
        'External fragmentation is free memory existing in pieces too small for the next request. The metric that matters: largest free block ÷ total free. A heap with 40% free in shards of 1% is effectively full for any big allocation. The Heap Map\u2019s fragmentation chart plots exactly this ratio as you run allocation/free scripts.',
      code: `free blocks: [30u] [5u] [12u] [3u]   total free = 50u
largest free = 30u
external fragmentation = 1 − 30/50 = 40%
a 35u request FAILS despite 50u free`,
    },
    {
      title: 'Internal fragmentation: paid inside every chunk',
      body:
        'Internal waste is the gap between requested bytes and the chunk you actually get: size-class rounding + the 16-byte header. Small requests waste proportionally more (malloc(1) still burns a 32-byte chunk). It is the price of size classes and alignment — bounded, predictable, and dominated by your smallest allocation classes if you have millions of them.',
    },
    {
      title: 'The fifty-percent rule',
      body:
        'Knuth\u2019s classic estimate: under first-fit with random sizes, equilibrium settles near 50% external fragmentation — roughly a third of memory ends up unusable in steady state. Modern allocators (segregated bins, best-fit large classes, size-classed slabs) beat the constant but not the phenomenon. The lab\u2019s random-traffic view shows the ratio converging toward that territory as churn accumulates.',
    },
  ],
  keyTakeaways: [
    'External frag = 1 − largestFree/totalFree; it — not total free — decides if big allocations fit.',
    'Internal waste = headers + size-class rounding, paid per chunk.',
    'Random allocation/free churn converges toward ~50% external fragmentation (Knuth).',
  ],
  pitfalls: [
    'Reporting "we have 40% free memory" while 200 KB allocations OOM — free must be contiguous.',
    'Blaming the allocator for internal waste that is really your size-class distribution (millions of 24 B objects in 47 B classes).',
  ],
  focusPoints: [
    'Largest-free is the number that matters for placement',
    'Headers + rounding = internal waste floor',
    'Segregated bins mitigate, never abolish, fragmentation',
  ],
  quiz: [
    {
      question: 'Free blocks are 10u, 20u, 30u. External fragmentation?',
      options: ['50%', '33%', '66%', '0%'],
      answer: 0,
      explanation:
        'Total free 60u, largest 30u → 1 − 30/60 = 50%. A 35u request fails despite 60u free.',
    },
    {
      question: 'Internal fragmentation is best described as:',
      options: [
        'Free holes between chunks',
        'Wasted bytes inside allocated chunks (headers + rounding up)',
        'Kernel page-table overhead',
        'Stack growth into the heap',
      ],
      answer: 1,
      explanation:
        'Internal waste lives inside live chunks: the header plus unused tail after rounding the request up to its size class.',
    },
    {
      question: 'Knuth\u2019s fifty-percent rule predicts steady-state external fragmentation of roughly:',
      options: ['5%', '15%', '50%', '90%'],
      answer: 2,
      explanation:
        'Under first-fit random traffic, equilibrium waste approaches ~50% of the allocation pool — segregated-fit allocators improve the constant, not the law.',
    },
  ],
};

export const splitCoalesceLesson: MemLesson = {
  chapterId: 'split-coalesce',
  hook: 'Allocators do surgery with two moves: cut a big block down to size, stitch freed neighbours back together.',
  plainEnglish:
    'Splitting carves the exact allocation off a larger free block. Coalescing merges a freed block with free neighbours. Together they keep the heap\u2019s free space usable.',
  objectives: [
    'Walk a split: carve, remainder re-binned by size',
    'Walk coalescing with boundary tags (prev-inuse bit)',
    'Explain why tcache/fastbin blocks are excluded from coalescing',
  ],
  sections: [
    {
      title: 'Splitting: surgery with a remainder',
      body:
        'A larger free block satisfies a smaller request by splitting: front part becomes the allocation (size rounded to class), tail remainder returns to its bin by its new size class. Splits below a minimum remainder (e.g. remainder < minimum chunk) are skipped — the whole block is handed over, converting would-be remainder into internal waste instead.',
      code: `free block 64u ──alloc 24u──▶ [ALLOC 24u][free 40u → largebin]
free block 26u ──alloc 24u──▶ [ALLOC 26u]  (2u remainder: too small, handed over whole)`,
    },
    {
      title: 'Boundary tags make neighbour-merging O(1)',
      body:
        'Each chunk header stores its own size; glibc\u2019s prev-inuse bit in the NEXT chunk\u2019s header says whether the previous chunk is free — so freeing checks both neighbours in O(1) and merges instantly. The freed block\u2019s footer (last word) mirrors its size for backward merging. Without boundary tags, finding the previous block would require a heap scan; with them, coalescing is constant-time.',
      code: `before free:  [used 24u][free 16u][used 8u]
free the 24u → prev-inuse of next says "prev free-capable"
after:        [free 40u ────────][used 8u]   (merged, re-binned)`,
    },
    {
      title: 'The deliberate exceptions: tcache and fastbins',
      body:
        'Small freed blocks skip coalescing entirely: tcache and fastbins are LIFO exact-size lists where merging would cost more than it saves at their sizes and speeds. The trade is visible in the Heap Map: a checkerboard of tiny tcache/fastbin blocks fences off free regions, and general free space on either side cannot merge across them until those blocks leave the fast paths. Speed now, fragmentation later — chosen consciously by glibc\u2019s designers.',
    },
  ],
  keyTakeaways: [
    'Split: allocate the front, re-bin the remainder by its new size class.',
    'Boundary tags (size + prev-inuse bit) make coalescing O(1) both directions.',
    'tcache/fastbin blocks never coalesce — deliberate speed/fragmentation trade.',
  ],
  pitfalls: [
    'Expecting freed neighbours to merge through a fastbin block — they can\u2019t; fastbins are coalescing barriers.',
    'Splitting slivers: handing over a slightly-too-big block beats creating unusable 1-unit remainders (min-split rule).',
  ],
  focusPoints: [
    'prev-inuse bit: neighbour status without a heap walk',
    'Remainder re-binning by size class after every split',
    'Coalescing happens on free (general path), never in tcache/fastbins',
  ],
  quiz: [
    {
      question: 'A 64u free block satisfies a 24u request (split threshold is met). The result is:',
      options: [
        'Allocated 64u block',
        'Allocated 24u + free 40u remainder re-binned by size',
        'Two 32u blocks',
        'Request rejected (no exact fit)',
      ],
      answer: 1,
      explanation:
        'First-fit splits: the allocation takes 24u at the front; the 40u remainder returns to its size-class bin (largebin range).',
    },
    {
      question: 'How does free() know the PREVIOUS block is free, in O(1)?',
      options: [
        'It scans the heap from the start',
        'The prev-inuse bit in this chunk\u2019s header + the previous chunk\u2019s footer size',
        'A separate kernel table',
        'It doesn\u2019t — coalescing is backward-blind',
      ],
      answer: 1,
      explanation:
        'Boundary tags: the next chunk\u2019s prev-inuse bit and this chunk\u2019s trailing footer disclose neighbour size/status instantly.',
    },
    {
      question: 'A freed 24 B block sits between two large free blocks in tcache. It will:',
      options: [
        'Coalesce all three immediately',
        'Stay unmerged in tcache (fast path) — the neighbours cannot merge across it',
        'Be returned to the OS',
        'Force a heap compaction',
      ],
      answer: 1,
      explanation:
        'tcache/fastbin residents are coalescing barriers: they leave the fast path only via reallocation or tcache drain (on free of full bins / thread exit).',
    },
  ],
};
