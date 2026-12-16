'use client';

import React, { useEffect, useState } from 'react';
import { FlaskConical, Layers, Route, TrendingUp } from 'lucide-react';
import { HeapMapLab } from '../components/labs/HeapMapLab';
import { AllocatorPathLab } from '../components/labs/AllocatorPathLab';
import { ThresholdLab } from '../components/labs/ThresholdLab';

type LabTab = 'heapmap' | 'path' | 'threshold';

const TABS: { id: LabTab; label: string; icon: React.ElementType; description: string }[] = [
  {
    id: 'heapmap',
    label: 'Heap Map',
    icon: Layers,
    description: 'Allocate and free against a living heap grid; fragmentation chart updates per operation.',
  },
  {
    id: 'path',
    label: 'Allocator Path',
    icon: Route,
    description: 'Drag the request size and watch the bin ladder light up with latency bars.',
  },
  {
    id: 'threshold',
    label: 'Threshold & Arenas',
    icon: TrendingUp,
    description: 'The mmap cliff on a log chart, plus per-thread arena contention.',
  },
];

export function Lab() {
  const [tab, setTab] = useState<LabTab>('heapmap');

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('lab');
    if (requested === 'heapmap' || requested === 'path' || requested === 'threshold') {
      setTab(requested);
    }
  }, []);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-6 border-b pb-6" style={{ borderColor: 'var(--mem-border)' }}>
        <div
          className="mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em]"
          style={{ borderColor: 'var(--mem-border)', color: 'var(--mem-primary)', backgroundColor: 'var(--mem-primary-soft)' }}
        >
          <FlaskConical className="h-3.5 w-3.5" />
          Allocator workbench
        </div>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl" style={{ color: 'var(--mem-text)' }}>
          Carve it. Fragment it. mmap it.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--mem-muted)' }}>
          Three benches for the mechanisms that decide where your bytes actually live:
          the heap grid itself, the routing ladder every request climbs, and the threshold where the heap ends.
        </p>
      </div>

      <div className="mb-6 grid gap-2 sm:grid-cols-3">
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
                borderColor: active ? 'var(--mem-primary)' : 'var(--mem-border)',
                backgroundColor: active ? 'var(--mem-primary-soft)' : 'var(--mem-surface)',
              }}
            >
              <span className="flex items-center gap-2 text-sm font-bold" style={{ color: active ? 'var(--mem-primary)' : 'var(--mem-text)' }}>
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </span>
              <span className="mt-1 block text-xs leading-relaxed" style={{ color: 'var(--mem-muted)' }}>
                {item.description}
              </span>
            </button>
          );
        })}
      </div>

      {tab === 'heapmap' && <HeapMapLab />}
      {tab === 'path' && <AllocatorPathLab />}
      {tab === 'threshold' && <ThresholdLab />}
    </div>
  );
}
