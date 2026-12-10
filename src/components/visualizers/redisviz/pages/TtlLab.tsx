'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  KeyRound,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Trash2,
} from 'lucide-react';

type Policy = 'volatile-lru' | 'allkeys-lru' | 'volatile-ttl' | 'allkeys-random' | 'noeviction';

interface SimKey {
  id: number;
  name: string;
  kind: 'session' | 'otp' | 'cache' | 'config';
  /** Seconds until expiry; null = persistent. 0 means due (awaiting sampler/lazy check). */
  ttl: number | null;
  lastAccess: number;
  pendingExpire: boolean;
}

interface LogLine {
  id: number;
  text: string;
  tone: 'info' | 'expire' | 'evict' | 'error';
}

const KIND_TTL: Record<SimKey['kind'], number | null> = {
  session: 8,
  otp: 5,
  cache: 15,
  config: null,
};

const KIND_LABEL: Record<SimKey['kind'], string> = {
  session: 'Session (TTL 8s)',
  otp: 'OTP (TTL 5s)',
  cache: 'Cache entry (TTL 15s)',
  config: 'Config (persistent)',
};

let logSeq = 0;

export default function TtlLab() {
  const [keys, setKeys] = useState<SimKey[]>([]);
  const [tick, setTick] = useState(0);
  const [running, setRunning] = useState(true);
  const [policy, setPolicy] = useState<Policy>('volatile-lru');
  const [maxKeys, setMaxKeys] = useState(6);
  const [log, setLog] = useState<LogLine[]>([
    { id: 0, text: 'Lab ready — spawn keys and watch expiry + eviction. Clock: 1 tick = 1s (simulated).', tone: 'info' },
  ]);
  const [evictedCount, setEvictedCount] = useState(0);
  const [expiredCount, setExpiredCount] = useState(0);
  const idRef = useRef(0);

  const pushLog = (text: string, tone: LogLine['tone']) => {
    logSeq += 1;
    const id = logSeq;
    setLog((prev) => [{ id, text, tone }, ...prev].slice(0, 9));
  };

  // Clock + active expiry sampler (samples up to 3 TTL keys per tick, rotating).
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setTick((t) => t + 1);
      setKeys((prev) => {
        const next = prev.map((k) =>
          k.ttl === null ? k : { ...k, ttl: k.ttl - 1, pendingExpire: k.ttl - 1 <= 0 },
        );
        const ttlKeys = next.filter((k) => k.ttl !== null);
        if (ttlKeys.length === 0) return next;
        const start = tick % ttlKeys.length;
        const sampled = [0, 1, 2]
          .map((i) => ttlKeys[(start + i) % ttlKeys.length])
          .filter((k, idx, arr) => arr.findIndex((x) => x.id === k.id) === idx);
        const dueSampled = sampled.filter((k) => (k.ttl ?? 1) <= 0);
        if (dueSampled.length === 0) return next;
        for (const dead of dueSampled) {
          pushLog(`active sampler expired "${dead.name}"`, 'expire');
        }
        setExpiredCount((c) => c + dueSampled.length);
        const deadIds = new Set(dueSampled.map((k) => k.id));
        return next.filter((k) => !deadIds.has(k.id));
      });
    }, 700);
    return () => clearInterval(id);
  }, [running, tick]);

  const spawn = (kind: SimKey['kind']) => {
    idRef.current += 1;
    const id = idRef.current;
    const name =
      kind === 'config'
        ? `config:region`
        : `${kind}:${id}`;
    const entry: SimKey = {
      id,
      name,
      kind,
      ttl: KIND_TTL[kind],
      lastAccess: tick,
      pendingExpire: false,
    };

    if (keys.length + 1 > maxKeys) {
      if (policy === 'noeviction') {
        pushLog(`OOM: maxmemory reached and policy=noeviction — write of "${name}" rejected`, 'error');
        return;
      }
      const pool = policy.startsWith('volatile') ? keys.filter((k) => k.ttl !== null) : keys;
      if (pool.length === 0) {
        pushLog(`OOM: no volatile keys to evict for "${name}" (policy=${policy})`, 'error');
        return;
      }
      let victim: SimKey;
      if (policy === 'volatile-ttl') {
        victim = pool.reduce((a, b) => ((a.ttl ?? Infinity) <= (b.ttl ?? Infinity) ? a : b));
      } else if (policy === 'allkeys-random') {
        victim = pool[(tick * 7 + id) % pool.length];
      } else {
        victim = pool.reduce((a, b) => (a.lastAccess <= b.lastAccess ? a : b));
      }
      setKeys((prev) => [...prev.filter((k) => k.id !== victim.id), entry]);
      setEvictedCount((c) => c + 1);
      pushLog(
        `evict "${victim.name}" (${policy}) to make room for "${name}"`,
        'evict',
      );
      return;
    }
    setKeys((prev) => [...prev, entry]);
    pushLog(`created "${name}"${entry.ttl !== null ? ` TTL=${entry.ttl}s` : ' (persistent)'}`, 'info');
  };

  const getKey = (target: SimKey) => {
    if (target.pendingExpire || (target.ttl !== null && target.ttl <= 0)) {
      setKeys((prev) => prev.filter((k) => k.id !== target.id));
      setExpiredCount((c) => c + 1);
      pushLog(`GET "${target.name}" → (nil) · lazy expiry deleted it on access`, 'expire');
      return;
    }
    setKeys((prev) => prev.map((k) => (k.id === target.id ? { ...k, lastAccess: tick } : k)));
    pushLog(`GET "${target.name}" → hit · LRU clock refreshed`, 'info');
  };

  const reset = () => {
    setKeys([]);
    setTick(0);
    setEvictedCount(0);
    setExpiredCount(0);
    setLog([{ id: ++logSeq, text: 'Lab reset — spawn keys and watch expiry + eviction.', tone: 'info' }]);
  };

  const volatileCount = keys.filter((k) => k.ttl !== null).length;

  return (
    <div className="space-y-6 pb-24 max-w-7xl mx-auto px-4 sm:px-6 pt-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-border/80 bg-muted/30 text-muted-foreground font-mono text-xs">
          <Timer className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
          <span>Lazy reads · active sampling · sampled eviction</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">TTL &amp; Eviction Lab</h1>
        <p className="text-sm text-muted-foreground max-w-3xl leading-relaxed">
          Keys expire by deadline: reads check lazily, and a sampler deletes a rotating subset of due keys
          every tick. Fill the keyspace past maxmemory and watch the policy you pick choose victims —
          then GET a due key the sampler hasn&apos;t reached to see lazy expiry win the race.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4 min-w-0">
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground mr-1">Spawn</span>
              {(Object.keys(KIND_LABEL) as SimKey['kind'][]).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => spawn(kind)}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
                >
                  + {KIND_LABEL[kind]}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors ml-auto"
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {running ? 'Pause clock' : 'Resume clock'}
              </button>
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  maxmemory-policy
                </span>
                <select
                  value={policy}
                  onChange={(e) => setPolicy(e.target.value as Policy)}
                  className="w-full px-2.5 py-2 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-foreground"
                >
                  <option value="volatile-lru">volatile-lru — LRU among TTL keys</option>
                  <option value="volatile-ttl">volatile-ttl — soonest expiry first</option>
                  <option value="allkeys-lru">allkeys-lru — LRU among all keys</option>
                  <option value="allkeys-random">allkeys-random — sampled luck</option>
                  <option value="noeviction">noeviction — reject writes (OOM)</option>
                </select>
              </label>
              <label className="space-y-1 block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  maxmemory ≈ {maxKeys} keys (simulated)
                </span>
                <input
                  type="range"
                  min={3}
                  max={10}
                  value={maxKeys}
                  onChange={(e) => setMaxKeys(Number(e.target.value))}
                  className="w-full accent-rose-600 mt-2"
                  aria-label="Max memory in keys"
                />
              </label>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Keyspace · t = {tick}s
              </span>
              <span className="text-[11px] font-mono text-muted-foreground">
                {keys.length}/{maxKeys} keys · {volatileCount} volatile · evicted {evictedCount} · expired {expiredCount}
              </span>
            </div>
            {keys.length === 0 ? (
              <p className="text-xs text-muted-foreground font-mono py-6 text-center">
                (empty keyspace — spawn a session, OTP, cache entry or config key)
              </p>
            ) : (
              <ul className="space-y-1.5">
                {keys.map((k) => (
                  <li
                    key={k.id}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border font-mono text-xs ${
                      k.pendingExpire
                        ? 'border-dashed border-border text-muted-foreground line-through opacity-70'
                        : 'border-border bg-muted/20 text-foreground'
                    }`}
                  >
                    <KeyRound className="w-3.5 h-3.5 shrink-0 text-rose-500" />
                    <span className="flex-1 truncate">{k.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-bold uppercase shrink-0">
                      {k.kind}
                    </span>
                    <span className="w-24 shrink-0 text-right tabular-nums">
                      {k.ttl === null ? 'persistent' : k.pendingExpire ? 'expired · unsampled' : `TTL ${k.ttl}s`}
                    </span>
                    <span className="hidden sm:inline text-[10px] text-muted-foreground w-20 text-right tabular-nums shrink-0">
                      access@{k.lastAccess}
                    </span>
                    <button
                      type="button"
                      onClick={() => getKey(k)}
                      className="px-2 py-1 rounded-md border border-border bg-card text-[10px] font-bold hover:bg-muted/60 transition-colors shrink-0"
                    >
                      GET
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[11px] text-muted-foreground mt-3">
              Dimmed struck-through keys are due but unsampled — GET one to trigger lazy expiry before the sampler reaches it.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 h-fit">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
            <Trash2 className="w-3.5 h-3.5" /> Event log
          </h3>
          <ul className="space-y-1.5 font-mono text-[11px] leading-relaxed">
            {log.map((line) => (
              <li
                key={line.id}
                className={
                  line.tone === 'evict'
                    ? 'text-amber-600 dark:text-amber-400'
                    : line.tone === 'expire'
                      ? 'text-sky-600 dark:text-sky-400'
                      : line.tone === 'error'
                        ? 'text-rose-600 dark:text-rose-400 font-bold'
                        : 'text-muted-foreground'
                }
              >
                {line.text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
