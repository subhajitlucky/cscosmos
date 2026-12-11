import type { MemLesson } from './types';

export const mmapLesson: MemLesson = {
  chapterId: 'mmap-threshold',
  hook: 'Past a threshold, malloc stops carving the heap and starts ordering its own private land from the OS.',
  plainEnglish:
    'Large allocations bypass the heap: the kernel maps fresh memory just for them, and freeing hands it straight back — no fragmentation, no bins, one syscall each way.',
  objectives: [
    'State the default mmap threshold and glibc\u2019s dynamic adaptation',
    'Explain why huge allocations skip bins (fragmentation + free-to-OS)',
    'Describe heap trimming: returning the top chunk to the OS',
  ],
  sections: [
    {
      title: 'The threshold: heap vs mmap routing',
      body:
        'Requests at or above the mmap threshold (128 KB by default on 64-bit glibc) are served by a dedicated anonymous mmap: own VMA, page-aligned, freed with munmap back to the kernel. Below it, requests carve the sbrk-grown heap via bins. The Threshold Lab plots cost vs size so the crossover — syscall overhead vs heap bookkeeping — is something you can see rather than memorize.',
      code: `malloc(64 KB)  → heap bins (split/coalesce world)
malloc(200 KB) → mmap anonymous region (own pages)
free(mmap'd)   → munmap: pages return to OS immediately`,
    },
    {
      title: 'Adaptive threshold: glibc learns',
      body:
        'When an mmap\u2019d chunk is freed, glibc raises the dynamic threshold to that size (up to a 32 MB cap on 64-bit), so repeated large alloc/free cycles stop paying syscall costs once they prove they\u2019re the workload\u2019s normal size. The reverse also happens: freeing heap-top space beyond trim_threshold (default 128 KB) returns it via sbrk shrink. The allocator\u2019s policy adapts to observed behavior — tune with mallopt only when measurements say so.',
    },
    {
      title: 'Why bypass at all?',
      body:
        'Three reasons compound. Fragmentation: one huge block punches a permanent hole in heap layout when freed — mmap isolations sidestep it. Bookkeeping: bins/coalescing logic is for heap-resident chunks; mmap chunks need none. Return-to-OS: munmap is immediate, while heap tops resist trimming (a busy top block pins everything below it). The cost is syscall + page-fault latency per allocation — exactly what the adaptive threshold then optimizes away for repeat offenders.',
    },
  ],
  keyTakeaways: [
    '≥128 KB (default): dedicated mmap, munmap on free — bypasses bins entirely.',
    'Adaptive threshold learns from freed mmap sizes (cap 32 MB), erasing repeat syscall costs.',
    'Heap trimming returns top-of-heap space to the OS when it exceeds trim_threshold.',
  ],
  pitfalls: [
    'Watching RSS instead of heap stats: mmap\u2019d regions and retained top chunks inflate RSS without being "leaks".',
    'Raising/lowering thresholds by feel: measure with mallinfo2 / MALLOC_TRACE before mallopt.',
  ],
  focusPoints: [
    '128 KB default · adaptive to 32 MB · trim threshold 128 KB',
    'mmap = isolation from fragmentation, at syscall price',
    'Adaptation rewards repeated sizes — one-off giants still mmap',
  ],
  quiz: [
    {
      question: 'A 200 KB allocation (default config) is served by:',
      options: ['largebins', 'top chunk split', 'mmap anonymous region', 'tcache'],
      answer: 2,
      explanation:
        '200 KB ≥ 128 KB default mmap threshold: dedicated mapping, munmap on free, no bins involved.',
    },
    {
      question: 'Freeing a 1 MB mmap\u2019d chunk mainly causes glibc to:',
      options: [
        'Raise the dynamic mmap threshold toward 1 MB',
        'Compact the heap',
        'Spawn a new arena',
        'Nothing',
      ],
      answer: 0,
      explanation:
        'Adaptive thresholding: freed mmap sizes ratchet the threshold up (≤32 MB), so the next 1 MB request likely takes the heap path instead of a syscall.',
    },
    {
      question: 'Heap trimming returns memory to the OS when:',
      options: [
        'The process exits',
        'The top chunk grows beyond trim_threshold while free',
        'Any bin is empty',
        'tcache fills up',
      ],
      answer: 1,
      explanation:
        'If the wilderness top exceeds trim_threshold (default 128 KB) at free time, glibc shrinks the break (sbrk) and RSS actually drops.',
    },
  ],
};

export const arenasLesson: MemLesson = {
  chapterId: 'arenas-threads',
  hook: 'One lock for the whole heap was the bottleneck — so glibc gave threads heaps of their own.',
  plainEnglish:
    'Arenas are independent mini-heaps, one per contended thread, each with its own bins and lock. Threads mostly allocate in their own arena and never queue behind a global lock.',
  objectives: [
    'Explain the contention problem arenas solve (and the main arena\u2019s role)',
    'Describe thread arena creation (64 MB mmap\u2019d arenas, reuse pools)',
    'Name the bloat trade-off: per-arena retention vs lock scalability',
  ],
  sections: [
    {
      title: 'The contention problem: one lock, many threads',
      body:
        'Classic malloc serializes on one heap lock: every thread\u2019s alloc/free is a critical section, and cache lines holding the lock/counts bounce between cores. Under many-threaded allocation churn the lock and its cache line become the app\u2019s real bottleneck — visible as sys time and futex waits, not useful work. Arenas answer by privatizing heaps, not by making the lock faster.',
    },
    {
      title: 'How arenas work: creation, reuse, limits',
      body:
        'Each arena is a full malloc heap (bins, top chunk) created as a 64 MB mmap region (HEAP_MAX_SIZE), indexed in an arena limit table (default cap 8 × cores for 64-bit). A thread binds to an arena on first allocation and reuses it while non-main arenas retain freed memory in-place. Remote arenas are recycled through a reuse pool rather than fresh-mmap\u2019d per thread. The main arena (the first, sbrk-grown) survives as fallback when the arena limit is hit.',
      code: `thread → arena lookup → arena-local bins/lock
no arena & limit left → fall back to main arena (contended)
thread exit → arena parked in reuse pool for next thread`,
    },
    {
      title: 'The trade: lock scaling vs memory bloat',
      body:
        'Private arenas multiply retained free memory: freed blocks returning to a thread arena stay there (top chunks below trim are not returned), so 64 threads can pin GBs of mostly-empty arenas in RSS. malloc_trim / mallopt arena tuning (M_ARENA_MAX, M_TRIM_THRESHOLD) and jemalloc/mimalloc\u2019s per-thread caches are the standard responses. The Threshold Lab\u2019s arena diagram shows the retention geometry: each thread\u2019s arena holds its own wilderness.',
    },
  ],
  keyTakeaways: [
    'Arenas privatize heaps to remove the global malloc lock from the hot path.',
    'Thread arenas are 64 MB mmap\u2019d regions, pooled and reused; the main arena is the sbrk fallback.',
    'Cost: per-arena retained free memory (RSS bloat) — tune arena count/trim, or use jemalloc/mimalloc.',
  ],
  pitfalls: [
    'Diagnosing "memory leak" that is actually 60 arenas each pinning their top chunks — check arena counts before hunting leaks.',
    'Disabling arenas globally (MALLOC_ARENA_MAX=1) as a placebo: contention returns with the lock.',
  ],
  focusPoints: [
    'Arena = heap + bins + lock, per thread',
    'Default cap 8×cores (64-bit); reuse pool recycles arenas',
    'Bloat is the price of lock-freedom at scale',
  ],
  quiz: [
    {
      question: 'Arenas primarily solve:',
      options: [
        'Fragmentation inside chunks',
        'Global malloc lock contention between threads',
        'Page faults',
        'NUMA placement',
      ],
      answer: 1,
      explanation:
        'Per-thread arenas localize bins and locks so most allocations never touch a shared lock — the futex/cache-line bouncing disappears.',
    },
    {
      question: 'Why can arenas inflate RSS even with no leak?',
      options: [
        'They leak headers',
        'Each arena retains its own free top/bin space; dozens of arenas × retained space adds up',
        'mmap regions double-count',
        'The kernel rounds every arena to 1 GB',
      ],
      answer: 1,
      explanation:
        'Freed memory returns to the owning arena\u2019s bins/top, not the OS (unless trimmed). Many arenas ⇒ many retained wildernesses ⇒ RSS grows without any leak.',
    },
    {
      question: 'A new thread needs an arena but the arena limit (8×cores) is reached. It uses:',
      options: ['Its own new arena anyway', 'The main (contended) arena', 'tcache only, no heap', 'A malloc failure'],
      answer: 1,
      explanation:
        'Beyond the limit, threads share the main arena and its lock — contention returns for the overflow threads, by design.',
    },
  ],
};
