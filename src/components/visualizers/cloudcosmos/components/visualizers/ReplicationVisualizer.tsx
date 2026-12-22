'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Database, Layers, RefreshCw, Send, Split } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  mode: 'replicas' | 'sharding';
}

export function ReplicationVisualizer({ mode }: Props) {
  if (mode === 'sharding') return <ShardingModel />;
  return <ReplicaModel />;
}

function ReplicaModel() {
  const [primaryVersion, setPrimaryVersion] = useState(4);
  const [replicaVersion, setReplicaVersion] = useState(4);
  const [syncPending, setSyncPending] = useState(false);
  const [lastRead, setLastRead] = useState<{
    source: 'replica' | 'primary';
    version: number;
    stale: boolean;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const write = () => {
    const nextVersion = primaryVersion + 1;
    setPrimaryVersion(nextVersion);
    setSyncPending(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setReplicaVersion(nextVersion);
      setSyncPending(false);
    }, 1400);
  };

  const read = (source: 'replica' | 'primary') => {
    setLastRead({
      source,
      version: source === 'primary' ? primaryVersion : replicaVersion,
      stale: source === 'replica' && replicaVersion < primaryVersion,
    });
  };

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={write}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-[11px] font-bold text-primary-foreground shadow-sm transition-transform active:scale-95"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" /> Send write
        </button>
        <button
          type="button"
          onClick={() => read('replica')}
          className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2 text-[11px] font-bold text-primary transition-colors hover:bg-primary/10"
        >
          Read from replica
        </button>
        <button
          type="button"
          onClick={() => read('primary')}
          className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-[11px] font-bold text-foreground transition-colors hover:bg-muted"
        >
          Read from primary
        </button>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="rounded-2xl border-2 border-primary/40 bg-primary/5 p-4 text-center">
          <Database className="mx-auto h-6 w-6 text-primary" aria-hidden="true" />
          <div className="mt-2 text-[10px] font-bold uppercase tracking-widest text-primary">
            Primary
          </div>
          <div className="mt-1 font-mono text-[11px] text-muted-foreground">
            row version v{primaryVersion}
          </div>
          <div className="mt-2 text-[10px] text-muted-foreground">
            accepts writes + reads
          </div>
        </div>

        <div className="flex flex-col items-center gap-1 text-muted-foreground">
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          <span
            className={cn(
              'flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold uppercase',
              syncPending
                ? 'cc-border-warn cc-status-warn cc-bg-warn'
                : 'cc-border-ok cc-status-ok cc-bg-ok',
            )}
          >
            <RefreshCw
              className={cn('h-2.5 w-2.5', syncPending && 'animate-spin')}
              aria-hidden="true"
            />
            {syncPending ? 'replicating' : 'in sync'}
          </span>
        </div>

        <div
          className={cn(
            'rounded-2xl border-2 p-4 text-center transition-colors',
            syncPending
              ? 'cc-border-warn cc-bg-warn'
              : 'border-primary/30 bg-muted/25',
          )}
        >
          <Database
            className={cn(
              'mx-auto h-6 w-6',
              syncPending ? 'cc-status-warn' : 'text-primary',
            )}
            aria-hidden="true"
          />
          <div className="mt-2 text-[10px] font-bold uppercase tracking-widest text-foreground">
            Read replica
          </div>
          <div className="mt-1 font-mono text-[11px] text-muted-foreground">
            row version v{replicaVersion}
          </div>
          <div className="mt-2 text-[10px] text-muted-foreground">
            reads only · async copy
          </div>
        </div>
      </div>

      <div
        className="rounded-2xl border border-border bg-muted/30 p-3 text-[11px] leading-relaxed text-muted-foreground"
        aria-live="polite"
      >
        {lastRead ? (
          <>
            Read served by{' '}
            <strong className="font-bold text-foreground">
              {lastRead.source === 'primary' ? 'the primary' : 'the replica'}
            </strong>{' '}
            returned{' '}
            <strong className="font-mono text-foreground">
              v{lastRead.version}
            </strong>
            .{' '}
            {lastRead.stale ? (
              <span className="cc-status-warn font-semibold">
                Stale read! The primary is at v{primaryVersion}, so this user
                could briefly see old data.
              </span>
            ) : (
              <span className="cc-status-ok font-semibold">
                Fresh read — the returned version matches the primary.
              </span>
            )}
          </>
        ) : (
          'Send a write, then immediately read from the replica to observe replication lag — the classic read-your-writes problem.'
        )}
      </div>
    </div>
  );
}

function hashKey(value: string): number {
  let hash = 0;
  for (const char of value) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return Math.abs(hash);
}

const SHARDS = [0, 1, 2, 3];
const SAMPLE_KEYS = ['user-42', 'order-77', 'tenant-9', 'account-108'];

function ShardingModel() {
  const [key, setKey] = useState('user-42');
  const cleanKey = key.trim() || 'user-42';
  const targetShard = hashKey(cleanKey) % SHARDS.length;
  const fanOut = SHARDS.length;

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="space-y-2">
        <label
          htmlFor="shard-key-input"
          className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
        >
          Route a row by shard key
        </label>
        <div className="flex items-center gap-2">
          <input
            id="shard-key-input"
            value={key}
            onChange={(event) => setKey(event.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            placeholder="userId / tenantId"
          />
          <span className="rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 font-mono text-[10px] font-bold text-primary">
            shard {targetShard}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_KEYS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setKey(sample)}
              className="rounded-full border border-border px-2.5 py-1 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {SHARDS.map((shard) => {
          const selected = shard === targetShard;
          return (
            <div
              key={shard}
              className={cn(
                'rounded-2xl border-2 p-3 transition-colors',
                selected
                  ? 'border-primary bg-primary/10'
                  : 'border-border bg-muted/20',
              )}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-foreground">
                  <Layers className="h-3 w-3" aria-hidden="true" /> Shard {shard}
                </span>
                {selected && (
                  <span className="flex items-center gap-1 text-[9px] font-bold text-primary">
                    <Split className="h-3 w-3" aria-hidden="true" /> this row
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {SAMPLE_KEYS.filter((sample) => hashKey(sample) % 4 === shard).map(
                  (sample) => (
                    <span
                      key={sample}
                      className="rounded bg-background/70 px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground"
                    >
                      {sample}
                    </span>
                  ),
                )}
                {selected && (
                  <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[9px] font-bold text-primary-foreground">
                    {cleanKey}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="rounded-2xl border border-border bg-muted/30 p-3 text-[11px] leading-relaxed text-muted-foreground">
        Single-row lookups hit one shard. A cross-shard query or report must fan
        out to all <strong className="text-foreground">{fanOut} shards</strong>{' '}
        and merge results in the application. That is why shard keys are chosen
        from real access patterns.
      </p>
    </div>
  );
}
