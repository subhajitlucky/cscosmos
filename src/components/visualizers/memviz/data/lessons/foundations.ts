import type { MemLesson } from './types';

export const heapAnatomyLesson: MemLesson = {
  chapterId: 'heap-anatomy',
  hook: 'The heap is a wilderness with a fence that only grows — every allocation is a claim staked at its edge.',
  plainEnglish:
    'Your program\u2019s RAM is a map: code at the bottom, stack growing down, malloc\u2019s heap growing up, and a valley of mmap regions between them. Open the Heap Map lab and watch the frontier move.',
  objectives: [
    'Sketch the process address-space map and what grows where',
    'Explain the top chunk (wilderness) as the heap\u2019s unclaimed tail',
    'Name the per-chunk header every allocation carries',
  ],
  sections: [
    {
      title: 'The map: two growths racing toward the middle',
      body:
        'Text and static data sit low. The heap (brk/sbrk region) grows UP from its break point; the stack grows DOWN from the top; the wide middle valley is mmap territory — shared libraries, big allocations, thread stacks. Stack overflow and heap growth collide in the middle: that collision is the out-of-memory crash you\u2019ve seen. The Heap Map lab below is this picture, alive.',
      code: `low addresses
  text / rodata      (code, constants)
  data / bss         (globals)
  heap  ──▶ grows up   [███░░░░░░░░░░░]  ← top chunk at the frontier
  mmap valley          (libraries, big allocs)
  stack ◀── grows down (locals, calls)
high addresses`,
    },
    {
      title: 'The top chunk: wilderness every allocator carves from',
      body:
        'The free tail of the main heap is a single free chunk called the top (wilderness). When no bin can satisfy a request, malloc splits the top: your block comes off the front, the remainder stays top. When the top is too small, the allocator asks the kernel to move the break (sbrk/morecore) — heap growth is that syscall, amortized. Watch the top shrink in the lab with every fresh allocation.',
      code: `heap: [A used][B used][C free][TOP free ──────────▶]
alloc(16u) → carve from TOP: [A][B][C][D used][TOP ──────▶]`,
    },
    {
      title: 'Every chunk carries its own map legend',
      body:
        'Each allocation is preceded by a small header (size + flags, 16 bytes on 64-bit glibc): the size field makes free-list traversal and coalescing possible without a separate registry, and flag bits mark prev-inuse for boundary-tag merging. You pay this header on every malloc — it is why malloc(24) consumes a 32-byte chunk minimum, and part of internal fragmentation\u2019s arithmetic in the fragmentation lesson.',
    },
  ],
  keyTakeaways: [
    'Heap grows up from the break; stack grows down; mmap valley lives between.',
    'The top chunk is the only guaranteed-supply source — splitting it is the allocation of last resort.',
    'Every chunk pays a header (size + flags) before your bytes start.',
  ],
  pitfalls: [
    'Assuming the heap is a separate segment with a fixed size — it expands toward the stack until they collide.',
    'Forgetting per-chunk header overhead when estimating how much data "fits": 1M tiny allocations pay 16 MB of headers alone.',
  ],
  focusPoints: [
    'brk/sbrk moves the frontier; mmap creates islands',
    'Top chunk = wilderness at the heap\u2019s growing edge',
    'Header bits (size, prev-inuse) are the allocator\u2019s bookkeeping',
  ],
  quiz: [
    {
      question: 'In the classic process layout, the heap grows:',
      options: ['Downward from high addresses', 'Upward from the data segment', 'Only via mmap', 'It never grows after exec'],
      answer: 1,
      explanation: 'The heap sits above data/BSS and grows up (sbrk moves the break higher); the stack grows down toward it.',
    },
    {
      question: 'What is the "top chunk"?',
      options: [
        'The highest-priority bin',
        'The free wilderness tail at the heap\u2019s growing frontier, split for allocations that fit nowhere else',
        'The first chunk malloc returns',
        'A cache of recently freed blocks',
      ],
      answer: 1,
      explanation:
        'Top is the unallocated remainder of the heap. No bin fit? Carve from top; top too small? Grow the heap via sbrk.',
    },
    {
      question: 'Why does malloc(24) on 64-bit glibc consume a 32-byte chunk?',
      options: [
        'Page rounding to 4 KB',
        '16-byte header + size-class rounding to 16-byte alignment (24 + 8 header ≥ 32 chunk, usable 24)',
        'A bug',
        'tcache capacity',
      ],
      answer: 1,
      explanation:
        'Chunks are 16-byte aligned and carry a header; a 24-byte request lands in a 32-byte chunk (minimum chunk). Internal waste is born here.',
    },
  ],
};

export const binsLesson: MemLesson = {
  chapterId: 'bins-taxonomy',
  hook: 'Allocators are mailrooms: a request arrives, and the fastest clerk who has that exact size handles it.',
  plainEnglish:
    'Freed blocks don\u2019t vanish — they\u2019re filed into bins by size. Small recent ones sit in a private tcache drawer; the rest wait in fastbins, smallbins, or largebins.',
  objectives: [
    'Trace the routing ladder: tcache → fastbin → smallbin → largebin → top → mmap',
    'State tcache/fastbin size limits and why they refuse to coalesce',
    'Predict the path for a given request size',
  ],
  sections: [
    {
      title: 'tcache: the per-thread express drawer',
      body:
        'glibc\u2019s thread-local cache holds recently freed chunks in 64 per-size-class stacks, up to 7 per class, for requests up to 1032 bytes. No locks (thread-private), no coalescing, maximum speed — this is where most malloc/free traffic in a normal program actually flows. The Allocator Path lab shows a 24-byte request hitting tcache in nanoseconds versus the syscall behind a 200 KB request.',
      code: `tcache_bins: [16B: ▓▓▓▓░░░] [24B: ▓▓░░░░░] ... [1032B: ▓░░░░░░]
free(24B chunk) → push onto tcache[24B]   (if < 7)
malloc(24B)     → pop tcache[24B]         (if any)`,
    },
    {
      title: 'Fastbins: exact-fit lists that never merge',
      body:
        'Above tcache sit fastbins — single linked lists per exact size class (16–1032 B), LIFO push/pop, and crucially NO coalescing with neighbours (that\u2019s what makes them fast, and what makes fastbin metadata a famous exploitation target in CTF history). A fastbin free block keeps its identity and its neighbours stay split — fragmentation\u2019s favorite culprit at small sizes.',
    },
    {
      title: 'Smallbins & largebins: the general shelves',
      body:
        'Large requests shed the exact-fit discipline: smallbins (16–1024 B) are exact-size FIFO lists; largebins (≥1024 B) are sorted lists searched best-fit. Unsatisfied requests fall through to splitting a larger free block or carving the top chunk. The routing order — tcache, fastbin, smallbin, largebin, top, mmap — is a latency ladder: each rung down costs locks, searches, or syscalls.',
      code: `request 24B    → tcache
request 640B   → tcache (if cached) else fastbin/smallbin
request 2000B  → smallbin/largebin (exact-ish fit ones live here)
request 200KB  → mmap  (≥128 KB default threshold)`,
    },
  ],
  keyTakeaways: [
    'Bins are free lists sorted by size class; routing order is a latency ladder.',
    'tcache (per-thread, ≤1032 B, 7/class) absorbs most traffic lock-free.',
    'Fastbins never coalesce — speed bought with fragmentation.',
  ],
  pitfalls: [
    'Assuming freed memory returned to the OS: tcache/fastbin blocks stay in the heap, counted in RSS.',
    'Treating bins as one pool: a 24 B request cannot use a 32 B fastbin chunk — exact classes rule the small end.',
  ],
  focusPoints: [
    'tcache → fastbin → smallbin → largebin → top → mmap',
    'Exact-size classes at the small end; best-fit search at the large end',
    'No-coalesce zones (tcache/fastbins) fragment by design',
  ],
  quiz: [
    {
      question: 'A 24-byte allocation most likely takes which first path on glibc?',
      options: ['mmap', 'largebins', 'tcache', 'sbrk'],
      answer: 2,
      explanation:
        '24 B is a tcache size class (≤1032 B): if a same-class chunk is cached, allocation is a lock-free pop. Bins downstairs are fallbacks.',
    },
    {
      question: 'Why don\u2019t fastbins coalesce adjacent free blocks?',
      options: [
        'Historical accident',
        'Speed: coalescing needs neighbour bookkeeping on every free; fastbins trade tidiness for O(1) push/pop',
        'The hardware forbids it',
        'They actually do coalesce',
      ],
      answer: 1,
      explanation:
        'Fastbin free is a single linked-list push — no neighbour checks. The fragmentation cost is accepted deliberately (and is why fastbin metadata was an exploitation goldmine).',
    },
    {
      question: 'A 200 KB allocation (default config) is served by:',
      options: ['tcache', 'smallbin', 'largebins', 'mmap (≥128 KB default threshold)'],
      answer: 3,
      explanation:
        'Requests at/above the mmap threshold bypass the heap entirely: one anonymous mapping, returned wholesale on free.',
    },
  ],
};
