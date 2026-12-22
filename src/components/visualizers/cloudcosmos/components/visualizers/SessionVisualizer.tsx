'use client';

import { useState } from 'react';
import { User, Server, Database, Key } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function SessionVisualizer() {
  const [store, setStore] = useState<'local' | 'distributed'>('local');

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="flex rounded-xl bg-muted p-1" role="group" aria-label="Session storage location">
        <button
          type="button"
          aria-pressed={store === 'local'}
          onClick={() => setStore('local')}
          className={cn(
            'rounded-lg px-3 py-1.5 text-[10px] font-bold transition-colors',
            store === 'local'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          LOCAL SESSION
        </button>
        <button
          type="button"
          aria-pressed={store === 'distributed'}
          onClick={() => setStore('distributed')}
          className={cn(
            'rounded-lg px-3 py-1.5 text-[10px] font-bold transition-colors',
            store === 'distributed'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          DISTRIBUTED (REDIS)
        </button>
      </div>

      <div className="flex w-full max-w-[320px] flex-col items-center gap-4">
        <div className="flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5">
          <User className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
            Signed-in user
          </span>
        </div>

        <div className="grid w-full grid-cols-2 gap-3">
          {['Node A', 'Node B'].map((node, index) => (
            <div
              key={node}
              className={cn(
                'relative flex flex-col items-center gap-2 rounded-2xl border-2 p-4 transition-colors',
                store === 'local' && index === 0
                  ? 'cc-border-warn cc-bg-warn'
                  : 'border-border bg-muted/20',
              )}
            >
              <Server className="h-6 w-6 text-primary" aria-hidden="true" />
              <span className="font-mono text-[10px] font-bold text-foreground">
                {node}
              </span>
              {store === 'local' && index === 0 && (
                <motion.span
                  layoutId="session-token"
                  className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground"
                >
                  <Key className="h-3 w-3" aria-hidden="true" />
                </motion.span>
              )}
              {store === 'distributed' && (
                <span className="text-[9px] text-muted-foreground">
                  reads shared store
                </span>
              )}
            </div>
          ))}
        </div>

        {store === 'distributed' && (
          <motion.div
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-primary/40 bg-primary/5 p-3"
          >
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" aria-hidden="true" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-foreground">
                  External store
                </div>
                <div className="text-[9px] text-muted-foreground">
                  Redis / ElastiCache
                </div>
              </div>
            </div>
            <motion.span
              layoutId="session-token"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground"
            >
              <Key className="h-3 w-3" aria-hidden="true" />
            </motion.span>
          </motion.div>
        )}
      </div>

      <p className="rounded-2xl border border-border bg-muted/25 p-3 text-center text-[11px] leading-relaxed text-muted-foreground">
        {store === 'local'
          ? 'Local memory makes the node stateful. If the balancer sends the user to Node B, they are logged out.'
          : 'Shared session storage lets any node validate the user — so instances can scale and be replaced freely.'}
      </p>
    </div>
  );
}
