'use client';

import React, { useEffect, useState } from 'react';
import { Cpu, FlaskConical, GitBranch, Grid3X3, Layers, Repeat } from 'lucide-react';
import { PipelineLab } from '../components/labs/PipelineLab';
import { CacheLab } from '../components/labs/CacheLab';
import { BranchLab } from '../components/labs/BranchLab';
import { CoherenceLab } from '../components/labs/CoherenceLab';
import { RiscvLab } from '../components/labs/RiscvLab';

type LabTab = 'pipeline' | 'cache' | 'branch' | 'coherence' | 'riscv';

const TABS: { id: LabTab; label: string; icon: React.ElementType; description: string }[] = [
  {
    id: 'pipeline',
    label: 'Pipeline Simulator',
    icon: Layers,
    description: 'Step IF→WB with forwarding on or off; count the bubbles you bought.',
  },
  {
    id: 'cache',
    label: 'Cache Simulator',
    icon: Grid3X3,
    description: 'Sets, ways, tags: run traces and watch hit rates and AMAT move.',
  },
  {
    id: 'branch',
    label: 'Branch Predictor',
    icon: GitBranch,
    description: 'Drive a 2-bit saturating counter through loop and alternating patterns.',
  },
  {
    id: 'coherence',
    label: 'MESI Coherence',
    icon: Repeat,
    description: 'Two cores, one line: BusRd, BusUpgr, BusRdX as you read and write.',
  },
  {
    id: 'riscv',
    label: 'RISC-V Codec',
    icon: Cpu,
    description: 'Encode and decode RV32I instructions field by field, bit by bit.',
  },
];

export function Lab() {
  const [tab, setTab] = useState<LabTab>('pipeline');

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('lab');
    if (
      requested === 'pipeline' ||
      requested === 'cache' ||
      requested === 'branch' ||
      requested === 'coherence' ||
      requested === 'riscv'
    ) {
      setTab(requested);
    }
  }, []);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-6 border-b pb-6" style={{ borderColor: 'var(--arch-border)' }}>
        <div
          className="mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
          style={{ borderColor: 'var(--arch-border)', color: 'var(--arch-primary)', backgroundColor: 'var(--arch-primary-soft)' }}
        >
          <FlaskConical className="h-3.5 w-3.5" />
          Microarchitecture workbench
        </div>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl" style={{ color: 'var(--arch-text)' }}>
          Run the pipeline. Break the cache.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--arch-muted)' }}>
          Five benches for the mechanisms lessons can only describe: overlapping stages, cache placement,
          branch guessing, cross-core agreement, and instruction encoding.
        </p>
      </div>

      <div className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="min-w-0 rounded-xl border p-3.5 text-left transition-colors"
              style={{
                borderColor: active ? 'var(--arch-primary)' : 'var(--arch-border)',
                backgroundColor: active ? 'var(--arch-primary-soft)' : 'var(--arch-surface)',
              }}
            >
              <span className="flex items-center gap-2 text-sm font-bold" style={{ color: active ? 'var(--arch-primary)' : 'var(--arch-text)' }}>
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </span>
              <span className="mt-1 block text-xs leading-relaxed" style={{ color: 'var(--arch-muted)' }}>
                {item.description}
              </span>
            </button>
          );
        })}
      </div>

      {tab === 'pipeline' && <PipelineLab />}
      {tab === 'cache' && <CacheLab />}
      {tab === 'branch' && <BranchLab />}
      {tab === 'coherence' && <CoherenceLab />}
      {tab === 'riscv' && <RiscvLab />}
    </div>
  );
}
