'use client';

import React from 'react';
import { ArrowRight, Clock3, KeyRound } from 'lucide-react';
import {
  encodingOf,
  sortedZset,
  type RedisEntry,
} from '../lib/redisStore';

const TYPE_BADGE: Record<RedisEntry['value']['type'], string> = {
  string: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30',
  hash: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
  list: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/30',
  set: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  zset: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30',
};

function djb2(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

interface Props {
  keyName: string | null;
  entry: RedisEntry | undefined;
  highlightMembers?: string[];
  now: number;
}

export function StructureVisualizer({ keyName, entry, highlightMembers = [], now }: Props) {
  const hl = new Set(highlightMembers);
  const chip = (active: boolean) =>
    active
      ? 'border-rose-500 bg-rose-500/10 text-foreground'
      : 'border-border bg-muted/30 text-foreground';

  if (!keyName) {
    return (
      <div className="h-full min-h-40 rounded-xl border border-dashed border-border flex flex-col items-center justify-center gap-2 text-muted-foreground p-6 text-center">
        <KeyRound className="w-6 h-6" />
        <p className="text-xs">No key selected. Run a command or pick a key from the keyspace.</p>
      </div>
    );
  }
  if (!entry) {
    return (
      <div className="h-full min-h-40 rounded-xl border border-dashed border-border flex flex-col items-center justify-center gap-2 text-muted-foreground p-6 text-center">
        <KeyRound className="w-6 h-6" />
        <p className="text-xs font-mono">"{keyName}" does not exist (expired or never created)</p>
      </div>
    );
  }

  const v = entry.value;
  const ttlMs = entry.expiresAt === null ? null : entry.expiresAt - now;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm font-bold text-foreground break-all">{keyName}</span>
        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wide ${TYPE_BADGE[v.type]}`}>
          {v.type}
        </span>
        <span className="px-2 py-0.5 rounded-full border border-border bg-muted/40 text-[10px] font-mono text-muted-foreground">
          encoding: {encodingOf(entry)}
        </span>
        {ttlMs !== null && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-border bg-muted/40 text-[10px] font-mono text-muted-foreground">
            <Clock3 className="w-3 h-3" /> TTL {Math.max(0, Math.ceil(ttlMs / 1000))}s
          </span>
        )}
      </div>

      {v.type === 'string' && (
        <div className={`rounded-xl border p-4 font-mono text-sm break-all ${chip(hl.has(keyName))}`}>
          {v.value === '' ? <span className="text-muted-foreground">(empty string)</span> : v.value}
          <div className="mt-1 text-[10px] text-muted-foreground">{v.value.length} bytes · SDS string (embstr ≤44B · raw above · int if integer)</div>
        </div>
      )}

      {v.type === 'hash' && (
        <div className="space-y-2">
          <HashBuckets fields={[...v.value.entries()]} highlight={hl} />
          <p className="text-[11px] text-muted-foreground">
            listpack when small, hashtable when large — fields hash into buckets (8 shown, djb2).
          </p>
        </div>
      )}

      {v.type === 'list' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">HEAD</span>
            {v.value.map((item, idx) => (
              <React.Fragment key={idx}>
                <span className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs ${chip(hl.has(item))}`}>{item}</span>
                {idx < v.value.length - 1 && <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />}
              </React.Fragment>
            ))}
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">TAIL</span>
            {v.value.length === 0 && <span className="text-xs text-muted-foreground">(empty)</span>}
          </div>
          <p className="text-[11px] text-muted-foreground">quicklist: linked listpack nodes — O(1) at both ends.</p>
        </div>
      )}

      {v.type === 'set' && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {[...v.value].sort().map((member) => (
              <span key={member} className={`px-2.5 py-1 rounded-full border font-mono text-xs ${chip(hl.has(member))}`}>
                {member}
              </span>
            ))}
            {v.value.size === 0 && <span className="text-xs text-muted-foreground">(empty)</span>}
          </div>
          <p className="text-[11px] text-muted-foreground">{v.value.size} unique member(s) · intset when all-integer &amp; small, else hashtable.</p>
        </div>
      )}

      {v.type === 'zset' && (
        <div className="space-y-1.5">
          <ZSetRows members={sortedZset(v.value)} highlight={hl} />
          <p className="text-[11px] text-muted-foreground">dict (score lookup) + skiplist (order) — ties break lexicographically.</p>
        </div>
      )}
    </div>
  );
}

function HashBuckets({ fields, highlight }: { fields: [string, string][]; highlight: Set<string> }) {
  const BUCKETS = 8;
  const buckets: [string, string][][] = Array.from({ length: BUCKETS }, () => []);
  for (const [f, val] of fields) buckets[djb2(f) % BUCKETS].push([f, val]);
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
      {buckets.map((bucket, i) => (
        <div key={i} className="rounded-lg border border-border bg-muted/20 p-2 min-h-16">
          <div className="text-[10px] font-mono font-bold text-muted-foreground mb-1">bucket {i}</div>
          <div className="space-y-1">
            {bucket.map(([f, val]) => (
              <div
                key={f}
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] border ${
                  highlight.has(f)
                    ? 'border-rose-500 bg-rose-500/10 text-foreground'
                    : 'border-border bg-background text-foreground'
                }`}
              >
                {f}: {val}
              </div>
            ))}
            {bucket.length === 0 && <div className="text-[10px] text-muted-foreground/60 font-mono">∅</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

function ZSetRows({ members, highlight }: { members: [string, number][]; highlight: Set<string> }) {
  const max = Math.max(1, ...members.map(([, s]) => Math.abs(s)));
  return (
    <div className="space-y-1">
      {members.map(([member, score], idx) => (
        <div key={member} className="flex items-center gap-2">
          <span className="w-6 shrink-0 text-right font-mono text-[11px] text-muted-foreground">#{idx}</span>
          <span
            className={`px-2 py-1 rounded-md border font-mono text-xs min-w-28 ${
              highlight.has(member)
                ? 'border-rose-500 bg-rose-500/10 text-foreground'
                : 'border-border bg-muted/30 text-foreground'
            }`}
          >
            {member}
          </span>
          <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-rose-500/70 transition-all"
              style={{ width: `${Math.max(4, (Math.abs(score) / max) * 100)}%` }}
            />
          </div>
          <span className="font-mono text-xs text-foreground w-14 text-right">{score}</span>
        </div>
      ))}
      {members.length === 0 && <p className="text-xs text-muted-foreground">(empty)</p>}
    </div>
  );
}
