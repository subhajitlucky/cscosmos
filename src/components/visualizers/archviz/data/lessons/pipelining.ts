import type { ArchLesson } from './types';

export const pipelineBasicsLesson: ArchLesson = {
  chapterId: 'pipeline-basics',
  hook: 'One instruction at a time is a glacier; five stages overlapped is a river.',
  plainEnglish:
    'Pipelining overlaps instruction execution like an assembly line: while one instruction computes, the next is already being fetched, so throughput rises without shortening any single instruction\u2019s journey.',
  objectives: [
    'Name the five stages and what each owns',
    'Compute ideal pipeline speedup and its fill/drain overhead',
    'Explain why stage registers make overlap safe',
  ],
  sections: [
    {
      title: 'Five stages, one instruction per stage',
      body:
        'The classic RISC pipeline splits execution into IF (instruction fetch), ID (decode + register read), EX (ALU/extend), MEM (data memory), and WB (writeback). Stage (pipeline) registers capture each instruction\u2019s in-flight state at boundaries, so all five stages work on different instructions simultaneously. Latency for one instruction is still five cycles; throughput approaches one completed instruction per cycle once the pipe is full — like a car wash: each car takes the same total time, but a finished car exits every station-interval.',
      code: `cycle:    1   2   3   4   5   6   7
ADD R1:   IF  ID  EX  MEM WB
ADD R4:       IF  ID  EX  MEM WB
SW  R5:           IF  ID  EX  MEM WB
BEQ:                  IF  ID  EX  MEM
completed by cycle 7: 3 instructions (vs 15 unpipelined)`,
    },
    {
      title: 'Speedup arithmetic: fill, drain, and the asymptote',
      body:
        'For n instructions through k stages, ideal cycles = k + (n − 1) versus n·k unpipelined, so speedup = n·k / (n + k − 1), approaching k as n grows. The +k−1 is pipeline fill/drain: cycle 1 completes nothing. Long instruction streams amortize it (100 instructions, 5 stages: 104 vs 500 cycles ≈ 4.8×); short bursts (exceptions, branches taken) repay it constantly — which is why real CPIs live between 1 and 2, not at the asymptote.',
    },
    {
      title: 'Why RISC made this natural',
      body:
        'Pipelining demands uniform stage times and simple, fixed-format instructions: load/store architecture (only LW/SW touch memory, in MEM), register-register ALU ops (EX does one thing), and delayed simplicity everywhere else. CISC instruction sets with variable lengths and memory-operand instructions make stage balancing miserable — the historical reason RISC won the pipeline era even where CISC later caught up by decoding into RISC-like micro-ops internally (which is exactly what modern x86 does).',
    },
    {
      title: 'Stage registers are the contract',
      body:
        'Between stages sit pipeline registers (IF/ID, ID/EX, EX/MEM, MEM/WB) holding everything downstream needs: decoded control signals, register numbers, immediate values, PC. They are what make forwarding, hazard detection, and flushes possible — control computed in ID rides along in the ID/EX register so EX/MEM/WB never re-decode. When students ask "how does WB know which register to write", the answer is always: it was carried there, stage by stage.',
    },
  ],
  keyTakeaways: [
    'Pipelining overlaps stages: latency stays k cycles, throughput → 1 instruction/cycle.',
    'Ideal cycles = n + k − 1; fill/drain is why short bursts underperform the asymptote.',
    'Uniform, simple instructions (RISC) are what make stages balanceable at all.',
  ],
  pitfalls: [
    'Claiming a 5-stage pipe is "5× faster" for a 4-instruction program — fill/drain eats the win (8 vs 20 cycles is only 2.5×).',
    'Confusing latency (one instruction\u2019s journey) with throughput (completions per cycle) — pipelining improves only the latter.',
  ],
  focusPoints: [
    'Cycles = k + (n−1) ideal; speedup → k as n → ∞',
    'Stage registers carry decoded control downstream',
    'Load-store + register-register ops are pipeline-shaped instructions',
  ],
  quiz: [
    {
      question: '100 independent instructions, 5-stage pipeline, no stalls. Total cycles?',
      options: ['100', '104', '500', '105'],
      answer: 1,
      explanation: 'Ideal pipelined cycles = n + k − 1 = 100 + 4 = 104 (fill 4 extra), versus 500 unpipelined.',
    },
    {
      question: 'Pipelining primarily improves:',
      options: ['Single-instruction latency', 'Backward compatibility', 'Throughput (completions per cycle)', 'Clock frequency'],
      answer: 2,
      explanation:
        'One instruction still takes five stages. What improves is steady-state throughput toward one completion per cycle.',
    },
    {
      question: 'Why do pipeline registers sit between stages?',
      options: [
        'To store the program text',
        'To carry decoded control and operands downstream so each stage only does its own job',
        'To save power',
        'To replace the register file',
      ],
      answer: 1,
      explanation:
        'Each stage register snapshots everything later stages need (decoded control, register numbers, values), making stages independent and forwardable.',
    },
  ],
};

export const hazardsLesson: ArchLesson = {
  chapterId: 'hazards-forwarding',
  hook: 'The assembly line\u2019s only real enemy is an instruction that needs a part the previous station hasn\u2019t finished making.',
  plainEnglish:
    'Hazards are moments when the next instruction needs a result, a port, or a branch outcome that isn\u2019t ready yet — forwarding shortens the wait, stalls pay it in bubbles.',
  objectives: [
    'Classify structural, data (RAW/WAR/WAW), and control hazards',
    'Trace forwarding paths EX/MEM→EX and MEM/WB→EX and the load-use exception',
    'Count stall bubbles for a dependent sequence with and without forwarding',
  ],
  sections: [
    {
      title: 'Three hazard species',
      body:
        'Structural: two stages want one resource the same cycle (unified memory for fetch and data access). Data: RAW (read-after-write, the true dependency), WAR (write-after-read, mostly an out-of-order problem), WAW (write-after-write, also OoO). Control: the next PC depends on a branch outcome not yet computed. In-order scalar pipelines mostly fight RAW and control; the other species graduate to main characters in superscalar/out-of-order designs.',
    },
    {
      title: 'Forwarding: bypass, don\u2019t wait',
      body:
        'Without forwarding, a consumer must wait until the producer writes the register file in WB. Forwarding wires the EX/MEM and MEM/WB pipeline registers back to the ALU inputs: when the ID-stage hazard detection unit sees EX/MEM.rd (or MEM/WB.rd) equals a source register, it selects the forwarded value instead of the register file. RAW stalls collapse from 2 bubbles to 0 for ALU producers — except loads, whose data exists only after MEM: load-use still costs exactly 1 bubble.',
      code: `ADD R1, R2, R3     # produces R1 at end of EX
ADD R4, R1, R5      # needs R1 in EX
forwarded:  EX/MEM.R1 → ALU input B   (0 bubbles)
no-forward: wait for WB writeback    (2 bubbles)
LW  R6, 0(R7)       # load
ADD R8, R6, R9      # load-use: 1 bubble even WITH forwarding`,
    },
    {
      title: 'Stalls, bubbles, and flushes are different payments',
      body:
        'A stall freezes pipeline registers (inserting a bubble/no-op) while waiting for the hazard to clear — safe and simple. A flush discards already-fetched wrong-path instructions after a taken branch resolves in EX — the control-hazard payment. Load-use stalls are neither: the consumer is held in ID while the load proceeds. Counting cycles honestly means counting bubbles per occurrence × frequency: CPI = base 1 + stall fraction, and every "optimization" is really a negotiation with this equation.',
    },
    {
      title: 'The hazard detection unit, in one breath',
      body:
        'Each cycle ID compares its source register numbers against EX/MEM.rd and MEM/WB.rd. Match with forwarding available → select the forwarded operand (and if the producer is a load in MEM, stall one cycle). No match → read the register file (whose writes commit in the first half of WB while reads happen in ID\u2019s second half — the classic half-cycle trick that makes back-to-back WB→ID dependency free). The whole unit is a few comparators and mux selects, replicated per operand.',
    },
  ],
  keyTakeaways: [
    'RAW is the in-order enemy; forwarding (EX/MEM, MEM/WB → ALU) erases ALU-producer stalls.',
    'Load-use is the irreducible 1-bubble stall even with perfect forwarding.',
    'Stalls freeze, flushes discard — different costs for data vs control hazards.',
  ],
  pitfalls: [
    'Claiming forwarding fixes load-use: the data does not exist until end of MEM, so one bubble is mandatory.',
    'Forgetting per-operand forwarding: a single instruction can need both paths (one operand forwarded, one from register file) simultaneously.',
  ],
  focusPoints: [
    'Forwarding paths: EX/MEM→EX (priority), MEM/WB→EX',
    'Register file write-first-half/read-second-half kills the WB→ID RAW case',
    'CPI arithmetic: base + Σ (hazard frequency × penalty)',
  ],
  quiz: [
    {
      question: 'ADD R1,… followed immediately by an instruction reading R1. WITH forwarding, stall bubbles inserted?',
      options: ['2 bubbles', '1 bubble', '0 bubbles', '3 bubbles'],
      answer: 2,
      explanation:
        'The ALU result is forwarded from EX/MEM directly into the consumer\u2019s EX stage — the classic case forwarding exists for.',
    },
    {
      question: 'LW R1,0(R2) followed immediately by ADD R3,R1,R4. WITH forwarding, bubbles?',
      options: ['0', '1 (load-use)', '2', '4'],
      answer: 1,
      explanation:
        'Load data exists only after MEM. The consumer must wait one cycle in ID — the load-use stall forwarding cannot remove.',
    },
    {
      question: 'A taken branch resolves in EX. The two instructions fetched behind it are:',
      options: [
        'Executed speculatively and kept',
        'Flushed (turned to bubbles) — they were fetched on the wrong path',
        'Stalled until WB',
        'Forwarded to the target',
      ],
      answer: 1,
      explanation:
        'Control hazard payment: instructions already in IF/ID are discarded. Delayed-branch architectures hide this by defining the shadow slots architecturally.',
    },
  ],
};

export const branchLesson: ArchLesson = {
  chapterId: 'branch-prediction',
  hook: 'Fetching the next instruction cannot wait for the branch to decide — so the CPU guesses, and pays when it guesses wrong.',
  plainEnglish:
    'Because fetch must run ahead, the CPU predicts branches before they resolve. A 2-bit counter per branch learns taken/not-taken patterns with hysteresis that forgives single surprises.',
  objectives: [
    'Explain why fetch forces prediction (control hazard) and its penalty arithmetic',
    'Simulate a 2-bit saturating counter through a trace',
    'Compare static taken, 1-bit, and 2-bit predictors; name what gshare adds',
  ],
  sections: [
    {
      title: 'The control hazard and its price',
      body:
        'The branch outcome is known only in EX, by which time IF and ID already hold the next two instructions — fetched from the fall-through path. If the branch is taken, those slots are flushed: 2 wasted cycles in the classic 5-stage pipe, more in deeper/wider machines. Fetch cannot simply wait (the pipeline would drain every branch), so hardware predicts now and corrects later. Expected penalty per branch = mispredict rate × flush depth — the two knobs every predictor design turns.',
    },
    {
      title: 'Two-bit saturating counters: hysteresis as a feature',
      body:
        'Each branch gets a 2-bit counter (0 strong-NT, 1 weak-NT, 2 weak-T, 3 strong-T); predict taken iff counter ≥ 2. Outcomes nudge the counter by one step toward saturation. A single contrary outcome flips the prediction only from a weak state — loops exiting once cost 1 mispredict, not a mode collapse. A 1-bit predictor (last outcome) mispredicts twice per loop transition; the extra bit is worth roughly half the mispredicts on loop-heavy code.',
      code: `counter: 0=strongNT 1=weakNT 2=weakT 3=strongT
taken → +1 (saturate 3)    not-taken → −1 (saturate 0)
predict taken iff counter ≥ 2

loop branch (T×9 then NT), start=1:
pred: NT T T T T T T T T T → miss,hit,hit...hit,miss(exit)
mispredicts: 2 of 10`,
    },
    {
      title: 'Where predictions live: BHT + BTB',
      body:
        'Counters live in a Branch History Table indexed by bits of the branch PC (a few bits of address, sometimes hashed with global history). The Branch Target Buffer caches target addresses so a predicted-taken branch fetches from the right place immediately, not just "taken somewhere". Return-address stacks handle the call/return special case nearly perfectly. Index aliasing (two branches sharing a counter) is the tax on small tables — and the motivation for tagged/hashed organizations.',
    },
    {
      title: 'Correlation: gshare and beyond',
      body:
        'Local counters cannot learn "this branch follows that one". Global-history predictors XOR the branch address with a shift register of recent outcomes (gshare) and index counters by the combination — capturing correlated branches (the classic if (a) { if (b) … } pattern). Tournament and perceptron predictors arbitrate between strategies. The spectrum trades table size and training latency for accuracy; modern cores combine several (TAGE is the state-of-the-art family). The Branch Lab here implements the 2-bit core you\u2019ll reason from.',
    },
  ],
  keyTakeaways: [
    'Fetch-ahead forces prediction; penalty = mispredict rate × flush depth.',
    '2-bit saturating counters beat 1-bit by requiring two contrary outcomes to flip a strong prediction.',
    'BTB supplies the target; history (gshare/TAGE) supplies the correlation local counters miss.',
  ],
  pitfalls: [
    'Predicting "taken = loop continues" with 1-bit and paying 2 mispredicts per loop entry/exit instead of ~1 total.',
    'Forgetting aliasing: distinct branches hashing to one counter train each other wrongly.',
  ],
  focusPoints: [
    'Strong/weak hysteresis: predict from counter ≥ 2',
    'BTB + RAS make predicted paths fetchable at full speed',
    'Alternating patterns are the local predictor\u2019s nemesis — history fixes them',
  ],
  quiz: [
    {
      question: 'A 2-bit counter sits at 3 (strongly taken). One not-taken outcome arrives. Next prediction?',
      options: ['Not taken (counter drops to 0)', 'Taken (counter 3→2, still predicts taken)', 'Taken, but counter resets to 1', 'Branch disabled'],
      answer: 1,
      explanation:
        'Saturating decrement: 3→2, still ≥2 so still predicts taken. That hysteresis is exactly why 2-bit beats 1-bit on loop exits.',
    },
    {
      question: 'Why can\u2019t the pipeline simply wait for the branch to resolve before fetching?',
      options: [
        'It can — stalls are free',
        'Fetch would idle every branch cycle, draining the pipeline (throughput collapse)',
        'The ALU forbids it',
        'Branches never resolve in EX',
      ],
      answer: 1,
      explanation:
        'Waiting serializes fetch behind EX resolution: the pipeline empties at every branch. Prediction keeps fetch busy and pays only on mispredicts.',
    },
    {
      question: 'An alternating T,NT,T,NT branch at one site mostly defeats:',
      options: ['A BTB', 'A return-address stack', 'A purely local 2-bit counter', 'The flush mechanism'],
      answer: 2,
      explanation:
        'The counter flip-flops between weak states and misses nearly every time. Global-history predictors (gshare) capture the alternation pattern itself.',
    },
  ],
};

export const superscalarLesson: ArchLesson = {
  chapterId: 'superscalar-ooo',
  hook: 'Once one instruction per cycle stops being enough, the CPU starts several — and spends the rest of its budget cleaning up their disagreements.',
  plainEnglish:
    'Superscalar issues several instructions per cycle; out-of-order execution lets ready ones run ahead while stragglers finish, with a reorder buffer promising the illusion of in-order retirement.',
  objectives: [
    'Distinguish issue width, pipeline depth, and sustained IPC',
    'Explain renaming, reservation stations, and the reorder buffer\u2019s three jobs',
    'Argue why speculation needs precise exceptions',
  ],
  sections: [
    {
      title: 'Width: more than one instruction per cycle',
      body:
        'A superscalar core fetches, decodes, and issues up to W instructions per cycle into parallel pipelines (multiple ALUs, multiple load/store ports). Sustained IPC is bounded by the minimum of issue width, dependence chains (ILP), and resource conflicts (ports, memory bandwidth). Real programs offer ILP of roughly 2–4 within a window of a few hundred instructions — issue widths of 4–6 with deep speculation harvest most of it, with brutal diminishing returns per added port.',
    },
    {
      title: 'Out-of-order core machinery',
      body:
        'Reservation stations hold dispatched instructions with their operands, issuing each to a functional unit the moment its inputs are ready (dataflow, not program order). The reorder buffer (ROB) tracks every in-flight instruction in program order and retires (commits) strictly from the head — preserves the illusion of sequential execution, including precise exceptions. Register renaming maps architectural registers onto a larger physical pool, erasing WAR/WAW false dependencies so only true RAW chains serialize execution.',
      code: `dispatch → reservation station (wait operands)
         → functional unit (execute when ready)
         → ROB entry (complete, awaiting retirement)
retire: ROB head only, in order, ≤W per cycle
rename: R1(v43) free-lists physical regs; no false WAW stalls`,
    },
    {
      title: 'Speculation\u2019s contract: precise exceptions',
      body:
        'Out-of-order cores execute past branches speculatively (predicted paths). If the prediction was wrong or a fault occurs mid-flight, younger instructions are squashed via the ROB — no architectural state (registers, memory) may show speculative effects before retirement. Precise exceptions mean the reported faulting PC and register state are exactly as if the program ran in order. Violate it and debuggers, signals, and page faults become nondeterministic lies — which is why ROB-based retirement is non-negotiable in the design.',
    },
    {
      title: 'The costs nobody puts in the brochure',
      body:
        'Complexity taxes everything: wakeup/select logic grows quadratically-ish with window size, renaming consumes physical registers and recovery snapshots, speculation wastes energy on wrong paths (and leaks secrets — Spectre/Meltdown are speculation side-channels made famous). Verification cost explodes combinatorially. The pragmatic frontier (4–6 wide, ~300-500 instruction windows) is an economic equilibrium between IPC harvested and watts/validation spent, revisited per process node by every vendor.',
    },
  ],
  keyTakeaways: [
    'IPC = min(issue width, available ILP, resource limits) — width alone buys little past ~4–6.',
    'Renaming kills false dependencies; ROB retirement restores in-order illusion + precise exceptions.',
    'Speculation is unchecked computation with rollback — powerful, and the root of transient-execution attacks.',
  ],
  pitfalls: [
    'Assuming IPC scales with width: dependence chains (pointer chasing, serial loops) cap real programs near 2–3 IPC.',
    'Forgetting that memory ordering is a correctness constraint, not a performance hint — loads/stores republicanize through store queues and memory disambiguation.',
  ],
  focusPoints: [
    'Reservation stations = dataflow execution; ROB = in-order commit',
    'Renaming converts WAR/WAW into free physical-register reuse',
    'Precise exceptions are the contract speculation must honor',
  ],
  quiz: [
    {
      question: 'What does the reorder buffer primarily guarantee?',
      options: [
        'Faster ALU execution',
        'In-order retirement/commit (and precise exceptions) despite out-of-order execution',
        'Cache coherence',
        'Branch prediction accuracy',
      ],
      answer: 1,
      explanation:
        'ROB retires from the head in program order: architectural state only advances in-order, so faults report exactly as sequential execution would.',
    },
    {
      question: 'Register renaming eliminates stalls caused by:',
      options: ['True RAW dependencies', 'WAR and WAW false dependencies', 'Load-use delays', 'Control hazards'],
      answer: 1,
      explanation:
        'Renaming maps each destination to a fresh physical register, so sequential writes to the same architectural register no longer serialize — only true dataflow (RAW) remains.',
    },
    {
      question: 'A 8-wide superscalar core running a pointer-chasing workload likely sustains IPC of:',
      options: ['8', 'Near 1', 'Exactly 4', 'Limited by memory latency, ~1'],
      answer: 3,
      explanation:
        'Each load depends on the previous pointer — a serial chain. Issue width is irrelevant when ILP ≈ 1 and latency chains dominate.',
    },
  ],
};
