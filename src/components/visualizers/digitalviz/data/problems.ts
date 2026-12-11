export type DigitalProblemDifficulty = 'Easy' | 'Medium' | 'Hard';
export type DigitalProblemType = 'mcq' | 'scenario';

export interface DigitalProblem {
  id: string;
  number: number;
  chapterId: string;
  title: string;
  difficulty: DigitalProblemDifficulty;
  type: DigitalProblemType;
  prompt: string;
  context?: string;
  options: string[];
  answer: number;
  explanation: string;
  hint: string;
}

export const digitalProblems: DigitalProblem[] = [
  // Chapter 1 — gates-truth-tables
  {
    id: 'nand-not-inputs-tied',
    number: 1,
    chapterId: 'gates-truth-tables',
    title: 'NOT From NAND',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'How do you build a NOT gate from a single NAND gate?',
    options: ['Leave one input floating', 'Tie both inputs together (feed A to both)', 'Swap the output wires', 'Ground one input'],
    answer: 1,
    explanation: 'With inputs tied, NAND(A,A) = NOT(A·A) = ¬A. Tying inputs is the universal-gate party trick behind NAND-only libraries.',
    hint: 'Make the AND collapse into a single literal.',
  },
  {
    id: 'xor-xnor-row',
    number: 2,
    chapterId: 'gates-truth-tables',
    title: 'Row-by-Row Outputs',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'Inputs A=1, B=0. What are XOR and XNOR outputs?',
    context: 'XOR = odd parity = 1 when inputs differ; XNOR is its negation',
    options: ['XOR 0, XNOR 1', 'XOR 1, XNOR 0', 'XOR 1, XNOR 1', 'XOR 0, XNOR 0'],
    answer: 1,
    explanation: 'Inputs differ, so XOR (inequality detector) = 1 and XNOR (equality) = 0.',
    hint: 'Inputs are different — follow the gate names.',
  },
  {
    id: 'alarm-xor-scenario',
    number: 3,
    chapterId: 'gates-truth-tables',
    title: 'Alarm Logic',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'An alarm should sound when motion XOR light changes state (exactly one sensor active). Both sensors active at once means:',
    context: 'Exactly-one-active is XOR\u2019s definition',
    options: ['Alarm sounds', 'No alarm — inputs equal, XOR = 0', 'Alarm sounds continuously', 'Undefined'],
    answer: 1,
    explanation: 'Both active → inputs equal → XOR output 0 → silent, per the exactly-one spec.',
    hint: 'Evaluate XOR on (1,1).',
  },
  // Chapter 2 — boolean-algebra
  {
    id: 'combining-theorem-apply',
    number: 4,
    chapterId: 'boolean-algebra',
    title: 'Combining in Action',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'Simplify F = X·Y + X·¬Y.',
    context: 'Factor X, then Y + ¬Y = 1',
    options: ['X·Y', 'X', 'Y', '1'],
    answer: 1,
    explanation: 'F = X·(Y + ¬Y) = X·1 = X. This is the combining theorem.',
    hint: 'Factor the common literal X.',
  },
  {
    id: 'demorgan-nor-form',
    number: 5,
    chapterId: 'boolean-algebra',
    title: 'De Morgan Rewrite',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'F = ¬(A ∨ B) rewritten with De Morgan is:',
    options: ['¬A ∨ ¬B', '¬A · ¬B', 'A · B', '¬A · B'],
    answer: 1,
    explanation: 'Negating an OR flips it to AND of negations: ¬(A∨B) = ¬A·¬B — exactly the NOR gate.',
    hint: 'Push the bubble through: OR becomes AND, bubbles appear on inputs.',
  },
  {
    id: 'sop-simplify-b',
    number: 6,
    chapterId: 'boolean-algebra',
    title: 'SOP Collapse',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'F(A,B) = Σm(1,3). Minimal form?',
    context: 'm1 = ¬A·B, m3 = A·B; factor B',
    options: ['A', '¬A·B', 'B', 'A⊕B'],
    answer: 2,
    explanation: '¬A·B + A·B = B·(¬A+A) = B. Both minterms share B=1.',
    hint: 'What literal is 1 in both minterms?',
  },
  // Chapter 3 — combinational-circuits
  {
    id: 'full-adder-110',
    number: 7,
    chapterId: 'combinational-circuits',
    title: 'Full Adder Row',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'A full adder receives a=1, b=1, cin=0. Sum and carry-out?',
    context: 'Sum = odd parity of the three inputs; carry = majority (≥ two 1s)',
    options: ['sum 1, carry 0', 'sum 0, carry 1', 'sum 1, carry 1', 'sum 0, carry 0'],
    answer: 1,
    explanation: 'Two ones: parity is even (sum 0), majority is satisfied (carry 1). 1+1+0 = 10 binary.',
    hint: 'Count the ones: two.',
  },
  {
    id: 'ripple-add-5-plus-3',
    number: 8,
    chapterId: 'combinational-circuits',
    title: 'Ripple-Carry Sum',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'A 4-bit ripple adder computes 0101 + 0011. Result bits and final carry?',
    context: '5 + 3 = 8 = 1000₂, fits in 4 bits with no carry-out',
    options: ['1000, carry 0', '0111, carry 1', '1000, carry 1', '0101, carry 0'],
    answer: 0,
    explanation: '5+3=8 → binary 1000, and since 8 < 16 there is no carry out of the MSB.',
    hint: 'Decimal first (5+3=8), then binary.',
  },
  {
    id: 'mux-universal-xor',
    number: 9,
    chapterId: 'combinational-circuits',
    title: 'Mux as XOR',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'A 4-to-1 mux computes F = A ⊕ B with selects (A,B). Data inputs d0..d3 (for AB = 00,01,10,11) must be:',
    context: 'dᵢ = F at select combination i; XOR is 0,1,1,0 by row',
    options: ['0,0,1,1', '0,1,1,0', '1,0,0,1', '0,1,0,1'],
    answer: 1,
    explanation:
      'F(00)=0, F(01)=1, F(10)=1, F(11)=0 → data inputs 0,1,1,0. The mux becomes a tiny truth-table evaluator.',
    hint: 'Write XOR\u2019s four rows in select order.',
  },
  // Chapter 4 — karnaugh-maps
  {
    id: 'kmap-group8-literals',
    number: 10,
    chapterId: 'karnaugh-maps',
    title: 'Group-of-8 Term',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'In a 4-variable K-map, a group of 8 cells eliminates how many variables?',
    context: 'Group size 2^k eliminates k variables (4 vars total)',
    options: ['1 variable (one literal left)', '2 variables (two literals left)', '3 variables (one literal left)', 'All 4 variables'],
    answer: 2,
    explanation:
      '8 = 2^3 eliminates 3 variables, leaving 1 literal — the biggest possible single-term simplification on a 4-var map.',
    hint: 'log2(8) = 3 eliminated; 4 − 3 = 1 remains.',
  },
  {
    id: 'kmap-notb-term',
    number: 11,
    chapterId: 'karnaugh-maps',
    title: 'Read the Group',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'F(A,B,C) = Σm(0,1,4,5). The minimal SOP is:',
    context: 'Minterms share B=0 (A and C vary across the group)',
    options: ['¬B', 'A', '¬B·¬C', 'C'],
    answer: 0,
    explanation:
      '000, 001, 100, 101: B is 0 in all four, A and C both vary — one group of 4 giving the single literal ¬B.',
    hint: 'Which variable is constant across all four minterms?',
  },
  {
    id: 'kmap-dontcare-help',
    number: 12,
    chapterId: 'karnaugh-maps',
    title: 'Don\u2019t-Cares Help',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'F = Σm(1,3) with don\u2019t-cares d(5,7) over (A,B,C). Minimal F?',
    context: 'With the don\u2019t-cares, all C=1 cells (1,3,5,7) can form one group of 4',
    options: ['¬A·C', 'C', 'B·C', '¬A·B'],
    answer: 1,
    explanation:
      'Including the don\u2019t-cares completes the C=1 half of the map: a single group of 4 → F = C. Without them you\u2019d need two terms.',
    hint: 'Don\u2019t-cares may join groups; they just don\u2019t have to be covered.',
  },
  // Chapter 5 — latches-flipflops
  {
    id: 'sr-latch-reset',
    number: 13,
    chapterId: 'latches-flipflops',
    title: 'SR Latch Reset',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'An SR latch holds Q=1. Inputs become S=0, R=1. New Q?',
    context: 'R=1 forces reset regardless of prior state',
    options: ['1 (holds)', '0 (reset)', 'X (invalid)', 'Toggles to 0 then back'],
    answer: 1,
    explanation: 'R asserted drives Q to 0. Only S=R=0 holds, and S=R=1 is the forbidden combination.',
    hint: 'R means\u2026 reset.',
  },
  {
    id: 'jk-toggle-down',
    number: 14,
    chapterId: 'latches-flipflops',
    title: 'JK Toggle Direction',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'A JK flip-flop with J=1, K=1 has Q=1. After the next clock edge Q becomes:',
    context: 'J=K=1 is JK\u2019s toggle mode: Q⁺ = ¬Q',
    options: ['1', '0', 'X', 'Unchanged'],
    answer: 1,
    explanation: 'Toggle flips the bit: ¬1 = 0. (For SR this input pair is forbidden instead.)',
    hint: 'JK\u2019s fourth mode is its whole reason to exist.',
  },
  {
    id: 'dff-edge-sampling',
    number: 15,
    chapterId: 'latches-flipflops',
    title: 'D Flip-Flop Sampling',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'A D input is 1 just before a rising clock edge, then drops to 0 mid-cycle. Between this edge and the next, Q equals:',
    context: 'Edge-triggered D: Q⁺ = D sampled ONLY at the rising edge',
    options: ['0 (follows D continuously)', '1 (sampled at the edge)', 'X (setup violation)', 'Toggle of previous Q'],
    answer: 1,
    explanation:
      'The flop snapshots D=1 at the edge and holds it all cycle; the mid-cycle change to 0 is invisible until the next rising edge.',
    hint: 'Edge-triggered means the value between edges is frozen.',
  },
  // Chapter 6 — counters-registers
  {
    id: 'ripple-counter-value',
    number: 16,
    chapterId: 'counters-registers',
    title: 'Ripple Counter State',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'A 4-bit ripple counter starts at 0000. After 13 clock pulses its outputs (Q3 Q2 Q1 Q0) read:',
    context: 'Binary counting: 13 = 1101₂',
    options: ['1101', '1011', '0110', '1110'],
    answer: 0,
    explanation: '13 in binary is 1101 (8+4+1). Ripple counters count exactly like binary increment, just with skew between bits.',
    hint: 'Count in binary: 13 = 8+4+0+1.',
  },
  {
    id: 'sync-counter-advantage',
    number: 17,
    chapterId: 'counters-registers',
    title: 'Why Synchronous Wins',
    difficulty: 'Medium',
    type: 'mcq',
    prompt: 'The main advantage of synchronous counters over ripple counters is:',
    options: [
      'They need no clock',
      'All flip-flops update simultaneously — no ripple skew/glitch windows between bits',
      'They count in decimal by default',
      'They use fewer flip-flops',
    ],
    answer: 1,
    explanation:
      'One shared clock + next-state logic computing every D/T input means all bits change after a single gate delay — outputs are always a coherent count, never a transient mix.',
    hint: 'Think about when each bit changes relative to the others.',
  },
  {
    id: 'piso-shift-out',
    number: 18,
    chapterId: 'counters-registers',
    title: 'PISO Shift-Out Order',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'A PISO register loads 1011 (MSB first) and shifts right, outputting the MSB first. Output bits in order:',
    context: 'PISO: parallel load, then serial shift-out, MSB first',
    options: ['1, 0, 1, 1', '1, 1, 0, 1', '0, 1, 1, 1', '1, 1, 1, 0'],
    answer: 0,
    explanation: 'Loaded word 1011 exits MSB-first: 1 (bit3), then 0, then 1, then 1.',
    hint: 'Read the loaded word left to right.',
  },
  // Chapter 7 — fsm-design
  {
    id: 'traffic-pedestrian',
    number: 19,
    chapterId: 'fsm-design',
    title: 'Pedestrian Request',
    difficulty: 'Easy',
    type: 'scenario',
    prompt: 'Traffic FSM (GREEN/YELLOW/RED; ped input: GREEN→YELLOW, YELLOW→RED, RED→RED). In GREEN with a pedestrian request asserted, the next state is:',
    context: 'Use the transition table from the lesson FSM',
    options: ['GREEN (ignore ped)', 'RED directly', 'YELLOW (begin safe transition)', 'Stay GREEN until tick'],
    answer: 2,
    explanation:
      'The ped input short-circuits GREEN\u2019s wait: GREEN → YELLOW so the light can proceed safely to RED for the crossing.',
    hint: 'Follow the ped edge out of GREEN.',
  },
  {
    id: 'moore-vs-mealy-output',
    number: 20,
    chapterId: 'fsm-design',
    title: 'Moore Output Timing',
    difficulty: 'Medium',
    type: 'mcq',
    prompt: 'The defining trait of a Moore machine is:',
    options: [
      'Outputs depend only on the current state',
      'Outputs depend on state AND current input',
      'It has no clock',
      'It always has fewer states than Mealy',
    ],
    answer: 0,
    explanation:
      'Moore outputs are a pure function of state (registered, glitch-free between edges). Mealy outputs also take the live input — faster response, glitch risk.',
    hint: 'Moore = output FROM state alone.',
  },
  {
    id: 'fsm-sequence-trace',
    number: 21,
    chapterId: 'fsm-design',
    title: 'Trace the Sequence',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'Traffic FSM starts in GREEN. Inputs tick, tick arrive in order. Final state?',
    context: 'GREEN --tick→ YELLOW --tick→ RED',
    options: ['GREEN', 'YELLOW', 'RED', 'Unreachable'],
    answer: 2,
    explanation: 'Two ticks walk GREEN→YELLOW→RED. The machine is in RED after the second tick.',
    hint: 'Walk the diagram twice.',
  },
  // Chapter 8 — datapath-basics
  {
    id: 'subtract-via-adder',
    number: 22,
    chapterId: 'datapath-basics',
    title: 'Subtract Through the Adder',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: 'Computing 5 − 3 in 4-bit two\u2019s complement via the adder (invert B, carry-in = 1): 0101 + 1101 = ?',
    context: '¬0011 = 1100; +1 carry-in makes 1101; 0101 + 1101 = 1 0010',
    options: ['0010 (result 2, carry-out 1)', '1110 (result −2)', '0101 (no change)', '0000'],
    answer: 0,
    explanation:
      '0101 + 1101 = 10010 → low 4 bits 0010 = 2, carry-out 1 (discarded for subtraction magnitude). One adder, both operations.',
    hint: 'Invert and add one: that IS subtraction in two\u2019s complement.',
  },
  {
    id: 'rtl-simultaneous-swap',
    number: 23,
    chapterId: 'datapath-basics',
    title: 'RTL Swap Semantics',
    difficulty: 'Easy',
    type: 'mcq',
    prompt: 'RTL statement "R1 ← R2, R2 ← R1" executed on one clock edge results in:',
    options: [
      'Both registers end with R1\u2019s old value',
      'R1 and R2 exchange values (all RHS read old values)',
      'A hardware error',
      'Only R1 changes',
    ],
    answer: 1,
    explanation:
      'Simultaneous transfers evaluate all right-hand sides on pre-edge values, so the pair swaps cleanly — a hardware behaviour with no sequential-software equivalent.',
    hint: 'Everything reads old values; everything updates together.',
  },
  {
    id: 'overflow-flags',
    number: 24,
    chapterId: 'datapath-basics',
    title: 'Overflow Flags',
    difficulty: 'Medium',
    type: 'scenario',
    prompt: '8-bit addition: (−128) + (−1) = 1000 0000 + 1111 1111. Flags after the operation?',
    context: 'Same-sign operands; result 0111 1111 (127) flips sign; carry-out = 1',
    options: [
      'Overflow 0, Carry 1',
      'Overflow 1, Carry 1',
      'Overflow 1, Carry 0',
      'Overflow 0, Carry 0',
    ],
    answer: 1,
    explanation:
      'Sum = 1 01111111 → carry-out 1, result +127. Both operands negative but result positive → signed overflow = 1. Carry and overflow are different flags answering different questions.',
    hint: 'Two negatives producing a positive = overflow, whatever the carry says.',
  },
];

export const digitalProblemById = new Map(digitalProblems.map((p) => [p.id, p]));

export function getDigitalProblem(id: string | undefined): DigitalProblem | undefined {
  return id ? digitalProblemById.get(id) : undefined;
}

export function getAdjacentDigitalProblems(id: string): {
  previous?: DigitalProblem;
  next?: DigitalProblem;
} {
  const index = digitalProblems.findIndex((p) => p.id === id);
  if (index < 0) return {};
  return {
    previous: index > 0 ? digitalProblems[index - 1] : undefined,
    next: index < digitalProblems.length - 1 ? digitalProblems[index + 1] : undefined,
  };
}
