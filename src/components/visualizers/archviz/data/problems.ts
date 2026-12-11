export type ArchProblemDifficulty = 'Easy' | 'Medium' | 'Hard';
export type ArchProblemType = 'mcq' | 'scenario';

export interface ArchProblem {
  id: string;
  number: number;
  chapterId: string;
  title: string;
  difficulty: ArchProblemDifficulty;
  type: ArchProblemType;
  prompt: string;
  context?: string;
  options: string[];
  answer: number;
  explanation: string;
  hint: string;
}

export const archProblems: ArchProblem[] = [
  // Chapter 1 — pipeline-basics
  {
    id: 'pipeline-ideal-cycles',
    number: 1,
    chapterId: 'pipeline-basics',
    title: 'Ideal Pipeline Cycles',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: '200 independent instructions run on an ideal 5-stage pipeline (no stalls). Total cycles?',
    context: 'ideal cycles = n + (k − 1) for n instructions, k stages',
    options: ['204', '200', '1000', '205'],
    answer: 0,
    explanation: 'Fill costs k−1 = 4 extra cycles: 200 + 4 = 204, vs 1000 unpipelined — a 4.9× speedup.',
    hint: 'First completion at cycle 5, then one per cycle.',
  },
  {
    id: 'pipeline-speedup-limit',
    number: 2,
    chapterId: 'pipeline-basics',
    title: 'Speedup Asymptote',
    difficulty: 'Medium',
    type: 'mcq',
    prompt: 'As instruction count n grows, ideal 5-stage speedup approaches:',
    options: ['2×', '5×', 'n×', 'Unbounded'],
    answer: 1,
    explanation:
      'Speedup = n·k/(n+k−1) → k = 5 as n→∞. Fill/drain amortization is the whole story at small n.',
    hint: 'Divide numerator and denominator by n and take n large.',
  },
  {
    id: 'latency-vs-throughput',
    number: 3,
    chapterId: 'pipeline-basics',
    title: 'Latency ≠ Throughput',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'A 5-stage pipeline vs an unpipelined machine with the same total work per instruction: latency of one instruction is:',
    options: [
      '5× lower in the pipeline',
      'About the same (five stages of work either way)',
      'Zero after fill',
      'Configurable per instruction',
    ],
    answer: 1,
    explanation:
      'Pipelining overlaps stages; it does not shorten one instruction\u2019s journey. Throughput (completions/cycle) is what improves.',
    hint: 'Car wash: total wash time per car ≈ unchanged; cars exit every interval instead.',
  },
  // Chapter 2 — hazards-forwarding
  {
    id: 'forwarding-saves-cycles',
    number: 4,
    chapterId: 'hazards-forwarding',
    title: 'Forwarding Saves Cycles',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'Chain: ADD R1,.. → ADD R4,R1,.. → XOR R6,R4,.. → SUB R7,R6,.. (4 dependent ALU ops). Cycles with forwarding vs without?',
    context: 'Simulator-verified: forwarding removes every RAW stall here; without it each dependency waits for WB (+2 bubbles each)',
    options: ['8 vs 14 cycles', '8 vs 8 cycles', '14 vs 8 cycles', '20 vs 8 cycles'],
    answer: 0,
    explanation:
      'With forwarding the chain flows at ideal rate (4 + 4 drain = 8 cycles). Without it, each of the 3 dependencies stalls 2 cycles: 14. Forwarding is worth 43% here.',
    hint: 'Dependent ALU consumers need the value at EX — forwarding supplies it from EX/MEM.',
  },
  {
    id: 'load-use-bubble',
    number: 5,
    chapterId: 'hazards-forwarding',
    title: 'The Irreducible Bubble',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'LW R1,0(R2) then ADD R3,R1,R4 back-to-back, forwarding ON. Minimum stall bubbles?',
    context: 'Load data exists only after MEM stage; consumer needs it in EX',
    options: ['0 — forwarding covers loads too', '1 bubble (load-use)', '2 bubbles', '4 bubbles'],
    answer: 1,
    explanation:
      'Even perfect forwarding cannot supply load data before MEM completes: exactly 1 bubble. Scheduling an independent instruction between load and use hides it.',
    hint: 'Forwarding moves results from EX/MEM — a load\u2019s result isn\u2019t there yet.',
  },
  {
    id: 'hazard-detection-compare',
    number: 6,
    chapterId: 'hazards-forwarding',
    title: 'What the Hazard Unit Compares',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'The ID-stage hazard detection unit primarily compares:',
    options: [
      'PC against branch target',
      'Source registers (rs1/rs2) against EX/MEM.rd and MEM/WB.rd',
      'Memory addresses for aliasing',
      'Opcode against microcode ROM',
    ],
    answer: 1,
    explanation:
      'Matching destination registers in the two later pipeline registers trigger forwarding mux selects (or the load-use stall). Everything else is downstream of those comparators.',
    hint: 'It watches for "you need what I\u2019m about to write".',
  },
  // Chapter 3 — branch-prediction
  {
    id: 'branch-loop-accuracy',
    number: 7,
    chapterId: 'branch-prediction',
    title: 'Loop Accuracy',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'A loop branch executes Taken 9 times then Not-Taken once (counter starts weakly-not-taken at 1). 2-bit predictor accuracy?',
    context: 'Predict taken iff counter ≥ 2; start counter = 1; simulate step by step',
    options: ['10/10', '8/10', '9/10', '5/10'],
    answer: 1,
    explanation:
      'Miss on entry (counter 1→2), hits while saturated at 3 (8 times), miss on exit (3→2). 8/10 correct — and always-taken static scores 9/10 here, a reminder predictors earn their keep on mixed patterns, not pure loops.',
    hint: 'Entry costs one, exit costs one — the middle is free.',
  },
  {
    id: 'branch-alternating-pattern',
    number: 8,
    chapterId: 'branch-prediction',
    title: 'Alternating Pattern',
    difficulty: 'Hard',
    type: 'scenario',
    prompt: 'One branch site alternates Taken, Not-Taken, Taken, Not-Taken… (12 outcomes). A local 2-bit predictor scores:',
    context: 'Counter starts at 1 (weak NT); it never reaches saturation against alternation',
    options: ['12/12', '6/12', '0/12', '11/12'],
    answer: 2,
    explanation:
      'The counter oscillates 1↔2, always predicting the opposite of the next outcome: 0/12. This is the textbook case for global-history predictors (gshare), which learn the alternation itself.',
    hint: 'Trace the counter: it flips prediction every single time — by construction, always wrong.',
  },
  {
    id: 'btb-role',
    number: 9,
    chapterId: 'branch-prediction',
    title: 'BTB\u2019s Job',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'The Branch Target Buffer exists to:',
    options: [
      'Store the program counter',
      'Provide the predicted target address immediately at fetch, without waiting for decode',
      'Replace the instruction cache',
      'Count mispredictions',
    ],
    answer: 1,
    explanation:
      'Prediction says taken/not-taken; the BTB says taken TO WHERE. Both must arrive in the fetch cycle or the pipeline stalls on every taken branch.',
    hint: 'Direction ≠ destination. BTB supplies destination.',
  },
  // Chapter 4 — superscalar-ooo
  {
    id: 'rob-retirement-order',
    number: 10,
    chapterId: 'superscalar-ooo',
    title: 'Retirement Order',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'Out-of-order execution completes instructions in random order. The reorder buffer retires them:',
    options: [
      'In completion order (fastest first)',
      'Strictly in program order, from the ROB head',
      'In reverse order',
      'As memory operations allow',
    ],
    answer: 1,
    explanation:
      'ROB retirement is in-order by construction — that is what preserves precise exceptions and the sequential illusion despite chaos behind it.',
    hint: 'Execution ≠ retirement. Only retirement must be ordered.',
  },
  {
    id: 'renaming-false-deps',
    number: 11,
    chapterId: 'superscalar-ooo',
    title: 'False Dependencies Erased',
    difficulty: 'Medium',
    type: 'mcq',
    prompt: 'Register renaming primarily eliminates which hazard classes?',
    options: ['RAW (true dependencies)', 'WAR and WAW (false dependencies)', 'Control hazards', 'Structural hazards'],
    answer: 1,
    explanation:
      'Each write gets a fresh physical register, so anti-dependencies (WAR) and output dependencies (WAW) vanish. True RAW dataflow remains — correctly.',
    hint: 'Renaming gives every writer a new name tag.',
  },
  {
    id: 'ipc-chain-limit',
    number: 12,
    chapterId: 'superscalar-ooo',
    title: 'The Serial Chain Ceiling',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'A pointer-chasing loop: each load\u2019s address depends on the previous load (latency 4 cycles/load). 8-wide superscalar sustains IPC of at most about:',
    context: 'Dependence chain: one load-start per 4 cycles, regardless of width',
    options: ['8', '4', '0.25 (one per 4 cycles)', '2'],
    answer: 2,
    explanation:
      'ILP here is 1/data-latency: a new load can start only every 4 cycles → IPC ≈ 0.25. Width cannot manufacture parallelism the program doesn\u2019t have.',
    hint: 'Width × nothing = nothing. The chain is the program.',
  },
  // Chapter 5 — caches-foundations
  {
    id: 'cache-address-split',
    number: 13,
    chapterId: 'caches-foundations',
    title: 'Address Split',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: '32-bit address 0x1234, 16 KB cache, 64 B blocks, 4-way set-associative. Index bits and set number?',
    context: 'Lines = 16384/64 = 256; sets = 256/4 = 64 → 6 index bits; block# = 0x1234>>6 = 72; set = 72 mod 64',
    options: ['6 index bits, set 8', '4 index bits, set 8', '6 index bits, set 72', '8 index bits, set 8'],
    answer: 0,
    explanation:
      'Offset = log2(64) = 6 bits. Sets = 64 → 6 index bits. Block number 72; 72 mod 64 = set 8. Tag = 72 ÷ 64 = 1.',
    hint: 'Sets first (64), then block# mod sets.',
  },
  {
    id: 'amat-three-percent',
    number: 14,
    chapterId: 'caches-foundations',
    title: 'AMAT Arithmetic',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'Hit time 1 ns, miss penalty 200 ns, miss rate 3%. AMAT?',
    context: 'AMAT = hitTime + missRate × missPenalty',
    options: ['7 ns', '6 ns', '201 ns', '3 ns'],
    answer: 0,
    explanation: 'AMAT = 1 + 0.03×200 = 1 + 6 = 7 ns. The 3% miss term contributes 6 of the 7.',
    hint: 'Miss term: 0.03 × 200 = 6.',
  },
  {
    id: 'conflict-miss-addresses',
    number: 15,
    chapterId: 'caches-foundations',
    title: 'Conflict Miss Pair',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'Direct-mapped cache, 1024 lines of 64 B. Accesses to byte addresses 0 and 65536 alternate. Every access misses because:',
    context: 'Block numbers 0 and 1024 both map to set 0 (1024 mod 1024 = 0)',
    options: [
      'Capacity: cache too small',
      'Conflict: both blocks compete for set 0 while 1023 sets idle',
      'Compulsory: first-touch only',
      'The cache is fully associative',
    ],
    answer: 1,
    explanation:
      'Both blocks hash to set 0 and evict each other forever despite 99.9% of sets being empty — the textbook conflict-miss signature. More ways (associativity) is the cure.',
    hint: 'Same set, different tags, forever.',
  },
  // Chapter 6 — memory-hierarchy
  {
    id: 'hierarchy-latency-order',
    number: 16,
    chapterId: 'memory-hierarchy',
    title: 'Latency Ladder',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'Rough latency order (fastest → slowest) is:',
    options: [
      'DRAM < L2 < L1 < registers',
      'Registers < L1 < L2 < LLC < DRAM < NVMe',
      'NVMe < DRAM < L3 < L1',
      'L1 < registers < L2 < DRAM',
    ],
    answer: 1,
    explanation:
      'Registers are fastest, then L1 (~4 cycles), L2, LLC, DRAM (~250 cycles), then SSD at microseconds — each tier 10–1000× the previous.',
    hint: 'Closer to the core = faster and smaller.',
  },
  {
    id: 'inclusive-llc-guarantee',
    number: 17,
    chapterId: 'memory-hierarchy',
    title: 'Inclusive LLC Contract',
    difficulty: 'Medium',
    type: 'mcq',
    prompt: 'An inclusive last-level cache guarantees:',
    options: [
      'Each line lives in exactly one level',
      'Every line in L1/L2 also exists in LLC',
      'No coherence traffic',
      'L1 is write-through only',
    ],
    answer: 1,
    explanation:
      'Inclusion = LLC is a superset of upper levels. Simple back-invalidation, paid for with duplicated capacity — modern server LLCs are often non-inclusive to reclaim it.',
    hint: 'Inclusive means superset, top-down.',
  },
  {
    id: 'prefetch-accuracy',
    number: 18,
    chapterId: 'memory-hierarchy',
    title: 'Prefetcher Accuracy',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'A prefetcher issues 100 prefetches; 30 are ever used. Its accuracy is:',
    context: 'accuracy = useful prefetches ÷ issued prefetches',
    options: ['30%', '70%', '100% coverage', '3%'],
    answer: 0,
    explanation:
      'Accuracy = 30/100 = 30%. The other 70 wasted bandwidth and polluted cache — on bandwidth-bound workloads that cost can exceed the latency saved.',
    hint: 'Useful ÷ issued.',
  },
  // Chapter 7 — coherence-mesi
  {
    id: 'mesi-read-sequence',
    number: 19,
    chapterId: 'coherence-mesi',
    title: 'MESI Sequence',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'Line starts Invalid everywhere. Core0 reads → Core1 reads → Core0 writes → Core1 reads. Final states (Core0, Core1)?',
    context: 'Simulate with BusRd / BusUpgr rules; simulator-verified sequence',
    options: ['S, S', 'M, I', 'E, S', 'M, S'],
    answer: 0,
    explanation:
      'C0 read: E. C1 read: BusRd downgrades both to S. C0 write: BusUpgr → C0=M, C1=I. C1 read: BusRd writes back (memory v2), both S. Final: S, S.',
    hint: 'Walk it: E/I → S/S → M/I → S/S.',
  },
  {
    id: 'mesi-busupgr-meaning',
    number: 20,
    chapterId: 'coherence-mesi',
    title: 'BusUpgr\u2019s Job',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'A core holding a line in Shared state must issue BusUpgr before writing because:',
    options: [
      'Shared data lives in memory only',
      'It must invalidate all other copies to become the exclusive owner before modifying',
      'The bus needs exercise',
      'Shared lines cannot be read',
    ],
    answer: 1,
    explanation:
      'Writes require exclusivity (Modified). BusUpgr announces intent and invalidates other S copies so the writer becomes sole owner.',
    hint: 'Many readers can coexist; only one writer may.',
  },
  {
    id: 'false-sharing-fix',
    number: 21,
    chapterId: 'coherence-mesi',
    title: 'False Sharing Fix',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'Two cores hammer adjacent counter variables in one 64 B line, scaling terribly. The standard fix:',
    options: [
      'Bigger caches',
      'Pad each counter to its own cache line (separate lines per core)',
      'Disable coherence',
      'Use bigger pages',
    ],
    answer: 1,
    explanation:
      'Adjacent variables share a line, so every increment steals it via BusRdX ping-pong. Aligning/padding each hot variable to its own 64 B line gives each core an uncontended line.',
    hint: 'Separate the variables onto separate lines.',
  },
  // Chapter 8 — riscv-case-study
  {
    id: 'riscv-add-encoding',
    number: 22,
    chapterId: 'riscv-case-study',
    title: 'Decode ADD',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'Word 0x007302B3. Opcode (bits[6:0]) = 0110011, funct3 = 000, funct7 = 0000000. The instruction is:',
    context: 'OP opcode + funct3 000 + funct7 0000000 = ADD (register-register)',
    options: ['ADD rd=5, rs1=6, rs2=7', 'SUB rd=5, rs1=6, rs2=7', 'ADDI rd=5, rs1=6, imm=7', 'SW rs2=7, 0(rs1=6)'],
    answer: 0,
    explanation:
      'Fields: rd=00101=5, rs1=00110=6, rs2=00111=7, funct3=000 with funct7=0000000 → ADD x5, x6, x7 (0x007302B3, encoder-verified).',
    hint: 'funct7 0 with funct3 0 under OP is ADD; 0100000 would be SUB.',
  },
  {
    id: 'riscv-addi-negative',
    number: 23,
    chapterId: 'riscv-case-study',
    title: 'Negative Immediate',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'ADDI x5, x6, −1 encodes its 12-bit immediate field as:',
    context: 'I-type imm[11:0], two\u2019s complement, sign-extended at decode',
    options: ['0x001', '0xFFF', '0x7FF', 'Immediates cannot be negative'],
    answer: 1,
    explanation:
      '−1 in 12-bit two\u2019s complement is 111111111111 = 0xFFF (full word 0xFFF30293 for ADDI x5,x6,−1, encoder-verified).',
    hint: 'All-ones is −1 in two\u2019s complement at any width.',
  },
  {
    id: 'riscv-load-store-discipline',
    number: 24,
    chapterId: 'riscv-case-study',
    title: 'Load-Store Discipline',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'In RISC-V, an ADD whose operand lives in memory must be written as:',
    options: [
      'ADD rd, rs1, [addr] (memory operand)',
      'LW tmp, addr(rs) then ADD rd, rs1, tmp — only LW/SW touch memory',
      'It is impossible',
      'Via a syscall',
    ],
    answer: 1,
    explanation:
      'Load-store architecture: memory is accessed only by LW/SW (and AMOs); the ALU sees registers only. This uniformity is what makes the pipeline simple.',
    hint: 'Memory ops are the only instructions allowed to touch memory.',
  },
];

export const archProblemById = new Map(archProblems.map((p) => [p.id, p]));

export function getArchProblem(id: string | undefined): ArchProblem | undefined {
  return id ? archProblemById.get(id) : undefined;
}

export function getAdjacentArchProblems(id: string): {
  previous?: ArchProblem;
  next?: ArchProblem;
} {
  const index = archProblems.findIndex((p) => p.id === id);
  if (index < 0) return {};
  return {
    previous: index > 0 ? archProblems[index - 1] : undefined,
    next: index < archProblems.length - 1 ? archProblems[index + 1] : undefined,
  };
}
