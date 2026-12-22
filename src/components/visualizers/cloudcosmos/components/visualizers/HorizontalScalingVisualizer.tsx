'use client';

import { useState } from 'react';
import { Cpu, Minus, Plus, Server } from 'lucide-react';
import { cn } from '@/lib/utils';

export function HorizontalScalingVisualizer() {
  const [nodes, setNodes] = useState(2);
  const [requests, setRequests] = useState(40);

  const perNode = Math.round((requests / nodes) * 10) / 10;
  const load = Math.min(120, Math.round((perNode / 25) * 100));

  const addNode = () => setNodes((count) => Math.min(6, count + 1));
  const removeNode = () => setNodes((count) => Math.max(1, count - 1));

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={removeNode}
            disabled={nodes <= 1}
            aria-label="Remove an instance"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:border-primary/40 disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={addNode}
            disabled={nodes >= 6}
            aria-label="Add an instance"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/40 bg-primary/10 text-primary transition-colors hover:bg-primary/20 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="ml-1 font-mono text-[11px] font-bold text-foreground">
            {nodes} instance{nodes === 1 ? '' : 's'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <label
            htmlFor="horizontal-requests"
            className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
          >
            Load
          </label>
          <input
            id="horizontal-requests"
            type="range"
            min={10}
            max={100}
            step={5}
            value={requests}
            onChange={(event) => setRequests(Number(event.target.value))}
            className="h-2 w-28 cursor-pointer accent-primary"
          />
          <span className="w-12 text-right font-mono text-[10px] font-bold text-primary">
            {requests}/s
          </span>
        </div>
      </div>

      <div className="rounded-3xl border-2 border-dashed border-border bg-muted/15 p-4">
        <div className="mb-3 flex items-center justify-center">
          <div className="flex items-center gap-2 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-2">
            <Cpu className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
              Load Balancer
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: nodes }, (_, index) => (
            <div
              key={index}
              className="rounded-2xl border border-primary/25 bg-background/60 p-2 text-center"
            >
              <Server className="mx-auto h-5 w-5 text-primary" aria-hidden="true" />
              <div className="mt-1 font-mono text-[9px] font-bold text-foreground">
                node-{index + 1}
              </div>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    'h-full rounded-full transition-all',
                    load > 90 ? 'bg-destructive' : 'bg-primary',
                  )}
                  style={{ width: `${Math.min(100, load)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-border bg-muted/25 p-3 text-center">
          <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
            Per instance
          </div>
          <div className="mt-1 font-mono text-sm font-extrabold text-foreground">
            {perNode} req/s
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-muted/25 p-3 text-center">
          <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
            Capacity signal
          </div>
          <div
            className={cn(
              'mt-1 font-mono text-sm font-extrabold',
              load > 90 ? 'cc-status-danger' : 'cc-status-ok',
            )}
          >
            {load}% load
          </div>
        </div>
      </div>

      <p className="rounded-2xl border border-border bg-muted/25 p-3 text-[11px] leading-relaxed text-muted-foreground">
        Adding instances divides the same request rate across more nodes. Every
        node must be interchangeable — any shared session or file state moves
        out to Redis or S3.
      </p>
    </div>
  );
}
