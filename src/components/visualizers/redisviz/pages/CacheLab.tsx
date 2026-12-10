'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Database,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Zap,
} from 'lucide-react';

interface CacheEntry {
  value: string;
  expiresAtTick: number;
}

interface SimState {
  cache: Map<string, CacheEntry>;
  hits: number;
  misses: number;
  dbReads: number;
  versionByKey: Map<string, number>;
  log: string[];
}

const PRODUCTS = ['product:1', 'product:2', 'product:3', 'product:4'];
const BASE_TTL_TICKS = 18;

function weightedKey(rng: number): string {
  // hot key dominates: product:1 50%, product:2 20%, others 7.5% each, missing 10%
  if (rng < 0.5) return 'product:1';
  if (rng < 0.7) return 'product:2';
  if (rng < 0.775) return 'product:3';
  if (rng < 0.85) return 'product:4';
  return 'product:404';
}

export default function CacheLab() {
  const simRef = useRef<SimState>({
    cache: new Map(),
    hits: 0,
    misses: 0,
    dbReads: 0,
    versionByKey: new Map(),
    log: [],
  });
  const tickRef = useRef(0);
  const [uiTick, setUiTick] = useState(0);
  const [running, setRunning] = useState(true);
  const [jitterOn, setJitterOn] = useState(true);
  const [lockOn, setLockOn] = useState(true);
  const [, setUiVersion] = useState(0);

  const bump = () => {
    setUiTick(tickRef.current);
    setUiVersion((v) => v + 1);
  };

  const simLog = (text: string) => {
    const sim = simRef.current;
    sim.log = [text, ...sim.log].slice(0, 9);
  };

  const ttlFor = (key: string) => {
    const base = BASE_TTL_TICKS;
    if (!jitterOn) return base;
    // deterministic pseudo-jitter per (key, version) so replays are stable
    const v = simRef.current.versionByKey.get(key) ?? 0;
    let h = 0;
    const s = `${key}#${v}`;
    for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return base + (h % 9);
  };

  const fetchFromDb = (key: string): string => {
    const sim = simRef.current;
    sim.dbReads += 1;
    const nextVersion = (sim.versionByKey.get(key) ?? 0) + 1;
    sim.versionByKey.set(key, nextVersion);
    const value = key === 'product:404' ? '__NULL__' : `${key} · v${nextVersion}`;
    const ttl = key === 'product:404' ? 5 : ttlFor(key);
    sim.cache.set(key, { value, expiresAtTick: tickRef.current + ttl });
    return value;
  };

  const processRequest = (key: string, opts?: { coalesce?: boolean }) => {
    const sim = simRef.current;
    const tick = tickRef.current;
    const entry = sim.cache.get(key);
    if (entry && entry.expiresAtTick > tick) {
      sim.hits += 1;
      simLog(`GET ${key} → HIT (${entry.value})`);
      return;
    }
    sim.misses += 1;
    if (entry) sim.cache.delete(key); // expired
    const value = fetchFromDb(key);
    simLog(
      `GET ${key} → MISS → DB read → cached "${value}"${
        opts?.coalesce ? ' (single-flight rebuild)' : ''
      }`,
    );
  };

  // Traffic generator: one request per tick.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      tickRef.current += 1;
      processRequest(weightedKey(Math.random()));
      bump();
    }, 800);
    return () => clearInterval(id);
  }, [running, jitterOn]);

  const stampede = () => {
    const sim = simRef.current;
    sim.cache.delete('product:1');
    simLog('— product:1 expired under load. 8 concurrent requests arrive —');
    if (lockOn) {
      // first request rebuilds under lock; the other seven coalesce onto it
      processRequest('product:1', { coalesce: true });
      for (let i = 0; i < 7; i += 1) {
        sim.hits += 1;
        simLog('GET product:1 → coalesced onto the rebuild (hit after wait)');
      }
    } else {
      for (let i = 0; i < 8; i += 1) {
        sim.misses += 1;
        fetchFromDb('product:1');
        simLog('GET product:1 → MISS → DB read (stampede!)');
      }
    }
    bump();
  };

  const reset = () => {
    simRef.current = {
      cache: new Map(),
      hits: 0,
      misses: 0,
      dbReads: 0,
      versionByKey: new Map(),
      log: ['Lab reset — cache cold, traffic incoming.'],
    };
    tickRef.current = 0;
    bump();
  };

  const sim = simRef.current;
  const total = sim.hits + sim.misses;
  const hitRatio = total === 0 ? 0 : Math.round((sim.hits / total) * 100);
  const tick = uiTick;

  return (
    <div className="space-y-6 pb-24 max-w-7xl mx-auto px-4 sm:px-6 pt-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-border/80 bg-muted/30 text-muted-foreground font-mono text-xs">
          <Database className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
          <span>Cache-aside · breakdown · penetration · avalanche</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Cache Patterns Lab</h1>
        <p className="text-sm text-muted-foreground max-w-3xl leading-relaxed">
          A simulated request stream hits a cache-aside layer over a pretend database. Watch the hit
          ratio climb, nulls get negative-cached, then detonate a stampede on the hot key — with and
          without the rebuild lock and TTL jitter.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
        >
          {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {running ? 'Pause traffic' : 'Resume traffic'}
        </button>
        <button
          type="button"
          onClick={stampede}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
        >
          <Zap className="w-3.5 h-3.5" /> Expire hot key + 8-request stampede
        </button>
        <button
          type="button"
          onClick={() => setLockOn((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
            lockOn
              ? 'border-rose-500/60 bg-rose-500/10 text-foreground'
              : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
          }`}
        >
          <Lock className="w-3.5 h-3.5" /> Rebuild lock (single-flight): {lockOn ? 'ON' : 'OFF'}
        </button>
        <button
          type="button"
          onClick={() => setJitterOn((v) => !v)}
          className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
            jitterOn
              ? 'border-rose-500/60 bg-rose-500/10 text-foreground'
              : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
          }`}
        >
          TTL jitter: {jitterOn ? 'ON' : 'OFF'}
        </button>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors ml-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Hit ratio', value: `${hitRatio}%`, sub: `${sim.hits} hits / ${total} reqs` },
          { label: 'DB reads', value: String(sim.dbReads), sub: 'misses went to the database' },
          { label: 'Cache misses', value: String(sim.misses), sub: 'incl. negative-cached 404s' },
          { label: 'Simulated tick', value: String(tick), sub: '1 tick ≈ 1s of traffic' },
        ].map((m) => (
          <div key={m.label} className="p-3.5 rounded-xl border border-border bg-card">
            <div className="text-xl font-bold font-mono tabular-nums text-foreground">{m.value}</div>
            <div className="text-xs text-muted-foreground font-medium">{m.label}</div>
            <div className="text-[10px] text-muted-foreground">{m.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
            Cache contents
          </h3>
          <ul className="space-y-2">
            {[...PRODUCTS, 'product:404'].map((key) => {
              const entry = sim.cache.get(key);
              const alive = !!entry && entry.expiresAtTick > tick;
              const remaining = entry ? Math.max(0, entry.expiresAtTick - tick) : 0;
              const totalTtl = entry ? Math.max(1, entry.expiresAtTick - (entry.expiresAtTick - remaining)) : 1;
              return (
                <li key={key} className="space-y-1">
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="text-foreground font-bold">{key}</span>
                    {alive ? (
                      <>
                        <span className="text-muted-foreground truncate">{entry.value}</span>
                        <span className="ml-auto text-muted-foreground tabular-nums shrink-0">{remaining}s left</span>
                      </>
                    ) : (
                      <span className="text-muted-foreground italic">not cached</span>
                    )}
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full transition-all ${alive ? 'bg-rose-500/70' : 'bg-transparent'}`}
                      style={{ width: alive ? `${Math.min(100, (remaining / Math.max(1, totalTtl)) * 100)}%` : '0%' }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="text-[11px] text-muted-foreground mt-3">
            product:404 is negative-cached for 5 ticks — penetration attempts answer from Redis, not the DB.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Request log</h3>
          <ul className="space-y-1.5 font-mono text-[11px] leading-relaxed min-h-44">
            {sim.log.map((line, i) => (
              <li
                key={`${tick}-${i}`}
                className={
                  line.includes('STAMPEDE') || line.includes('stampede')
                    ? 'text-rose-600 dark:text-rose-400 font-bold'
                    : line.includes('MISS')
                      ? 'text-amber-600 dark:text-amber-400'
                      : line.includes('HIT') || line.includes('coalesced')
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-muted-foreground'
                }
              >
                {line}
              </li>
            ))}
            {sim.log.length === 0 && <li className="text-muted-foreground">traffic starting…</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
