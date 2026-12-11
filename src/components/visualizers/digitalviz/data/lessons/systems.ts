import type { DigitalLesson } from './types';

export const fsmLesson: DigitalLesson = {
  chapterId: 'fsm-design',
  hook: 'A state machine is a diagram that remembers — every controller, protocol, and traffic light is one in costume.',
  plainEnglish:
    'A finite state machine has a finite set of named situations, moves between them on inputs, and that memory of \u201cwhere you are\u201d is all the past it keeps.',
  objectives: [
    'Distinguish Mealy from Moore machines and choose deliberately',
    'Design from requirements: states → transitions → output table → logic',
    'Reduce states by merging equivalent behaviour',
  ],
  sections: [
    {
      title: 'The five-tuple: what an FSM is',
      body:
        'An FSM is (states, inputs, outputs, transition function, output function) plus an initial state. At any moment it occupies exactly one state; an input event moves it along a labelled edge to the next state, possibly emitting an output. Moore machines emit outputs as a function of state alone (clean timing, outputs change on transition); Mealy machines also depend on the current input (faster response, outputs can glitch mid-cycle). The state diagram is the specification — everything downstream is transcription.',
      code: `Traffic light (Moore):
  GREEN --tick--> YELLOW --tick--> RED --tick--> GREEN
  ped input: GREEN→YELLOW (early), YELLOW→RED, RED→RED (hold)
outputs: state determines lamps r/y/g directly`,
    },
    {
      title: 'Design flow: words → states → table → logic',
      body:
        'Start from requirements sentences and underline verbs/nouns to find states and inputs. Draw the diagram before any equations. Transcribe to a state/output table (present state × inputs → next state, outputs). Assign encodings (binary with the fewest flip-flops, one-hot for speed/simplicity), derive next-state equations and output equations (K-maps earn their keep here), then implement with flip-flops + combinational logic. Unreachable/unspecified entries get don\u2019t-cares — which the minimizer may exploit, provided recovery from them is safe.',
    },
    {
      title: 'Mealy vs Moore is a timing decision',
      body:
        'Moore outputs depend only on the register state, so they are glitch-free between clock edges and easy to interface — at the cost of possibly needing an extra state (output changes only after entering the state). Mealy outputs react combinationally to inputs within the cycle — one state fewer, faster response, but outputs can pulse as inputs change mid-cycle and must be sampled carefully. Rule of thumb: Moore for control signals other synchronous logic consumes; Mealy when input-to-output latency inside the cycle is the point (e.g. handshake ACKs).',
    },
    {
      title: 'Minimization: when two states are secretly one',
      body:
        'States are equivalent if, for every possible input sequence, they produce identical outputs and move to equivalent states. Merging equivalents shrinks the machine; distinguishing inputs prove states apart. This is the same instinct as DFA minimization in theory-of-computation-land, applied to hardware: draw the implication table, mark distinguishable pairs, merge the rest. Unreachable states are deleted first — they cost flip-flops for behaviour that can never happen (unless power-up lands you there, hence self-starting design).',
    },
  ],
  keyTakeaways: [
    'FSM = states + inputs + transitions + outputs + initial state; the diagram is the spec.',
    'Moore: outputs from state only (clean, maybe +1 state). Mealy: outputs from state+input (faster, glitch-prone).',
    'Design flow: requirements → diagram → table → encoding → equations (K-maps) → flip-flops + gates.',
  ],
  pitfalls: [
    'Encoding-dependent bugs: unreachable encodings with no defined transitions can lock the machine forever — always define recovery.',
    'Mealy outputs feeding clock/enable pins directly: combinational glitches become spurious clock edges.',
    'Forgetting that inputs are sampled per clock: asynchronous inputs need synchronizers before the FSM sees them.',
  ],
  focusPoints: [
    'One-hot encoding trades flip-flops for trivial next-state/output logic — often worth it',
    'State reduction is DFA minimization wearing a hardware hat',
    'The traffic-light controller is the \u201chello world\u201d FSM — master its full design flow',
  ],
  quiz: [
    {
      question: 'A Moore machine\u2019s output is a function of:',
      options: ['State only', 'Input only', 'State and input', 'The clock phase'],
      answer: 0,
      explanation: 'Moore outputs depend solely on the current state — registered, glitch-free between edges. Mealy adds input dependence.',
    },
    {
      question: 'Two states are equivalent (mergeable) when:',
      options: [
        'They have the same name length',
        'For every input sequence they emit identical outputs and move to equivalent states',
        'They are visited equally often',
        'They share a flip-flop',
      ],
      answer: 1,
      explanation:
        'Equivalence is behavioural indistinguishability over all continuations — the DFA-minimization criterion applied to hardware states.',
    },
    {
      question: 'Why must self-starting recovery be designed into FSMs?',
      options: [
        'For aesthetics',
        'Power-up or upset can land the machine in an unused encoding; without recovery transitions it may lock up forever',
        'Flip-flops forget their state every cycle',
        'The clock stops in unused states',
      ],
      answer: 1,
      explanation:
        'Unused encodings are real voltages after power-on. Every such state must transition into the valid set on some input sequence, or one glitch bricks the controller.',
    },
  ],
};

export const datapathLesson: DigitalLesson = {
  chapterId: 'datapath-basics',
  hook: 'A datapath is a city plan for data: registers are buildings, buses are roads, and the muxes are the intersections.',
  plainEnglish:
    'A datapath is the hardware that moves and transforms data — registers, an ALU, and buses — while the control unit decides which road each cycle.',
  objectives: [
    'Read register-transfer notation as executable hardware pseudocode',
    'Explain the ALU as combinational logic steered by control lines',
    'Trace one instruction through a single-cycle datapath',
  ],
  sections: [
    {
      title: 'Register transfers: pseudocode that is hardware',
      body:
        'RTL statements like R1 ← R2 + R3 describe clocked hardware events: at the next clock edge, R1\u2019s flip-flops capture the adder\u2019s output. Conditional transfers (if C then R1 ← R2) and multiple simultaneous transfers (all RHS evaluated on old values, all launched together) have precise semantics that prevent the read-after-write surprises software engineers expect from sequential code. RTL is where algorithms become schematics without drawing a single gate.',
      code: `R1 ← R2 + R3        # both RHS read OLD values
R4 ← R1               # R4 gets OLD R1, even on the same clock
if (Z = 1) PC ← target  # conditional transfer`,
    },
    {
      title: 'The ALU: one block, many operations',
      body:
        'An ALU performs arithmetic/logical operations selected by a few control bits — the function table is a mux steered by Opcode. Add/subtract share the adder (invert B, carry-in = subtract select); shifts and logic ops are barrel/passthrough variants; flags (Zero, Carry, Overflow, Sign) are computed from the result and fed back to control. Adding an operation costs mux inputs, not a new datapath — which is why ISAs economize on operations and spend on addressing modes instead.',
      code: `SUB:  A + ¬B + 1   (carry-in = 1)  via the same adder
Zero flag Z = NOR of all result bits
Overflow = carry into MSB ⊕ carry out of MSB`,
    },
    {
      title: 'Datapath vs control: structure vs sequence',
      body:
        'The datapath is all the storage and operators (register file, ALU, PC, memory interface, buses and muxes). The control unit is a finite state machine (or hardwired decoder from the opcode) emitting the select/enable signals that choreograph one instruction per cycle in the single-cycle design. Splitting them is the foundational partition of computer architecture: datapath answers \u201cwhat can happen\u201d, control answers \u201cwhat happens now\u201d. Pipelining later splits the single cycle into stages — same blocks, overlapped in time.',
    },
    {
      title: 'One instruction, end to end',
      body:
        'Single-cycle execution of ADD R1, R2, R3: fetch reads memory at PC (PC increments), decode steers the register-file read ports to R2/R3 and the ALU to "+" via control, the adder settles combinationally, and at the clock edge R1\u2019s flip-flops capture the result while PC\u2019s next value (PC+4, or the branch target if taken) loads simultaneously. Every mux select that cycle came from the control FSM decoding the opcode — there is no software scheduling the wires.',
      code: `cycle: fetch → decode(opcode→controls)
       read regs R2, R3
       a1 = reg[R2], a2 = reg[R3]
       result = ALU(a1, a2, ADD)
edge:  reg[R1] ← result;  PC ← PC + 4`,
    },
  ],
  keyTakeaways: [
    'RTL describes clocked transfers with simultaneous-read-old semantics.',
    'The ALU is a mux-steered adder/logic block; flags are derived combinationally.',
    'Datapath (structure) vs control (sequence) is architecture\u2019s founding partition.',
  ],
  pitfalls: [
    'Reading RTL left-to-right as sequential assignments — transfers in one clock all read old values.',
    'Expecting the datapath to decide anything: without control signals it is inert copper and flip-flops.',
    'Forgetting flags are combinational outputs of the current operation — stale-flag bugs follow from sampling them a cycle late.',
  ],
  focusPoints: [
    'Control = FSM decoding opcode into mux/enable signals',
    'Subtraction reuses the adder (invert + carry-in) — datapaths economize',
    'Single-cycle simplicity is bought with the slowest instruction setting the clock period',
  ],
  quiz: [
    {
      question: 'In RTL, "R1 ← R2, R2 ← R1" in one clock cycle results in:',
      options: [
        'Sequential swap losing one value',
        'R1 and R2 exchange values (both read old values)',
        'Both become R1\u2019s successor',
        'A compile error in real hardware',
      ],
      answer: 1,
      explanation:
        'Simultaneous transfers sample old values, so the pair swaps cleanly — hardware parallelism that sequential software semantics would forbid.',
    },
    {
      question: 'How does one adder implement both ADD and SUB?',
      options: [
        'A separate subtractor block',
        'Feed ¬B with carry-in = 1 for SUB (two\u2019s complement)',
        'Negate the result afterwards with NOT gates only',
        'Swap operand order',
      ],
      answer: 1,
      explanation:
        'A − B = A + (¬B + 1) in two\u2019s complement; the carry-in pin selects add (0) vs subtract (1).',
    },
    {
      question: 'In a single-cycle datapath, the clock period must be at least:',
      options: [
        'One flip-flop delay',
        'The longest combinational path (fetch→decode→execute→writeback) plus setup',
        'The memory access time only',
        'Arbitrary — control stretches cycles',
      ],
      answer: 1,
      explanation:
        'Every signal must settle within the cycle: the critical path through memory, muxes, ALU, and register setup defines the minimum period.',
    },
  ],
};
