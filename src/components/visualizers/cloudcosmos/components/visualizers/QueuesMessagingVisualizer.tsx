'use client';

import { useEffect, useRef, useState } from 'react';
import { Database, Mail, Send, Server } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/button';

export function QueuesMessagingVisualizer() {
  const [messages, setMessages] = useState<number[]>([]);
  const [processed, setProcessed] = useState(0);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => {
    return () => {
      timers.current.forEach(clearTimeout);
    };
  }, []);

  const addMessage = () => {
    if (messages.length >= 5) return;
    const id = Date.now() + Math.random();
    setMessages((current) => [...current, id]);
    const timer = setTimeout(() => {
      setMessages((current) => current.filter((item) => item !== id));
      setProcessed((count) => count + 1);
    }, 2600);
    timers.current.push(timer);
  };

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <Button
        type="button"
        onClick={addMessage}
        size="sm"
        disabled={messages.length >= 5}
        className="h-9 gap-2 rounded-xl font-bold"
      >
        <Send className="h-4 w-4" aria-hidden="true" /> Send Work Task
      </Button>

      <div className="relative flex h-40 w-full max-w-[340px] items-center justify-between gap-2 px-1">
        <div className="flex shrink-0 flex-col items-center gap-1.5">
          <div className="rounded-xl border border-border bg-muted/30 p-3">
            <Server className="h-5 w-5 text-primary" aria-hidden="true" />
          </div>
          <span className="text-[10px] font-bold text-muted-foreground">
            Producer
          </span>
        </div>

        <div className="relative flex h-16 flex-1 items-center gap-1.5 overflow-hidden rounded-xl border-2 border-dashed border-border bg-muted/20 px-2">
          <AnimatePresence initial={false}>
            {messages.map((id) => (
              <motion.div
                key={id}
                layout
                initial={{ x: -16, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 24, opacity: 0 }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </motion.div>
            ))}
          </AnimatePresence>
          {messages.length === 0 && (
            <span className="w-full text-center text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Message Queue
            </span>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-center gap-1.5">
          <div className="relative rounded-xl border border-border bg-muted/30 p-3">
            <Database className="h-5 w-5 text-primary" aria-hidden="true" />
          </div>
          <span className="text-[10px] font-bold text-muted-foreground">
            Consumer
          </span>
        </div>
      </div>

      <div className="grid w-full max-w-[260px] grid-cols-2 gap-2 font-mono">
        <div className="rounded-xl border border-border bg-muted/25 p-2 text-center">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
            In queue
          </div>
          <div className="text-sm font-extrabold text-primary">{messages.length}</div>
        </div>
        <div className="rounded-xl border border-border bg-muted/25 p-2 text-center">
          <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
            Processed
          </div>
          <div className="text-sm font-extrabold cc-status-ok">{processed}</div>
        </div>
      </div>
    </div>
  );
}
