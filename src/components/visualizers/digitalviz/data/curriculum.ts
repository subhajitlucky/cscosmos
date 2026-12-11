export type DigitalLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type DigitalCategory =
  | 'Foundations'
  | 'Combinational Logic'
  | 'Sequential Logic'
  | 'Systems';

export interface DigitalChapter {
  id: string;
  number: number;
  title: string;
  category: DigitalCategory;
  difficulty: DigitalLevel;
  estimatedMinutes: number;
  summary: string;
  concepts: string[];
  prerequisites: string[];
  visualizerKey?: 'gates' | 'karnaugh' | 'adder' | 'sequential' | 'fsm';
}

export const digitalCategories: readonly (DigitalCategory | 'All')[] = [
  'All',
  'Foundations',
  'Combinational Logic',
  'Sequential Logic',
  'Systems',
] as const;

export const digitalChapters: DigitalChapter[] = [
  {
    id: 'gates-truth-tables',
    number: 1,
    title: 'Logic Gates & Truth Tables',
    category: 'Foundations',
    difficulty: 'Beginner',
    estimatedMinutes: 10,
    summary:
      'The seven basic gates as functions of bits: truth tables, the universal NAND/NOR gates, and how any switching function decomposes into AND/OR/NOT.',
    concepts: [
      'Bits as 0/1 signals and voltage conventions',
      'AND, OR, NOT, NAND, NOR, XOR, XNOR truth tables',
      'Universal gates: everything from NAND alone',
      'Reading a truth table as a complete specification',
    ],
    prerequisites: [],
    visualizerKey: 'gates',
  },
  {
    id: 'boolean-algebra',
    number: 2,
    title: 'Boolean Algebra & Simplification',
    category: 'Foundations',
    difficulty: 'Intermediate',
    estimatedMinutes: 12,
    summary:
      'Postulates and theorems (De Morgan, absorption, consensus), sum-of-products vs product-of-sums forms, and algebraic simplification before any drawing-peak tools.',
    concepts: [
      'Idempotence, annihilation, identity, complement',
      'De Morgan\u2019s laws and bubble pushing',
      'Sum of products (SOP) and product of sums (POS)',
      'Minterms, maxterms, and canonical forms',
    ],
    prerequisites: ['gates-truth-tables'],
  },
  {
    id: 'combinational-circuits',
    number: 3,
    title: 'Combinational Circuits: Adders, Multiplexers, Decoders',
    category: 'Combinational Logic',
    difficulty: 'Intermediate',
    estimatedMinutes: 14,
    summary:
      'Circuits whose outputs depend only on current inputs: half/full adders, ripple-carry chains, signed overflow, multiplexers as universal combinational blocks, and decoders.',
    concepts: [
      'Half adder vs full adder (sum = XOR, carry = majority)',
      'Ripple-carry addition and carry propagation',
      'Two\u2019s complement overflow detection',
      'Multiplexers, demultiplexers, and decoders as building blocks',
    ],
    prerequisites: ['gates-truth-tables', 'boolean-algebra'],
    visualizerKey: 'adder',
  },
  {
    id: 'karnaugh-maps',
    number: 4,
    title: 'Karnaugh Maps & Minimization',
    category: 'Combinational Logic',
    difficulty: 'Intermediate',
    estimatedMinutes: 12,
    summary:
      'Grouping adjacent minterms on a Gray-coded map to shrink SOP expressions: prime implicants, essential primes, and the Quine\u2013McCluskey tabular method behind the pictures.',
    concepts: [
      'K-map geometry: adjacency wraps on edges and corners',
      'Prime implicants and essential prime implicants',
      'Don\u2019t-care conditions as free grouping fuel',
      'Quine\u2013McCluskey: the same minimization, tabularized',
    ],
    prerequisites: ['boolean-algebra'],
    visualizerKey: 'karnaugh',
  },
  {
    id: 'latches-flipflops',
    number: 5,
    title: 'Latches & Flip-Flops',
    category: 'Sequential Logic',
    difficulty: 'Advanced',
    estimatedMinutes: 14,
    summary:
      'Memory from feedback: the SR latch (and its forbidden state), edge-triggered D/JK/T flip-flops, master-slave timing, and setup/hold discipline.',
    concepts: [
      'SR latch cross-coupled NOR gates and the invalid S=R=1 state',
      'Edge vs level triggering (why clocks are edges)',
      'D, JK, and T flip-flop characteristic tables',
      'Setup/hold windows and metastability intuition',
    ],
    prerequisites: ['gates-truth-tables', 'combinational-circuits'],
    visualizerKey: 'sequential',
  },
  {
    id: 'counters-registers',
    number: 6,
    title: 'Counters & Registers',
    category: 'Sequential Logic',
    difficulty: 'Advanced',
    estimatedMinutes: 14,
    summary:
      'Flip-flops composed into machines: ripple and synchronous counters, shift registers, universal registers, and the state tables that describe them.',
    concepts: [
      'Ripple (asynchronous) vs synchronous counters',
      'Modulo-2^n counting and terminal-count decode',
      'Shift registers: SISO/SIPO/PISO/PIPO taxonomies',
      'Register files as arrays of flip-flops with enables',
    ],
    prerequisites: ['latches-flipflops'],
    visualizerKey: 'sequential',
  },
  {
    id: 'fsm-design',
    number: 7,
    title: 'Finite State Machines',
    category: 'Sequential Logic',
    difficulty: 'Advanced',
    estimatedMinutes: 16,
    summary:
      'Mealy vs Moore machines, state diagrams as specifications, next-state/output tables, and a complete traffic-light controller designed from requirements to flip-flops.',
    concepts: [
      'States, inputs, transitions, outputs — the five-tuple',
      'Mealy (output depends on state+input) vs Moore (state only)',
      'State reduction: equivalent states and minimization intuition',
      'Traffic-light controller: specification → diagram → table → logic',
    ],
    prerequisites: ['latches-flipflops'],
    visualizerKey: 'fsm',
  },
  {
    id: 'datapath-basics',
    number: 8,
    title: 'Datapath Basics: ALU & Control',
    category: 'Systems',
    difficulty: 'Advanced',
    estimatedMinutes: 12,
    summary:
      'Where digital logic becomes a computer: the ALU as look-up-controlled combinational logic, register transfers, and the control signals that sequence a single-cycle datapath.',
    concepts: [
      'ALU operation selection via control lines',
      'Register-transfer notation (RTL) as executable pseudocode',
      'Datapath vs control unit separation',
      'Single-cycle execution: one instruction, one clock, all combinational paths settling',
    ],
    prerequisites: ['combinational-circuits', 'counters-registers'],
    visualizerKey: 'adder',
  },
];

export const digitalChapterById = new Map(digitalChapters.map((c) => [c.id, c]));

export function getDigitalChapter(id: string | undefined): DigitalChapter | undefined {
  return id ? digitalChapterById.get(id) : undefined;
}

export function getAdjacentDigitalChapters(id: string): {
  previous?: DigitalChapter;
  next?: DigitalChapter;
} {
  const index = digitalChapters.findIndex((c) => c.id === id);
  if (index < 0) return {};
  return {
    previous: index > 0 ? digitalChapters[index - 1] : undefined,
    next: index < digitalChapters.length - 1 ? digitalChapters[index + 1] : undefined,
  };
}
