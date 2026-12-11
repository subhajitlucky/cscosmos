import type { ArchLesson } from './types';

export const cachesLesson: ArchLesson = {
  chapterId: 'caches-foundations',
  hook: 'Caches exploit one stubborn fact: programs keep touching the same data they just touched.',
  plainEnglish:
    'A cache is a small fast mirror of a slice of memory. Address bits split into tag, index, offset; placement policy decides how many candidates compete for each slot.',
  objectives: [
    'Split an address into tag/index/offset for direct-mapped and set-associative caches',
    'Classify misses by the 3Cs and estimate AMAT',
    'Choose associativity by working-set shape, not by habit',
  ],
  sections: [
    {
      title: 'Why caches exist: locality is the whole business',
      body:
        'Programs exhibit temporal locality (reuse soon) and spatial locality (neighbours together) — loops, stack, hot data structures. A cache bets RAM-speed storage on that bet: keep the recently/likely-used lines close, fetch blocks (spatial units, typically 64 B) from slower levels on misses. The entire hierarchy is this bet repeated at every scale, which is why cache effectiveness is measured in miss rates (often 1–5% at L1) rather than raw size.',
    },
    {
      title: 'Address anatomy: tag, index, offset',
      body:
        'A physical address splits three ways: offset selects the byte inside a block (log2 block size bits), index selects the set (log2 sets bits), tag is the remainder compared against stored tags to confirm identity. Direct-mapped: one candidate slot per index (sets = lines). Set-associative: W candidates per set checked in parallel. Fully associative: any slot (content-addressable, expensive comparators). The Cache Lab draws this split live for every access.',
      code: `32-bit VA, 4 KB cache, 64 B blocks, 4-way, 16 sets:
addr 0x1234 = 0000 0001 0010 0011 0100
              tag(23)  idx(4)  off(6)
              [31..10] [9..6]  [5..0]
block# = addr >> 6 = 0x48 ; set = block# mod 16 = 8`,
    },
    {
      title: 'The 3Cs of misses (and which knob fixes each)',
      body:
        'Compulsory: first touch of a block — no policy avoids it; prefetching and larger blocks amortize it. Capacity: working set exceeded cache size — bigger cache or better locality. Conflict: associativity collisions evict useful lines despite free space elsewhere — more ways or better index hashing. Diagnosing which C dominates your miss rate is the first profiling step; each has a different cure, and "add more cache" fixes only one of them.',
    },
    {
      title: 'AMAT: the one equation that sizes caches',
      body:
        'Average memory access time = hit time + miss rate × miss penalty. It composes hierarchically (L1 miss = L2 access, recursively), which is why a 2% L1 miss rate into a 12-cycle L2 with 1-cycle hit time gives ~1.24 cycles average — and why miss *rate* reductions beat hit-time shaving almost every time. AMAT is also the contract prefetchers optimize: they trade accuracy (useless prefetches waste bandwidth) for coverage (misses converted before demand).',
      code: `AMAT = 1 + 0.05 × 100 = 6 ns   (hit 1 ns, miss-penalty 100 ns, 5% misses)
halve the miss rate → 3.5 ns; halve hit time → 5.5 ns
miss rate usually wins the argument`,
    },
  ],
  keyTakeaways: [
    'Address = tag | index | offset; block = index × ways + line within set.',
    'Compulsory vs capacity vs conflict misses have different cures — diagnose first.',
    'AMAT composes recursively; miss-rate improvements dominate hit-time tweaks.',
  ],
  pitfalls: [
    'Assuming bigger cache always helps: conflict misses survive growth in direct-mapped designs; associativity is the knob.',
    'Ignoring block size: larger blocks harvest spatial locality but waste bandwidth on stride-1-miss patterns (false sharing of bandwidth).',
  ],
  focusPoints: [
    'Offset bits = log2(block size); index bits = log2(sets)',
    'LRU approximates optimal replacement cheaply in hardware',
    'AMAT is the sizing equation — estimate before you build',
  ],
  quiz: [
    {
      question: '16 KB cache, 64 B blocks, 4-way set-associative. How many sets?',
      options: ['64 sets', '16 sets', '256 sets', '4 sets'],
      answer: 0,
      explanation:
        'Lines = 16384 ÷ 64 = 256. Sets = lines ÷ ways = 256 ÷ 4 = 64 sets (each holding 4 candidate lines).',
    },
    {
      question: 'A workload\u2019s misses are mostly conflict misses in a direct-mapped cache. Best first fix?',
      options: [
        'Double the cache size',
        'Increase associativity (ways)',
        'Larger blocks',
        'Disable the cache',
      ],
      answer: 1,
      explanation:
        'Conflict misses mean useful lines evict each other from the same slot while other sets sit idle. More ways per set attacks exactly that; size alone may not.',
    },
    {
      question: 'AMAT with hit time 1 ns, miss penalty 100 ns, miss rate 5% is:',
      options: ['6 ns', '5 ns', '101 ns', '1.05 ns'],
      answer: 0,
      explanation: 'AMAT = 1 + 0.05×100 = 6 ns. The miss term dominates despite the low rate.',
    },
  ],
};

export const hierarchyLesson: ArchLesson = {
  chapterId: 'memory-hierarchy',
  hook: 'Registers are thought, caches are memory, RAM is patience, disk is archaeology — the hierarchy is priced in orders of magnitude.',
  plainEnglish:
    'Each level is bigger, slower, cheaper per byte than the one above. Programs live or die by which level their working set fits in.',
  objectives: [
    'Quantify each tier\u2019s latency/bandwidth/cost orders of magnitude',
    'Reason inclusion policies and prefetch accuracy vs coverage',
    'Place a workload\u2019s working set in the right tier deliberately',
  ],
  sections: [
    {
      title: 'The tiers and their orders of magnitude',
      body:
        'Registers: ~0 cycles, sub-KB. L1: 3–5 cycles, tens of KB. L2: ~12–20 cycles, hundreds of KB–MB. L3/shared LLC: ~40–60 cycles, tens of MB. DRAM: ~200–300 cycles (~80–100 ns), GBs. NVMe SSD: ~10–100 µs. The gaps are 10–1000× per level — no single level is simultaneously fast and big, which is why the hierarchy is a permanent structure, not a stopgap awaiting faster RAM.',
      code: `tier      latency      capacity     $/GB (order)
registers <1 cyc      KBs          —
L1        ~4 cyc      32-64 KB     —
L2        ~14 cyc     256KB-2MB    —
L3/LLC    ~50 cyc     16-64 MB     —
DRAM      ~250 cyc    16-128 GB    $3-5
NVMe      ~50k+ cyc   TBs          $0.05-0.1`,
    },
    {
      title: 'Inclusion: who keeps copies of whom',
      body:
        'Inclusive LLC: everything in L1/L2 must also be in L3 (easy back-invalidations, wasted capacity duplicating). Exclusive: lines live in exactly one level (victims move down on eviction — total unique capacity across levels, trickier fills). Non-inclusive/non-exclusive (most modern server LLCs): mostly-exclusive with some duplication allowed, best capacity use at some coherence complexity. Victim caches and stash prefetches blur these lines further; the policy choice shows up as effective capacity, which is what AMAT feels.',
    },
    {
      title: 'Prefetching: buying latency with accuracy',
      body:
        'Hardware prefetchers (next-line, stride, stream detectors) fetch predicted future lines into cache before demand. Coverage = fraction of misses eliminated; accuracy = fraction of prefetches ever used. A next-line prefetcher on a stride-1 sweep is nearly perfect; on pointer-chasing it pollutes. Prefetch into L2/LLC (not L1, usually) limits pollution damage. In the Cache Lab, the stride trace shows prefetcher-friendly vs thrash patterns by miss counts.',
    },
    {
      title: 'Working sets and placement economics',
      body:
        'The design question is never "cache or not" but "what fits where". Hot loops and their data belong in L1/L2 working sets; bulk structures stream through LLC/RAM with prefetch cover; cold archives belong on disk/object storage. Denning\u2019s working-set model (pages touched in a window Δ) operationalizes this: keep Σ working sets within fast tiers\u2019 capacity or the whole system pays miss penalties multiplicatively. Sizing any tier without a working-set measurement is astrology with extra steps.',
    },
  ],
  keyTakeaways: [
    'Levels differ by orders of magnitude in latency and cost — hierarchy is permanent.',
    'Inclusion policy determines effective capacity and invalidation cost.',
    'Prefetch quality = accuracy × coverage; wrong prefetches spend bandwidth, not just slots.',
  ],
  pitfalls: [
    'Benchmarking one level\u2019s latency and extrapolating system performance — AMAT composition is the honest math.',
    'Exclusive-cache surprises: a line "missing" in L1 may live in L2 — inclusion assumptions break debugging sessions.',
  ],
  focusPoints: [
    'AMAT composes recursively down the tiers',
    'Working set ≤ fast-tier capacity is the whole game',
    'Prefetchers trade bandwidth for latency hiding',
  ],
  quiz: [
    {
      question: 'Why does no single memory technology replace the hierarchy?',
      options: [
        'Marketing',
        'Each tier trades latency, capacity, and cost-per-byte by orders of magnitude — no device wins all axes',
        'CPUs cannot address disk',
        'Registers are illegal to enlarge',
      ],
      answer: 1,
      explanation:
        'SRAM is fast-expensive, DRAM balanced, flash cheap-slow. The hierarchy exists because physics and economics refuse a universal memory.',
    },
    {
      question: 'An inclusive LLC guarantees:',
      options: [
        'Lines exist in exactly one level',
        'Any line in L1/L2 is also present in LLC',
        'No coherence traffic ever',
        'L1 is bypassed',
      ],
      answer: 1,
      explanation:
        'Inclusion means LLC is a superset of upper levels — simple back-invalidation, at the cost of duplicated capacity.',
    },
    {
      question: 'A prefetcher with 99% coverage but 10% accuracy on a bandwidth-bound workload mainly:',
      options: [
        'Wins — coverage is all',
        'Loses — 90% useless prefetches burn the bandwidth it needed for demand misses',
        'Irrelevant either way',
        'Converts misses to hits always',
      ],
      answer: 1,
      explanation:
        'Accuracy matters when bandwidth is the constraint: useless prefetches evict useful lines and queue ahead of demand misses.',
    },
  ],
};

export const coherenceLesson: ArchLesson = {
  chapterId: 'coherence-mesi',
  hook: 'Two cores, one variable, two private caches — congratulations, you now need a protocol to agree on reality.',
  plainEnglish:
    'When each core caches its own copy of memory, writes must be announced so other copies don\u2019t go stale. MESI is the four-state agreement that keeps every core\u2019s view consistent.',
  objectives: [
    'Walk MESI transitions for reads/writes from M/E/S/I states',
    'Name the bus transactions (BusRd, BusRdX, BusUpgr) and their effects',
    'Recognize false sharing and fix it with padding/alignment',
  ],
  sections: [
    {
      title: 'The problem: private caches, shared memory',
      body:
        'Each core\u2019s L1/L2 caches a private copy of lines. Core 0 writes X in its cache; Core 1\u2019s cached copy of X is now a lie. Coherence is the guarantee that reads eventually see writes in a consistent order — without it, multicore programming is undefined behaviour. The bus (or interconnect equivalent) is the courtroom: every write must announce itself so stale copies are invalidated or updated before anyone reads them.',
    },
    {
      title: 'MESI: four states, one owner at most for dirty data',
      body:
        'Modified: dirty, exclusively owned, memory stale. Exclusive: clean, sole copy, memory current — the only state that can silently become Modified. Shared: clean, possibly replicated, read-only until upgraded. Invalid: no usable copy. The invariant: at most one core holds M or E for a line. A write to S requires BusUpgr to invalidate everyone else first; a write miss issues BusRdX (read-for-ownership) claiming the line outright.',
      code: `Core0 read (I, other=M) → BusRd: other M→S (writeback), self →S
Core0 read (I, other=I)  → BusRd: self →E (sole clean copy)
Core1 write (S)         → BusUpgr: other →I, self →M
Core1 write (E)         → silent E→M (no bus needed)`,
    },
    {
      title: 'False sharing: when unrelated variables share a line',
      body:
        'Caches move 64-byte lines, not variables. Two counters at adjacent addresses frequently share a line: core 0 increments its counter (writes line → Modified), core 1 increments its own (BusRdX steals the line, invalidating core 0), ping-pong at memory speed the whole run — though the variables are logically independent. The fix is layout: pad hot per-core fields to separate lines (alignas(64), struct-of-arrays per core). False sharing is coherence overhead you can measure in perf counters and remove with a padding array.',
    },
    {
      title: 'Snooping vs directories at scale',
      body:
        'Bus snooping (broadcast every transaction, all cores watch) is simple and fast for ≤8–32 cores but scales by bandwidth: every miss interrupts every cache. Directory protocols track sharer lists centrally and forward only to interested caches — costlier latency, scalable to hundreds of cores. Modern server fabrics are directories over point-to-point links; the MESI states persist either way. MOESI adds Owned (dirty-but-shared) to cut writebacks on sharing, at one more state to reason about.',
    },
  ],
  keyTakeaways: [
    'MESI invariant: at most one M/E holder per line; S is replicated-clean; I is absent.',
    'E→M is silent; S→M needs BusUpgr invalidation; I→write needs BusRdX ownership.',
    'False sharing is coherence traffic between variables that merely share a 64 B line.',
  ],
  pitfalls: [
    'Assuming sequential consistency for free: coherence orders accesses to ONE line; cross-line ordering is the memory model\u2019s separate problem.',
    'Packing per-core hot fields adjacently "to save memory" — saving bytes, spending orders of magnitude in ping-pong.',
  ],
  focusPoints: [
    'Writers need exclusivity (M); readers can share (S); E is the fast path to write',
    'BusRdX = read-for-ownership: fetch + invalidate in one transaction',
    'Pad hot per-core data to cache-line boundaries',
  ],
  quiz: [
    {
      question: 'Core 0 holds line X in Exclusive state. Core 1 reads X. Resulting states?',
      options: [
        'Core0 E, Core1 E',
        'Core0 S, Core1 S (BusRd shares it out)',
        'Core0 I, Core1 M',
        'Core1 I (read refused)',
      ],
      answer: 1,
      explanation:
        'A read against an E holder triggers BusRd: the holder downgrades E→S and the reader joins as S. Two clean shared copies.',
    },
    {
      question: 'A core in Shared state wants to write. The required bus action before it may proceed:',
      options: [
        'None — write in place',
        'BusUpgr: invalidate all other copies, then become Modified',
        'BusRdX and fetch from memory',
        'Flush its TLB',
      ],
      answer: 1,
      explanation:
        'Writing requires exclusivity. BusUpgr announces intent and invalidates other S copies; only then can this core enter M.',
    },
    {
      question: 'Two threads increment adjacent counter variables and scale terribly. First suspect?',
      options: ['TLB pressure', 'False sharing on a shared cache line', 'Branch misprediction', 'TLB shootdown storms'],
      answer: 1,
      explanation:
        'Adjacent variables share one 64 B line; every increment steals the line (invalidate ping-pong). Padding each counter to its own line usually restores scaling.',
    },
  ],
};
