export type ArchLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type ArchCategory =
  | 'Pipelining'
  | 'Memory Hierarchy'
  | 'Systems';

export interface ArchChapter {
  id: string;
  number: number;
  title: string;
  category: ArchCategory;
  difficulty: ArchLevel;
  estimatedMinutes: number;
  summary: string;
  concepts: string[];
  prerequisites: string[];
  visualizerKey?: 'pipeline' | 'branch' | 'cache' | 'coherence' | 'riscv';
}

export const archCategories: readonly (ArchCategory | 'All')[] = [
  'All',
  'Pipelining',
  'Memory Hierarchy',
  'Systems',
] as const;

export const archChapters: ArchChapter[] = [
  {
    id: 'pipeline-basics',
    number: 1,
    title: 'Instruction Pipelining: Assembly-Line CPUs',
    category: 'Pipelining',
    difficulty: 'Intermediate',
    estimatedMinutes: 13,
    summary:
      'Fetching, decoding, executing, memory access, and writeback overlapped like an assembly line — throughput rises toward one instruction per cycle while latency stays five stages deep.',
    concepts: [
      'Five-stage RISC pipeline (IF/ID/EX/MEM/WB) and stage registers',
      'Throughput vs latency: speedup approaches but never reaches the stage count',
      'Pipeline registers as the boundaries that make overlap safe',
      'Why scalar RISC made pipelining natural',
    ],
    prerequisites: ['digital-logic'],
    visualizerKey: 'pipeline',
  },
  {
    id: 'hazards-forwarding',
    number: 2,
    title: 'Hazards & Forwarding: When the Line Stalls',
    category: 'Pipelining',
    difficulty: 'Advanced',
    estimatedMinutes: 15,
    summary:
      'Structural, data (RAW/WAR/WAW), and control hazards — and how result forwarding, load-use bubbles, and flushes keep the five stages honest.',
    concepts: [
      'RAW dependencies and when forwarding eliminates the stall',
      'Load-use: the one bubble forwarding cannot remove',
      'Structural hazards (single memory port) and control hazards preview',
      'Hazard detection unit logic in one paragraph',
    ],
    prerequisites: ['pipeline-basics'],
    visualizerKey: 'pipeline',
  },
  {
    id: 'branch-prediction',
    number: 3,
    title: 'Branch Prediction: Guessing the Future',
    category: 'Pipelining',
    difficulty: 'Advanced',
    estimatedMinutes: 13,
    summary:
      'Two-bit saturating counters, branch target buffers, and why a loop branch is easy while alternating patterns humiliate local predictors — until history (gshare) arrives.',
    concepts: [
      'Misprediction penalty and why fetch cannot wait',
      '1-bit vs 2-bit saturating counters and hysteresis',
      'BTB and return-address stacks',
      'Global history correlation (gshare intuition)',
    ],
    prerequisites: ['pipeline-basics'],
    visualizerKey: 'branch',
  },
  {
    id: 'superscalar-ooo',
    number: 4,
    title: 'Superscalar & Out-of-Order Execution',
    category: 'Pipelining',
    difficulty: 'Advanced',
    estimatedMinutes: 15,
    summary:
      'Issuing multiple instructions per cycle, reservation stations, reorder buffers, register renaming, and speculation with precise exceptions — ILP harvested past the pipeline\u2019s limits.',
    concepts: [
      'Superscalar issue width and structural limits on ILP',
      'Tomasulo-style reservation stations and operand readiness',
      'Reorder buffer + register renaming (WAR/WAW elimination)',
      'Speculation, rollback, and precise interrupts',
    ],
    prerequisites: ['hazards-forwarding', 'branch-prediction'],
    visualizerKey: 'pipeline',
  },
  {
    id: 'caches-foundations',
    number: 5,
    title: 'Caches: Locality Made Physical',
    category: 'Memory Hierarchy',
    difficulty: 'Intermediate',
    estimatedMinutes: 14,
    summary:
      'Tag/index/offset address splitting, direct-mapped vs set-associative vs fully-associative placement, the 3Cs of misses, and AMAT arithmetic that sizes real caches.',
    concepts: [
      'Address decomposition: tag | index | offset',
      'Associativity trade-offs (conflict vs hit-time/power)',
      '3Cs: compulsory, capacity, conflict misses',
      'AMAT = hit time + miss rate × miss penalty',
    ],
    prerequisites: ['pipeline-basics'],
    visualizerKey: 'cache',
  },
  {
    id: 'memory-hierarchy',
    number: 6,
    title: 'The Memory Hierarchy: Latency You Can Measure',
    category: 'Memory Hierarchy',
    difficulty: 'Intermediate',
    estimatedMinutes: 12,
    summary:
      'Registers to SSD in orders of magnitude: capacity/latency/bandwidth tiers, inclusion policies, hardware prefetching, and why hierarchy — not any single level — is the design.',
    concepts: [
      'Latency/bandwidth/cost tiers from registers to NVMe',
      'Inclusive vs exclusive vs non-inclusive last-level caches',
      'Hardware prefetchers (next-line, stride) and their accuracy/coverage trade',
      'Working-set economics: what fits where, and why',
    ],
    prerequisites: ['caches-foundations'],
    visualizerKey: 'cache',
  },
  {
    id: 'coherence-mesi',
    number: 7,
    title: 'Cache Coherence & the MESI Protocol',
    category: 'Memory Hierarchy',
    difficulty: 'Advanced',
    estimatedMinutes: 15,
    summary:
      'Many private caches, one truth: snooping buses, BusRd/BusRdX/BusUpgr transactions, MESI state transitions, and false sharing — the protocol that makes multicore caches sane.',
    concepts: [
      'The coherence problem: one address, many cached copies',
      'MESI states and who may read/write in each',
      'Bus transactions: invalidate vs update, write-back on intervention',
      'False sharing and padding (the 64-byte lesson)',
    ],
    prerequisites: ['caches-foundations'],
    visualizerKey: 'coherence',
  },
  {
    id: 'riscv-case-study',
    number: 8,
    title: 'RISC-V Case Study: An ISA Designed to Be Read',
    category: 'Systems',
    difficulty: 'Intermediate',
    estimatedMinutes: 14,
    summary:
      'RV32I\u2019s clean encoding (R/I/S/B formats), load-store discipline, and base-plus-extensions philosophy — read real encodings bit by bit and compare against x86/ARM design centers.',
    concepts: [
      'R/I/S/B/U/J instruction formats and field placement',
      'Load-store architecture: memory only via LW/SW',
      'Base ISA + extensions (M, A, F, V) as a compatibility strategy',
      'Encoding density vs decode simplicity vs x86 heritage',
    ],
    prerequisites: ['pipeline-basics'],
    visualizerKey: 'riscv',
  },
];

export const archChapterById = new Map(archChapters.map((c) => [c.id, c]));

export function getArchChapter(id: string | undefined): ArchChapter | undefined {
  return id ? archChapterById.get(id) : undefined;
}

export function getAdjacentArchChapters(id: string): {
  previous?: ArchChapter;
  next?: ArchChapter;
} {
  const index = archChapters.findIndex((c) => c.id === id);
  if (index < 0) return {};
  return {
    previous: index > 0 ? archChapters[index - 1] : undefined,
    next: index < archChapters.length - 1 ? archChapters[index + 1] : undefined,
  };
}
