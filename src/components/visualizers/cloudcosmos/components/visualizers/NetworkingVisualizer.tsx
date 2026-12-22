'use client';

import { useState } from 'react';
import { ArrowRight, Box, Globe, Lock, Network, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface Props {
  mode: 'vpc' | 'subnet' | 'gateway';
}

export function NetworkingVisualizer({ mode }: Props) {
  const [outbound, setOutbound] = useState(true);

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="relative flex w-full max-w-[320px] flex-col items-center justify-center rounded-[2rem] border-4 border-dashed border-primary/25 bg-primary/5 p-5">
        <span className="mb-4 rounded-full border border-primary/25 bg-background/70 px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-primary">
          VPC 10.0.0.0/16
        </span>

        {mode === 'vpc' && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center gap-3 text-center"
          >
            <div className="rounded-full border-4 border-primary bg-background/70 p-5 shadow-lg">
              <Network className="h-10 w-10 text-primary" aria-hidden="true" />
            </div>
            <p className="max-w-[220px] text-[11px] leading-relaxed text-muted-foreground">
              A logically isolated virtual network. Nothing enters or leaves
              without an explicit gateway, route, security group, or endpoint.
            </p>
          </motion.div>
        )}

        {mode === 'subnet' && (
          <div className="w-full space-y-3">
            <div className="glass flex items-center justify-between gap-2 rounded-2xl border-2 border-primary/25 p-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
                  <Globe className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-foreground">
                    Public subnet
                  </div>
                  <div className="text-[9px] text-muted-foreground">
                    route 0.0.0.0/0 → Internet Gateway
                  </div>
                </div>
              </div>
              <span className="rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-[9px] font-bold text-primary">
                DMZ
              </span>
            </div>
            <div className="glass flex items-center justify-between gap-2 rounded-2xl border-2 border-border p-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-muted/50 text-foreground">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-[11px] font-bold text-foreground">
                    Private subnet
                  </div>
                  <div className="text-[9px] text-muted-foreground">
                    no inbound internet route
                  </div>
                </div>
              </div>
              <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[9px] font-bold text-muted-foreground">
                APP / DB
              </span>
            </div>
            <p className="text-center text-[10px] leading-relaxed text-muted-foreground">
              Each subnet lives in exactly one Availability Zone. Create one per
              tier in every AZ you want to survive.
            </p>
          </div>
        )}

        {mode === 'gateway' && (
          <div className="w-full space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col items-center gap-1 rounded-xl border border-border bg-background/70 px-2.5 py-2">
                <Box className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <span className="text-[9px] font-bold text-foreground">
                  Private app
                </span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div className="flex flex-col items-center gap-1 rounded-xl border-2 border-primary/40 bg-primary/5 px-2.5 py-2">
                <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
                <span className="text-[9px] font-bold text-primary">
                  NAT Gateway
                </span>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div className="flex flex-col items-center gap-1 rounded-xl border border-border bg-background/70 px-2.5 py-2">
                <Globe className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <span className="text-[9px] font-bold text-foreground">
                  Internet
                </span>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Gateway direction">
              <button
                type="button"
                aria-pressed={outbound}
                onClick={() => setOutbound(true)}
                className={cn(
                  'rounded-lg border px-2.5 py-1.5 text-[10px] font-bold transition-colors',
                  outbound
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border text-muted-foreground',
                )}
              >
                Outbound updates allowed
              </button>
              <button
                type="button"
                aria-pressed={!outbound}
                onClick={() => setOutbound(false)}
                className={cn(
                  'rounded-lg border px-2.5 py-1.5 text-[10px] font-bold transition-colors',
                  !outbound
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border text-muted-foreground',
                )}
              >
                Inbound connection from internet
              </button>
            </div>
            <p
              className="rounded-xl border border-border bg-background/60 p-3 text-center text-[10px] leading-relaxed text-muted-foreground"
              aria-live="polite"
            >
              {outbound
                ? 'NAT Gateway translates outbound connections from private instances so they can fetch updates while staying unreachable from the internet.'
                : 'The internet cannot initiate a connection through NAT. Public inbound traffic needs an Internet Gateway plus a public-facing load balancer or public IP.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
