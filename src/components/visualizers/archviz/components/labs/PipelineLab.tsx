'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { PIPELINE_PRESETS, simulatePipeline, STAGES, type StageName } from '../../lib/pipeline';

const STAGE_COLORS: Record<StageName, string> = {
  IF: '#7c3aed',
  ID: '#2563eb',
  EX: '#059669',
  MEM: '#d97706',
  WB: '#db2777',
};

export function PipelineLab() {
  const [presetId, setPresetId] = useState<string>('dependent');
  const [forwarding, setForwarding] = useState(true);
  const [cycle, setCycle] = useState(1);
  const [playing, setPlaying] = useState(false);

  const preset = PIPELINE_PRESETS[presetId];
  const result = useMemo(
    () => simulatePipeline(preset.instructions, { forwarding }),
    [preset, forwarding],
  );
  const totalCycles = result.totalCycles;

  useEffect(() => {
    setCycle(1);
    setPlaying(false);
  }, [presetId, forwarding]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setCycle((c) => {
        if (c >= totalCycles) {
          setPlaying(false);
          return c;
        }
        return c + 1;
      });
    }, 900);
    return () => clearInterval(id);
  }, [playing, totalCycles]);

  const stageAt = (placed: (typeof result.placed)[number], cy: number): StageName | 'stall' | null => {
    for (const st of STAGES) {
      if (placed.stages[st] === cy) return st;
    }
    if (cy > placed.stages.ID && cy < placed.stages.EX) return 'stall';
    return null;
  };

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {Object.entries(PIPELINE_PRESETS).map(([id, p]) => (
          <button
            key={id}
            type="button"
            onClick={() => setPresetId(id)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
              presetId === id
                ? 'border-violet-500 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                : 'border-border text-muted-foreground hover:bg-muted/50'
            }`}
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setForwarding((v) => !v)}
          aria-pressed={forwarding}
          className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
            forwarding
              ? 'border-violet-500 bg-violet-500/10 text-violet-700 dark:text-violet-300'
              : 'border-border text-muted-foreground hover:bg-muted/50'
          }`}
        >
          Forwarding: {forwarding ? 'ON' : 'OFF'}
        </button>
      </div>

      <div className="mobile-scroll-x overflow-x-auto rounded-xl border p-4" style={{ borderColor: 'var(--arch-border)', backgroundColor: 'var(--arch-surface)' }}>
        <table className="border-collapse font-mono text-[11px]">
          <thead>
            <tr>
              <th className="p-1.5 text-left font-bold" style={{ color: 'var(--arch-muted)' }}>instr</th>
              {Array.from({ length: totalCycles }, (_, i) => (
                <th
                  key={i}
                  className={`p-1.5 text-center font-bold ${cycle === i + 1 ? 'text-violet-600 dark:text-violet-300' : ''}`}
                  style={{ color: cycle === i + 1 ? undefined : 'var(--arch-muted)' }}
                >
                  {i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.placed.map((placed) => (
              <tr key={placed.instruction.id}>
                <td className="p-1.5 font-bold whitespace-nowrap" style={{ color: 'var(--arch-text)' }}>
                  {placed.instruction.text}
                </td>
                {Array.from({ length: totalCycles }, (_, i) => {
                  const cy = i + 1;
                  const st = stageAt(placed, cy);
                  const isNow = cy === cycle;
                  if (st === null) {
                    return <td key={cy} className="p-1"><span className="block h-7 rounded-md border border-dashed border-border/60" /></td>;
                  }
                  if (st === 'stall') {
                    return (
                      <td key={cy} className="p-1">
                        <span
                          className={`flex h-7 items-center justify-center rounded-md border border-dashed border-rose-400 text-[9px] font-bold text-rose-500 ${isNow ? 'ring-2 ring-rose-400' : ''}`}
                        >
                          stall
                        </span>
                      </td>
                    );
                  }
                  return (
                    <td key={cy} className="p-1">
                      <span
                        className={`flex h-7 items-center justify-center rounded-md text-[10px] font-black text-white transition-all ${isNow ? 'arch-pulse scale-110 ring-2 ring-violet-400' : ''}`}
                        style={{ backgroundColor: STAGE_COLORS[st] }}
                      >
                        {st}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setCycle(1);
            }}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            aria-label="Reset to cycle 1"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={cycle <= 1}
            onClick={() => {
              setPlaying(false);
              setCycle((c) => Math.max(1, c - 1));
            }}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
            aria-label="Previous cycle"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="range"
            min={1}
            max={totalCycles}
            value={cycle}
            onChange={(e) => {
              setPlaying(false);
              setCycle(Number(e.target.value));
            }}
            className="flex-1 max-w-xs accent-violet-600"
            aria-label="Cycle"
          />
          <button
            type="button"
            disabled={cycle >= totalCycles}
            onClick={() => {
              setPlaying(false);
              setCycle((c) => Math.min(totalCycles, c + 1));
            }}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
            aria-label="Next cycle"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (cycle >= totalCycles) setCycle(1);
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold transition-colors"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {playing ? 'Pause' : cycle >= totalCycles ? 'Replay' : 'Play'}
          </button>
          <span className="font-mono text-xs ml-auto" style={{ color: 'var(--arch-muted)' }}>
            cycle {cycle}/{totalCycles} · stalls {result.stallCycles} · ideal {result.idealCycles}
          </span>
        </div>
      </div>

      <p className="text-xs leading-relaxed" style={{ color: 'var(--arch-muted)' }}>
        {forwarding
          ? 'Forwarding ON: ALU results bypass the register file (EX/MEM→EX, MEM/WB→EX). Only load-use dependencies still stall — watch the dependent preset flow with zero bubbles.'
          : 'Forwarding OFF: every RAW consumer waits for the producer\u2019s WB writeback — watch the stall bubbles pile up, especially in the dependent chain.'}
      </p>
    </div>
  );
}
