import type { ArchLesson } from './types';

export const riscvLesson: ArchLesson = {
  chapterId: 'riscv-case-study',
  hook: 'RISC-V is what happens when an ISA committee optimizes for teachability first — every field earns its place.',
  plainEnglish:
    'RISC-V is a small open instruction set: thirty-two registers, a few dozen instructions, fixed 32-bit encodings in clean fields — designed to be read, implemented, and extended by anyone.',
  objectives: [
    'Decode R/I/S/B instruction formats field by field',
    'Explain load-store discipline and base-plus-extensions strategy',
    'Compare RISC-V encoding philosophy against x86/ARM heritage',
  ],
  sections: [
    {
      title: 'Formats engineered for decode speed',
      body:
        'RV32I has six formats (R, I, S, B, U, J) sharing fixed field positions: opcode in bits [6:0] always; rd in [11:7] for R/I/U/J; rs1 in [19:15] nearly everywhere; funct3 in [14:12] selects the operation. Because opcode lives at fixed low bits, decoders identify the format within the first cycle, and sign-extension of immediates is the only per-format variance. The RISC-V lab below encodes and decodes real RV32I instructions bit by bit.',
      code: `ADD x5, x6, x7 (R-type):
funct7  rs2  rs1  funct3 rd  opcode
0000000 00111 00110  000   00101 0110011   = 0x007302B3
ADDI x5, x6, -1 (I-type):
imm[11:0]      rs1 funct3 rd   opcode
111111111111   00110  000  00101 0010011   = 0xFFF30293`,
    },
    {
      title: 'Load-store discipline and the base ISA bet',
      body:
        'Only LW/SW (and variants) touch memory; everything else is register-register. The base RV32I has ~40 instructions — deliberately incomplete. Capability arrives as ratified extensions (M multiply/divide, A atomics, F/D floats, C compressed, V vector): a chip implements exactly the subsets its market needs, and binaries advertise via attributes. Contrast x86: accreted since 1978, decode is a super-scalar CISC front-end translating to micro-ops conceptually similar to RISC-V\u2019s whole ISA.',
    },
    {
      title: 'Why open matters more than performance here',
      body:
        'RISC-V\u2019s royalty-free specification made it the default teaching and research ISA (generations of processors from coursework cores to server silicon) and a geopolitical hedge for industry. Performance is not the differentiator — ARM/x86 cores match or beat typical RISC-V implementations per watt today; the differentiator is implementability without licenses and a specification short enough to hold in your head. For a learner, that is the point: you can build a complete pipelined RISC-V core from this one lesson series\u2019 prerequisites.',
    },
    {
      title: 'Reading an encoding like a mechanic',
      body:
        'Decoding is mechanical: opcode says the format family; funct3/funct7 say the operation; register fields say the operands; immediates are sign-extended slices whose placement varies by format (S-type splits imm[11:5]/[4:0] around rs2; B-type scatters imm[12|10:5|4:1|11] for the branch target). Worked example in the lab: decode 0x00C585B3 field by field until the instruction reads itself. Encoding literacy — not memorized opcodes — is the durable skill, because pseudo-instructions (MV, RET, NOP) all dissolve into these fields.',
    },
  ],
  keyTakeaways: [
    'Fixed field positions (opcode low, rd/rs1 consistent) make decode fast and teachable.',
    'Load-store discipline: memory instructions are the only memory citizens.',
    'Base + extensions: a small frozen core, capability added by ratified modules.',
  ],
  pitfalls: [
    'Expecting x86-style memory operands (ADD [mem], reg) — RISC-V forces explicit LW before ALU ops.',
    'Reading immediates without sign extension: I-type −1 is 0xFFF, not 4095-as-positive.',
    'Confusing pseudo-instructions with real ones: MV is just ADDI rd, rs, 0 in a trench coat.',
  ],
  focusPoints: [
    'Opcode [6:0] always identifies format family first',
    'B-type immediate bits arrive scrambled by design (decode reassembles)',
    'Open spec → implementable by students; that is the revolution',
  ],
  quiz: [
    {
      question: 'In RV32I R-type encoding, the ADD operation is distinguished from SUB by:',
      options: ['Opcode', 'funct3', 'funct7', 'rd field'],
      answer: 2,
      explanation:
        'Both share opcode 0110011 and funct3 000; funct7 = 0000000 is ADD, 0100000 is SUB. Same datapath, modifier bit.',
    },
    {
      question: 'ADDI x5, x6, -1 encodes its immediate as:',
      options: ['0x001', '0xFFF (two\u2019s complement 12-bit)', '0x7FF', 'It cannot encode negatives'],
      answer: 1,
      explanation:
        'I-type immediates are 12-bit two\u2019s complement, sign-extended at decode: −1 = 111111111111 = 0xFFF.',
    },
    {
      question: 'RISC-V\u2019s core differentiator versus ARM/x86 for education and research is:',
      options: [
        'Raw performance per watt',
        'Royalty-free, implementable spec of teachable size',
        'Variable-length instructions',
        'A single privileged mode',
      ],
      answer: 1,
      explanation:
        'None of the incumbents can be implemented without licenses; RISC-V can be built by anyone, which is why coursework cores worldwide converge on it.',
    },
  ],
};
