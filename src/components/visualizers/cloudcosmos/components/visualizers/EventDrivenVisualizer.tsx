'use client';

import { useRef, useState } from 'react';
import { ArrowRight, Bell, Image, Radio, Receipt, Search, ShieldAlert, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

type EventKind = 'order' | 'upload';

interface Consumer {
  id: string;
  label: string;
  icon: typeof Bell;
}

const EVENT_CONFIG: Record<
  EventKind,
  { label: string; topic: string; consumers: Consumer[] }
> = {
  order: {
    label: 'OrderPlaced',
    topic: 'orders',
    consumers: [
      { id: 'billing', label: 'Billing', icon: Receipt },
      { id: 'email', label: 'Email', icon: Bell },
      { id: 'analytics', label: 'Analytics', icon: Search },
    ],
  },
  upload: {
    label: 'ObjectCreated',
    topic: 'uploads',
    consumers: [
      { id: 'thumb', label: 'Thumbnailer', icon: Image },
      { id: 'index', label: 'Search index', icon: Search },
    ],
  },
};

export function EventDrivenVisualizer() {
  const [eventKind, setEventKind] = useState<EventKind>('order');
  const [emailOffline, setEmailOffline] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [lastEvent, setLastEvent] = useState('Publish an event to fan it out.');
  const [pulse, setPulse] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const config = EVENT_CONFIG[eventKind];

  const publish = () => {
    if (timer.current) clearTimeout(timer.current);
    setPulse(true);
    const next = { ...counts };
    const delivered: string[] = [];
    const skipped: string[] = [];
    for (const consumer of config.consumers) {
      if (eventKind === 'order' && consumer.id === 'email' && emailOffline) {
        skipped.push(consumer.label);
        continue;
      }
      next[consumer.id] = (next[consumer.id] ?? 0) + 1;
      delivered.push(consumer.label);
    }
    setCounts(next);
    setLastEvent(
      skipped.length
        ? `${config.label} delivered to ${delivered.join(', ')}. ${skipped.join(', ')} is offline, so its event waits in a queue — the producer is unaffected.`
        : `${config.label} fanned out to ${delivered.join(', ')} without the producer knowing who subscribed.`,
    );
    timer.current = setTimeout(() => setPulse(false), 900);
  };

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex rounded-xl bg-muted p-1"
          role="group"
          aria-label="Event type"
        >
          {(['order', 'upload'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={eventKind === kind}
              onClick={() => {
                setEventKind(kind);
                setCounts({});
                setLastEvent('Publish an event to fan it out.');
              }}
              className={cn(
                'rounded-lg px-3 py-1.5 text-[10px] font-bold transition-colors',
                eventKind === kind
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {kind === 'order' ? 'OrderPlaced' : 'ObjectCreated'}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={publish}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-[11px] font-bold text-primary-foreground shadow-sm transition-transform active:scale-95"
        >
          <Zap className="h-3.5 w-3.5" aria-hidden="true" /> Publish event
        </button>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-muted/20 p-4">
        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-between">
          <div className="flex min-w-0 items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2">
            <Radio className="h-4 w-4 text-primary" aria-hidden="true" />
            <div>
              <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                Producer
              </div>
              <div className="font-mono text-[11px] font-bold text-foreground">
                checkout-service
              </div>
            </div>
          </div>
          <ArrowRight
            className={cn(
              'h-4 w-4 shrink-0 transition-colors',
              pulse ? 'text-primary' : 'text-muted-foreground',
            )}
            aria-hidden="true"
          />
          <div className="rounded-xl border-2 border-primary/40 bg-primary/10 px-3 py-2 text-center">
            <div className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
              Event bus
            </div>
            <div className="font-mono text-[11px] font-bold text-primary">
              {config.topic}
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="rounded-full border border-border px-2 py-1 font-mono text-[9px] text-muted-foreground">
            {config.label}
          </span>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          {config.consumers.map((consumer) => {
            const Icon = consumer.icon;
            const offline =
              eventKind === 'order' && consumer.id === 'email' && emailOffline;
            return (
              <div
                key={consumer.id}
                className={cn(
                  'rounded-xl border p-3 transition-colors',
                  offline
                    ? 'cc-border-warn cc-bg-warn'
                    : 'border-border bg-background/60',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-foreground">
                    <Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    {consumer.label}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-muted-foreground">
                    {counts[consumer.id] ?? 0}
                  </span>
                </div>
                <div
                  className={cn(
                    'mt-1.5 text-[10px]',
                    offline ? 'cc-status-warn' : 'text-muted-foreground',
                  )}
                >
                  {offline ? 'offline · queueing' : 'subscribed · processed'}
                </div>
              </div>
            );
          })}
        </div>

        {eventKind === 'order' && (
          <button
            type="button"
            aria-pressed={emailOffline}
            onClick={() => setEmailOffline((value) => !value)}
            className={cn(
              'flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-[10px] font-bold transition-colors',
              emailOffline
                ? 'cc-border-warn cc-status-warn cc-bg-warn'
                : 'border-border text-muted-foreground hover:text-foreground',
            )}
          >
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            {emailOffline ? 'Bring Email consumer back online' : 'Take Email consumer offline'}
          </button>
        )}
      </div>

      <p
        className="rounded-2xl border border-border bg-muted/25 p-3 text-[11px] leading-relaxed text-muted-foreground"
        aria-live="polite"
      >
        {lastEvent}
      </p>
    </div>
  );
}
