'use client';

import { useState } from 'react';
import { AlertTriangle, Database, Globe, Shield, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

const AZS = [
  { id: 'az-1', name: 'US-EAST-1A' },
  { id: 'az-2', name: 'US-EAST-1B' },
  { id: 'az-3', name: 'US-EAST-1C' },
];

export function RegionsAZsVisualizer() {
  const [activeAZ, setActiveAZ] = useState<string | null>(null);
  const [failedAZ, setFailedAZ] = useState<string | null>(null);

  const selectAZ = (id: string) => {
    setActiveAZ((current) => (current === id ? null : id));
    setFailedAZ((current) => (current === id ? null : current));
  };

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="relative w-full max-w-[350px] rounded-[2.5rem] border-2 border-primary/20 p-6 glass shadow-xl">
        <div className="mb-4 flex items-center justify-center gap-2 rounded-full border border-primary/30 bg-secondary px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
          <Globe className="h-3.5 w-3.5" aria-hidden="true" /> Region: us-east-1
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {AZS.map((az) => {
            const selected = activeAZ === az.id;
            const failed = failedAZ === az.id;
            return (
              <button
                key={az.id}
                type="button"
                aria-pressed={selected}
                onClick={() => selectAZ(az.id)}
                className={cn(
                  'flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 p-3 transition-all',
                  failed
                    ? 'cc-border-danger cc-bg-danger'
                    : selected
                      ? 'border-primary bg-primary/10 shadow-inner'
                      : 'border-border bg-card hover:border-primary/30',
                )}
              >
                <div
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-xl border bg-background',
                    failed
                      ? 'cc-border-danger cc-status-danger'
                      : 'border-border text-primary',
                  )}
                >
                  {failed ? (
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Database className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
                <span className="text-center font-mono text-[9px] font-extrabold tracking-tight text-foreground">
                  {az.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative mt-5 min-h-[108px] overflow-hidden rounded-2xl border border-border bg-muted/25 p-3">
          {activeAZ ? (
            <motion.div
              key={activeAZ + String(failedAZ === activeAZ)}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2 text-center"
            >
              <div
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider',
                  failedAZ === activeAZ
                    ? 'cc-bg-danger cc-status-danger'
                    : 'bg-primary/10 text-primary',
                )}
              >
                <Shield className="h-3 w-3" aria-hidden="true" />
                {failedAZ === activeAZ ? 'Zone isolated' : 'Isolated fault domain'}
              </div>
              <p className="text-[11px] leading-snug text-muted-foreground">
                {failedAZ === activeAZ
                  ? 'This AZ failed, but the other two keep serving. Spread compute and data across AZs so one facility outage never stops the app.'
                  : 'Independent power, networking, and cooling. Multiple AZs in one Region stay close enough for synchronous replication.'}
              </p>
              <button
                type="button"
                onClick={() => setFailedAZ(activeAZ)}
                className="rounded-lg border border-border px-2.5 py-1 text-[10px] font-bold text-foreground transition-colors hover:border-primary/40"
              >
                {failedAZ === activeAZ ? 'Zone failed · back online' : 'Simulate AZ failure'}
              </button>
            </motion.div>
          ) : (
            <div className="flex h-[82px] flex-col items-center justify-center gap-2 text-muted-foreground">
              <Zap className="h-5 w-5 text-primary" aria-hidden="true" />
              <p className="text-[10px] font-bold uppercase tracking-widest">
                Select an Availability Zone
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
