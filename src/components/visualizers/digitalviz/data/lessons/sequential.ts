import type { DigitalLesson } from './types';

export const latchesLesson: DigitalLesson = {
  chapterId: 'latches-flipflops',
  hook: 'Feedback is memory: wire a gate\u2019s output back to its input and a switch becomes a place to store a bit.',
  plainEnglish:
    'A latch stores one bit by feeding its output back to its input. A flip-flop adds a clock edge so the bit changes only at a precise instant, not the whole time you look away.',
  objectives: [
    'Explain SR latch hold/set/reset behaviour and the forbidden S=R=1 state',
    'Distinguish level-triggered latches from edge-triggered flip-flops',
    'Use D, JK and T characteristic tables to predict next Q',
  ],
  sections: [
    {
      title: 'The SR latch: two NORs, one bit of memory',
      body:
        'Cross-couple two NOR gates (output of each feeds an input of the other) and you get a bistable element. S=1 forces Q=1 (set); R=1 forces Q=0 (reset); S=R=0 holds whatever Q already was — the feedback loop remembers. S=R=1 drives both outputs to 0 simultaneously, breaking Q/Q\u0304 complementarity, and whichever input releases last wins the recovery race: undefined behaviour, hence \u201cforbidden\u201d. Real flip-flops are engineered so this state is unreachable or defined.',
      code: `SR latch (NOR):  S=1 → Q=1 (set)    R=1 → Q=0 (reset)
                 S=0,R=0 → Q holds    S=1,R=1 → INVALID`,
    },
    {
      title: 'From latch to flip-flop: the clock edge',
      body:
        'A level-triggered latch is transparent while its enable is high — data races through. Edge-triggered flip-flops sample inputs only at the active clock edge (↑ here): master-slave pairs (two latches, opposite phases) or true-edge structures enforce that Q changes once per cycle, snapshotting D at the instant of the edge. This discipline is what makes synchronous design possible: every register updates together, then combinational logic settles, then the next edge.',
      code: `D flip-flop:  Q(next) = D   at ↑clock,   else Q(next) = Q
Setup:  D stable ≥ tsu before edge
Hold:   D stable ≥ th after edge
→ violates either window and Q may go metastable`,
    },
    {
      title: 'The flip-flop family: D, JK, T',
      body:
        'D copies its input each edge (Q⁺ = D) — the register primitive. JK kills SR\u2019s forbidden state: J=1,K=1 means toggle (Q⁺ = ¬Q), making it a universal single-bit element (tie J=K=D gives a D flop; J=K=1 a T flip-flop). T alone (toggle when T=1) is the counter primitive: one T flip-flop divides frequency by two, chains of them count. Characteristic tables (current Q vs inputs → next Q) are the complete spec, exactly like gate truth tables but over time.',
      code: `JK:  J K | next Q        T: T=1 → toggle, T=0 → hold
     0 0 | Q (hold)       D: next Q = D (always)
     0 1 | 0 (reset)
     1 0 | 1 (set)
     1 1 | ¬Q (toggle)`,
    },
    {
      title: 'Why edges, windows, and metastability matter',
      body:
        'Sampling an asynchronous input near the clock edge can leave the first latch metastable — output neither clean 0 nor 1 for an unbounded (exponentially decaying) time. Design rules follow: meet setup/hold, synchronize external inputs with two-flop synchronizers (MTBF improves exponentially per extra flop), and never feed combinatorially-settled logic into a clock pin. Metastability cannot be eliminated, only made astronomically improbable — a rare case where "probably fine" is an engineering specification with numbers attached.',
    },
  ],
  keyTakeaways: [
    'Feedback creates memory: SR latch holds/set/resets, with S=R=1 forbidden.',
    'Flip-flops sample on edges only — synchronous design depends on that discipline.',
    'JK subsumes SR safely via toggle; D is the register workhorse; T is the counter atom.',
  ],
  pitfalls: [
    'Treating a latch as edge-triggered: while enable is high it follows the input (races) — flip-flops exist to fix exactly this.',
    'Feeding J=K=1 on an SR latch expecting toggle — SR has no toggle; that input is the forbidden state.',
    'Ignoring setup/hold: \u201cworks on my board\u201d at room temperature is metastability marketing.',
  ],
  focusPoints: [
    'Characteristic tables = truth tables over (Q, inputs) → Q⁺',
    'Master-slave / edge discipline is what makes pipelines and counters deterministic',
    'Two-flop synchronizers turn metastability probability into a budgetable number',
  ],
  quiz: [
    {
      question: 'SR latch currently Q=0. Inputs go S=0, R=0 (hold), then S=1. Final Q?',
      options: ['0', '1', 'X (invalid)', 'Unchanged — S alone does nothing'],
      answer: 1,
      explanation: 'S=1 sets Q=1 regardless of prior state. Hold (0,0) preserved 0, then set drove it high.',
    },
    {
      question: 'A D flip-flop samples D=1 at a rising edge; between edges D changes to 0. Q after the edge and before the next edge is:',
      options: ['0 (follows D continuously)', '1 (sampled at the edge, holds until the next)', 'X', 'Toggles each edge'],
      answer: 1,
      explanation: 'Edge-triggered D flops snapshot D only at ↑clock. Mid-cycle changes are ignored until the next rising edge.',
    },
    {
      question: 'JK flip-flop with J=1, K=1 and current Q=0: next Q after the edge?',
      options: ['0', '1', 'X', 'Unchanged (invalid state)'],
      answer: 1,
      explanation: 'J=K=1 is JK\u2019s toggle mode: Q⁺ = ¬Q = 1. This is the input combination that is forbidden for SR but defined for JK.',
    },
  ],
};

export const countersLesson: DigitalLesson = {
  chapterId: 'counters-registers',
  hook: 'A counter is flip-flops agreeing on what time it is — and one of the oldest machines in computing.',
  plainEnglish:
    'Chain flip-flops so each clock ticks a binary count upward. Registers are the same flip-flops holding words instead of counting them.',
  objectives: [
    'Trace ripple vs synchronous counter behaviour and ripple delay',
    'Design modulo-N counters with decode-and-reset',
    'Classify shift registers (SISO/SIPO/PISO/PIPO) and their serial/parallel uses',
  ],
  sections: [
    {
      title: 'Ripple counters: simple, skewed',
      body:
        'Feed clock into FF0, FF0\u2019s output as clock into FF1, and so on — each T flip-flop toggles half as often as its driver, producing binary counts at Q outputs. Ripple delay accumulates: bit k changes k propagations after the clock, so transient wrong values appear during settling (glitches you must not sample). Preset/clear pins break the chain for non-power-of-two moduli in ripple designs.',
      code: `T-FF chain (ripple, ↓clk):
clk:        _|‾|_|‾|_|‾|_|‾|_
Q0 (÷2):    ‾|_|‾|_|‾|_|‾|_|   toggles every clk
Q1 (÷4):    ‾‾‾|___|‾‾‾|___|
Q2 (÷8):    ‾‾‾‾‾‾|_____|‾‾‾‾‾
count = Q2 Q1 Q0  (binary increment per clk)`,
    },
    {
      title: 'Synchronous counters: one clock, designed next-state logic',
      body:
        'In synchronous counters every flip-flop shares the same clock; next-state logic (gates) computes each T or D input from current Q, so all bits update simultaneously after one gate delay, independent of width. A modulo-N counter adds decode of the terminal count feeding synchronous clear/load. This is the standard form in real hardware — the ripple version survives mainly as frequency dividers where skew is harmless.',
    },
    {
      title: 'Shift registers: motion as function',
      body:
        'Wire Q of each stage to D of the next and bits march one stage per clock: SISO (serial in/out — delay lines), SIPO (parallel read-out — serial-to-parallel conversion, UART receivers), PISO (parallel load, serial transmit — UART senders), PIPO (plain register). Bidirectional variants shift left/right under control. Universal shift registers combine load/shift/hold in one cell. Registers in datapaths are PIPO arrays with enables and muxed input sources.',
      code: `SISO shift right, serial in = 1,1,0,1:
clk1: [1][ ][ ][ ]
clk2: [1][1][ ][ ]
clk3: [0][1][1][ ]
clk4: [1][0][1][1]  → first bit exits next clk`,
    },
    {
      title: 'Counters as specifications: state tables',
      body:
        'Any counter is an FSM whose states are the counts. Designing one means: choose encoding (natural binary, BCD, Gray), write the state/next-state table, derive excitation logic (T or D per flip-flop), and handle unused states (self-starting design so power-up garbage recovers into the sequence). This is the same method the FSM lesson generalizes — counters are FSMs that got a promotion.',
    },
  ],
  keyTakeaways: [
    'Ripple counters are simple but skew accumulates bit-to-bit; synchronous counters update all bits after one logic delay.',
    'Modulo-N comes from decode-and-reset/load of the terminal count.',
    'Shift-register taxonomy (SISO/SIPO/PISO/PIPO) is just where bits enter and leave the chain.',
  ],
  pitfalls: [
    'Sampling ripple-counter outputs mid-propagation reads transient wrong values (clock-domain hazard).',
    'Forgetting unused-state recovery: a modulo-6 binary counter powers up in states 6/7 unless designed to self-correct.',
    'Confusing enable with clock gating by AND-ing clock with data — glitches; use the flip-flop\u2019s enable/clock-enable pin instead.',
  ],
  focusPoints: [
    'T flip-flop + ÷2 clock = frequency divider; n stages = ÷2^n',
    'Synchronous = one clock, next-state logic does the thinking',
    'Every counter is an FSM with a numeric state encoding',
  ],
  quiz: [
    {
      question: 'A ripple counter\u2019s Q2 output toggles once every ____ input clocks.',
      options: ['2', '4', '8', 'It depends on load'],
      answer: 2,
      explanation: 'Q0 divides by 2, Q1 by 4, Q2 by 8 — each stage halves frequency again (2^3 = 8).',
    },
    {
      question: 'A synchronous mod-6 counter differs from a ripple counter mainly in that:',
      options: [
        'It uses no flip-flops',
        'All flip-flops share one clock and update simultaneously via next-state logic',
        'It counts in Gray code only',
        'It needs no decode logic',
      ],
      answer: 1,
      explanation:
        'Synchronous design clocks every flop together; combinational logic computes each D/T input. No ripple skew, at the cost of that logic.',
    },
    {
      question: 'A PISO shift register\u2019s defining trait is:',
      options: [
        'Serial output only',
        'Parallel load, serial shift-out (one bit per clock)',
        'No clock input',
        'It stores analog values',
      ],
      answer: 1,
      explanation:
        'PISO loads all bits in parallel, then shifts them out serially — the UART transmitter structure.',
    },
  ],
};
