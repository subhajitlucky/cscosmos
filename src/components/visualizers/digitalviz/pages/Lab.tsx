'use client';

import React, { useEffect, useState } from 'react';
import { CircuitBoard, FlaskConical, Grid3X3, Calculator, Repeat } from 'lucide-react';
import { GateLab } from '../components/labs/GateLab';
import { AdderLab } from '../components/labs/AdderLab';
import { KMapLab } from '../components/labs/KMapLab';
import { SequentialLab } from '../components/labs/SequentialLab';

type LabTab = 'gates' | 'adder' | 'karnaugh' | 'sequential';

const TABS: { id: LabTab; label: string; icon: React.ElementType; description: string }[] = [
  {
    id: 'gates',
    label: 'Gate Playground',
    icon: CircuitBoard,
    description: 'Flip inputs, watch lamps, and build XOR from NANDs alone.',
  },
  {
    id: 'adder',
    label: 'Ripple-Carry Adder',
    icon: Calculator,
    description: 'Step the carry chain bit by bit; overflow and carry-out flags live.',
  },
  {
    id: 'karnaugh',
    label: 'Karnaugh Minimizer',
    icon: Grid3X3,
    description: 'Click minterms; Quine–McCluskey returns the minimal SOP with groupings.',
  },
  {
    id: 'sequential',
    label: 'Flip-Flops & FSM',
    icon: Repeat,
    description: 'Clock edges, SR/D/JK/T behaviour, waveforms, and a traffic-light machine.',
  },
];

export function Lab() {
  const [tab, setTab] = useState<LabTab>('gates');

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('lab');
    if (requested === 'gates' || requested === 'adder' || requested === 'karnaugh' || requested === 'sequential') {
      setTab(requested);
    }
  }, []);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-6 border-b pb-6" style={{ borderColor: 'var(--dl-border)' }}>
        <div
          className="mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
          style={{ borderColor: 'var(--dl-border)', color: 'var(--dl-primary)', backgroundColor: 'var(--dl-primary-soft)' }}
        >
          <FlaskConical className="h-3.5 w-3.5" />
          Logic workbench
        </div>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl" style={{ color: 'var(--dl-text)' }}>
          Touch the gates. Clock the state.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--dl-muted)' }}>
          Four benches for the parts of digital logic that only make sense with your hands on them:
          gate behaviour, carry propagation, map minimization, and clocked state.
        </p>
      </div>

      <div className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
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
                borderColor: active ? 'var(--dl-primary)' : 'var(--dl-border)',
                backgroundColor: active ? 'var(--dl-primary-soft)' : 'var(--dl-surface)',
              }}
            >
              <span className="flex items-center gap-2 text-sm font-bold" style={{ color: active ? 'var(--dl-primary)' : 'var(--dl-text)' }}>
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </span>
              <span className="mt-1 block text-xs leading-relaxed" style={{ color: 'var(--dl-muted)' }}>
                {item.description}
              </span>
            </button>
          );
        })}
      </div>

      {tab === 'gates' && <GateLab />}
      {tab === 'adder' && <AdderLab />}
      {tab === 'karnaugh' && <KMapLab />}
      {tab === 'sequential' && <SequentialLab />}
    </div>
  );
}
