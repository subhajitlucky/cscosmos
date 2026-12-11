// RISC-V RV32I instruction encode/decode for the teaching subset used in the lab:
// R-type (ADD/SUB/AND/OR/XOR/SLT), I-type (ADDI/LW/JALR...), S-type (SW),
// B-type (BEQ/BNE/BLT/BGE). All encodings follow the RISC-V spec bit layouts.

export const OPCODE_OP = 0x33;
export const OPCODE_OP_IMM = 0x13;
export const OPCODE_LOAD = 0x03;
export const OPCODE_STORE = 0x23;
export const OPCODE_BRANCH = 0x63;

export interface RInstr {
  funct7: number;
  rs2: number;
  rs1: number;
  funct3: number;
  rd: number;
  opcode?: number;
}

export interface IInstr {
  imm: number;
  rs1: number;
  funct3: number;
  rd: number;
  opcode?: number;
}

export interface SInstr {
  imm: number;
  rs2: number;
  rs1: number;
  funct3: number;
  opcode?: number;
}

export interface BInstr {
  imm: number;
  rs2: number;
  rs1: number;
  funct3: number;
  opcode?: number;
}

export function encodeR({ funct7, rs2, rs1, funct3, rd, opcode = OPCODE_OP }: RInstr): number {
  return (
    ((funct7 & 0x7f) << 25) |
    ((rs2 & 0x1f) << 20) |
    ((rs1 & 0x1f) << 15) |
    ((funct3 & 0x7) << 12) |
    ((rd & 0x1f) << 7) |
    (opcode & 0x7f)
  ) >>> 0;
}

export function encodeI({ imm, rs1, funct3, rd, opcode = OPCODE_OP_IMM }: IInstr): number {
  return (
    (((imm & 0xfff) << 20) | ((rs1 & 0x1f) << 15) | ((funct3 & 0x7) << 12) | ((rd & 0x1f) << 7) | (opcode & 0x7f)) >>>
    0
  );
}

export function encodeS({ imm, rs2, rs1, funct3, opcode = OPCODE_STORE }: SInstr): number {
  const imm12 = imm & 0xfff;
  return (
    (((imm12 >> 5) & 0x7f) << 25) |
    ((rs2 & 0x1f) << 20) |
    ((rs1 & 0x1f) << 15) |
    ((funct3 & 0x7) << 12) |
    ((imm12 & 0x1f) << 7) |
    (opcode & 0x7f)
  ) >>> 0;
}

export function encodeB({ imm, rs2, rs1, funct3, opcode = OPCODE_BRANCH }: BInstr): number {
  const v = imm & 0x1fff;
  return (
    (((v >> 12) & 1) << 31) |
    (((v >> 5) & 0x3f) << 25) |
    ((rs2 & 0x1f) << 20) |
    ((rs1 & 0x1f) << 15) |
    ((funct3 & 0x7) << 12) |
    (((v >> 1) & 0xf) << 8) |
    (((v >> 11) & 1) << 7) |
    (opcode & 0x7f)
  ) >>> 0;
}

function signExtend(value: number, bits: number): number {
  const shift = 32 - bits;
  return (value << shift) >> shift;
}

export interface DecodedFields {
  opcode: number;
  rd: number;
  funct3: number;
  rs1: number;
  rs2: number;
  funct7: number;
  immI: number;
  immS: number;
  immB: number;
}

export function decodeFields(word: number): DecodedFields {
  const w = word >>> 0;
  const immI = signExtend((w >>> 20) & 0xfff, 12);
  const immS = signExtend((((w >>> 25) & 0x7f) << 5) | ((w >>> 7) & 0x1f), 12);
  const immB = signExtend(
    (((w >>> 31) & 1) << 12) |
      (((w >>> 7) & 1) << 11) |
      (((w >>> 25) & 0x3f) << 5) |
      (((w >>> 8) & 0xf) << 1),
    13,
  );
  return {
    opcode: w & 0x7f,
    rd: (w >>> 7) & 0x1f,
    funct3: (w >>> 12) & 0x7,
    rs1: (w >>> 15) & 0x1f,
    rs2: (w >>> 20) & 0x1f,
    funct7: (w >>> 25) & 0x7f,
    immI,
    immS,
    immB,
  };
}

export function toHex32(word: number): string {
  return `0x${(word >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

export function toBinary32(word: number): string {
  return (word >>> 0).toString(2).padStart(32, '0');
}

export const FUNCT3_OP: Record<number, string> = {
  0b000: 'ADD (funct7 0000000) / SUB (funct7 0100000)',
  0b001: 'SLL',
  0b010: 'SLT',
  0b011: 'SLTU',
  0b100: 'XOR',
  0b101: 'SRL / SRA (by funct7)',
  0b110: 'OR',
  0b111: 'AND',
};
