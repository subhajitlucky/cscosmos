'use client';

import { useState } from 'react';
import { User, Server, Database, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function StatelessStatefulVisualizer() {
  const [type, setType] = useState<'stateless' | 'stateful'>('stateless');
  const [activeNode, setActiveNode] = useState(0);

  const switchNode = () => setActiveNode((current) => (current + 1) % 2);

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="flex rounded-xl bg-muted p-1" role="group" aria-label="Service state model">
        <button
          type="button"
          aria-pressed={type === 'stateless'}
          onClick={() => setType('stateless')}
          className={cn(
            'rounded-lg px-4 py-1.5 text-[10px] font-bold transition-colors',
            type === 'stateless'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          STATELESS
        </button>
        <button
          type="button"
          aria-pressed={type === 'stateful'}
          onClick={() => setType('stateful')}
          className={cn(
            'rounded-lg px-4 py-1.5 text-[10px] font-bold transition-colors',
            type === 'stateful'
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          STATEFUL
        </button>
      </div>

      <button
        type="button"
        onClick={switchNode}
        className="flex flex-col items-center gap-1 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-2 transition-colors hover:bg-primary/10"
      >
        <User className="h-5 w-5 text-primary" aria-hidden="true" />
        <span className="text-[10px] font-bold uppercase tracking-wider text-foreground">
          User request
        </span>
        <span className="flex items-center gap-1 text-[10px] text-primary">
          <RefreshCw className="h-3 w-3" aria-hidden="true" /> Send to the other node
        </span>
      </button>

      <div className="grid w-full grid-cols-2 gap-4">
        {[0, 1].map((index) => (
          <div key={index} className="flex flex-col items-center gap-2">
            <motion.div
              animate={{ scale: activeNode === index ? 1.05 : 1 }}
              className={cn(
                'relative rounded-2xl border-2 p-4 transition-colors',
                activeNode === index
                  ? 'border-primary bg-primary/5'
                  : 'border-border bg-muted/20',
              )}
            >
              <Server
                className={cn(
                  'h-6 w-6',
                  activeNode === index ? 'text-primary' : 'text-muted-foreground',
                )}
                aria-hidden="true"
              />
              {type === 'stateful' && index === 0 && (
                <div className="absolute -bottom-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground">
                  <Database className="h-3 w-3" aria-hidden="true" />
                </div>
              )}
            </motion.div>
            <span className="font-mono text-[10px] font-bold text-muted-foreground">
              Node {index}
              {activeNode === index ? ' · active' : ''}
            </span>
          </div>
        ))}
      </div>

      <p
        className={cn(
          'rounded-2xl border p-3 text-center text-[11px] font-bold leading-relaxed',
          type === 'stateless'
            ? 'cc-border-ok cc-status-ok cc-bg-ok'
            : activeNode === 1
              ? 'cc-border-danger cc-status-danger cc-bg-danger'
              : 'cc-border-warn cc-status-warn cc-bg-warn',
        )}
        aria-live="polite"
      >
        {type === 'stateless'
          ? 'No local session state: any node can serve this request safely.'
          : activeNode === 0
            ? 'Session lives in Node 0 memory. Route the next request to Node 1 and watch authentication fail.'
            : 'Authentication error: Node 1 has no access to the session stored inside Node 0.'}
      </p>
    </div>
  );
}
