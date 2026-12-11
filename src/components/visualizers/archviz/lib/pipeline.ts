// Classic 5-stage pipeline (IF/ID/EX/MEM/WB) simulator with forwarding control.
// Deterministic and dependency-driven: register read/write sets decide RAW stalls.
// Value-ready rules: with forwarding, a producer's result is available at the START
// of the next cycle after its EX stage (loads: after MEM). Without forwarding, only
// after WB. Resources (each stage) accept one instruction per cycle.

export interface PipelineInstruction {
  id: string;
  text: string;
  reads: string[];
  writes: string[];
  isLoad?: boolean;
}

export type StageName = 'IF' | 'ID' | 'EX' | 'MEM' | 'WB';
export const STAGES: StageName[] = ['IF', 'ID', 'EX', 'MEM', 'WB'];

export interface PlacedInstruction {
  instruction: PipelineInstruction;
  /** Start cycle (1-based) per stage. */
  stages: Record<StageName, number>;
  /** Stall bubbles inserted before EX due to data hazards. */
  stallsBeforeEx: number;
}

export interface PipelineResult {
  placed: PlacedInstruction[];
  totalCycles: number;
  stallCycles: number;
  /** Ideal cycles with no hazards: first issue + 4 drain. */
  idealCycles: number;
}

export function simulatePipeline(
  instructions: PipelineInstruction[],
  opts: { forwarding: boolean },
): PipelineResult {
  const resourceFree = new Map<StageName, number>();
  const placed: PlacedInstruction[] = [];
  const readyAt = new Map<string, number>(); // reg -> earliest cycle its value can be consumed in EX

  const nextFree = (stage: StageName, earliest: number): number => {
    const free = resourceFree.get(stage) ?? 1;
    return Math.max(earliest, free);
  };

  for (const instr of instructions) {
    const prevIf = placed.length > 0 ? placed[placed.length - 1].stages.IF : 0;
    const ifCycle = nextFree('IF', prevIf + 1);
    resourceFree.set('IF', ifCycle + 1);
    const idCycle = nextFree('ID', ifCycle + 1);
    resourceFree.set('ID', idCycle + 1);

    // Data-ready constraint for EX entry.
    let dataReady = idCycle + 1;
    for (const reg of instr.reads) {
      const ready = readyAt.get(reg);
      if (ready !== undefined) dataReady = Math.max(dataReady, ready);
    }
    const exStart = nextFree('EX', Math.max(idCycle + 1, dataReady));
    resourceFree.set('EX', exStart + 1);
    const memStart = nextFree('MEM', exStart + 1);
    resourceFree.set('MEM', memStart + 1);
    const wbStart = nextFree('WB', memStart + 1);
    resourceFree.set('WB', wbStart + 1);

    const stallsBeforeEx = exStart - (idCycle + 1);
    placed.push({
      instruction: instr,
      stages: { IF: ifCycle, ID: idCycle, EX: exStart, MEM: memStart, WB: wbStart },
      stallsBeforeEx,
    });

    // Publish write readiness for consumers.
    for (const reg of instr.writes) {
      const ready = opts.forwarding
        ? (instr.isLoad ? memStart + 1 : exStart + 1)
        : wbStart + 1;
      readyAt.set(reg, ready);
    }
  }

  const totalCycles =
    placed.length === 0 ? 0 : Math.max(...placed.map((p) => p.stages.WB));
  const stallCycles = placed.reduce((sum, p) => sum + p.stallsBeforeEx, 0);
  const idealCycles = instructions.length === 0 ? 0 : instructions.length + 4;
  return { placed, totalCycles, stallCycles, idealCycles };
}

export const PIPELINE_PRESETS: Record<string, { label: string; instructions: PipelineInstruction[] }> = {
  independent: {
    label: 'Independent ALU ops',
    instructions: [
      { id: 'i1', text: 'ADD R1,R2,R3', reads: ['R2', 'R3'], writes: ['R1'] },
      { id: 'i2', text: 'SUB R4,R5,R6', reads: ['R5', 'R6'], writes: ['R4'] },
      { id: 'i3', text: 'AND R7,R8,R9', reads: ['R8', 'R9'], writes: ['R7'] },
      { id: 'i4', text: 'OR R10,R11,R12', reads: ['R11', 'R12'], writes: ['R10'] },
    ],
  },
  dependent: {
    label: 'RAW chain (forwarding showcase)',
    instructions: [
      { id: 'i1', text: 'ADD R1,R2,R3', reads: ['R2', 'R3'], writes: ['R1'] },
      { id: 'i2', text: 'ADD R4,R1,R5', reads: ['R1', 'R5'], writes: ['R4'] },
      { id: 'i3', text: 'XOR R6,R4,R1', reads: ['R4', 'R1'], writes: ['R6'] },
      { id: 'i4', text: 'SUB R7,R6,R2', reads: ['R6', 'R2'], writes: ['R7'] },
    ],
  },
  loadUse: {
    label: 'Load-use dependency',
    instructions: [
      { id: 'i1', text: 'LW R1,0(R2)', reads: ['R2'], writes: ['R1'], isLoad: true },
      { id: 'i2', text: 'ADD R3,R1,R4', reads: ['R1', 'R4'], writes: ['R3'] },
      { id: 'i3', text: 'SW R3,8(R5)', reads: ['R3', 'R5'], writes: [] },
    ],
  },
};
