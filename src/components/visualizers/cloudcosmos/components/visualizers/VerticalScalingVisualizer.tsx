'use client';

import { useState } from 'react';
import { Cpu, Minus, Plus } from 'lucide-react';
import { motion } from 'framer-motion';

const TIERS = [
  { name: 't3.micro', cpu: 1, ram: 1, size: 0.78 },
  { name: 't3.medium', cpu: 2, ram: 4, size: 0.92 },
  { name: 't3.large', cpu: 4, ram: 8, size: 1.06 },
  { name: 't3.2xlarge', cpu: 8, ram: 32, size: 1.2 },
];

export function VerticalScalingVisualizer() {
  const [tier, setTier] = useState(1);

  const downgrade = () => setTier((current) => Math.max(0, current - 1));
  const upgrade = () =>
    setTier((current) => Math.min(TIERS.length - 1, current + 1));

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={downgrade}
          disabled={tier === 0}
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-3 py-1.5 text-[10px] font-bold text-foreground transition-colors hover:border-primary/40 disabled:opacity-40"
        >
          <Minus className="h-3 w-3" aria-hidden="true" /> Downgrade
        </button>
        <span className="font-mono text-[11px] font-bold text-primary">
          {TIERS[tier].name}
        </span>
        <button
          type="button"
          onClick={upgrade}
          disabled={tier === TIERS.length - 1}
          className="inline-flex items-center gap-1 rounded-xl border border-primary/40 bg-primary/10 px-3 py-1.5 text-[10px] font-bold text-primary transition-colors hover:bg-primary/20 disabled:opacity-40"
        >
          Upgrade <Plus className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>

      <div className="flex h-44 w-full items-center justify-center">
        <motion.div
          key={tier}
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: TIERS[tier].size, opacity: 1 }}
          className="relative rounded-[2rem] border-4 border-primary bg-primary/10 p-7 shadow-xl"
        >
          <Cpu className="h-12 w-12 text-primary" aria-hidden="true" />
          <div className="absolute -right-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-primary font-mono text-[11px] font-bold text-primary-foreground">
            {TIERS[tier].cpu}×
          </div>
        </motion.div>
      </div>

      <div className="text-center">
        <div className="font-mono text-[11px] font-bold text-foreground">
          {TIERS[tier].cpu} vCPU · {TIERS[tier].ram} GB RAM
        </div>
        <div className="mt-1 text-[10px] text-muted-foreground">
          Scaling up a single machine
        </div>
      </div>

      <p className="rounded-2xl border border-border bg-muted/25 p-3 text-center text-[11px] leading-relaxed text-muted-foreground">
        Vertical scaling swaps the whole machine for a larger one.{' '}
        <span className="cc-status-warn font-bold">Trade-off:</span> there is a
        hard ceiling, and resizing usually needs a restart.
      </p>
    </div>
  );
}
