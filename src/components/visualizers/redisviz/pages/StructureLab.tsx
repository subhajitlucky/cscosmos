'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  emptyStore,
  executeCommand,
  getLiveEntry,
  type RedisEntry,
  type RedisStoreState,
} from '../lib/redisStore';
import { StructureVisualizer } from '../components/StructureVisualizer';

interface LabStep {
  command: string;
  caption: string;
}

interface LabDef {
  id: string;
  label: string;
  keyName: string;
  intro: string;
  steps: LabStep[];
}

const LABS: LabDef[] = [
  {
    id: 'hash',
    label: 'Hash buckets',
    keyName: 'user:1001',
    intro:
      'A hash is a field→value map. Small hashes pack into a listpack; large ones become a hashtable of buckets. Each field hashes (djb2 here, SipHash in real Redis) to a bucket — collisions chain inside the bucket. Watch updates land without touching sibling fields.',
    steps: [
      { command: 'HSET user:1001 name Ada', caption: 'First field creates the key (listpack encoding while tiny).' },
      { command: 'HSET user:1001 city Pune', caption: 'A second field packs beside the first — still one small allocation.' },
      { command: 'HSET user:1001 plan pro', caption: 'Multi-field writes stay atomic: readers never see half a record.' },
      { command: 'HINCRBY user:1001 logins 1', caption: 'HINCRBY creates the missing field at 0, then increments it in place — highlighted.' },
      { command: 'HSET user:1001 city Mumbai', caption: 'Updating an existing field rewrites only that field\u2019s slot; siblings are untouched.' },
    ],
  },
  {
    id: 'list',
    label: 'List queue',
    keyName: 'jobs',
    intro:
      'Lists keep order and are O(1) at both ends (quicklist of listpack nodes). Producers LPUSH at the head; consumers RPOP at the tail — that pairing is FIFO. Flip the pop end and the same list becomes a stack.',
    steps: [
      { command: 'LPUSH jobs job-1', caption: 'First job enters at the head.' },
      { command: 'LPUSH jobs job-2', caption: 'Newest job also enters at the head — job-2 is now first in line from the left.' },
      { command: 'LPUSH jobs job-3', caption: 'Queue (head→tail): job-3, job-2, job-1. Oldest waits at the tail.' },
      { command: 'RPOP jobs', caption: 'Consumer takes from the tail: job-1 — first in, first out.' },
      { command: 'BLPOP jobs 1', caption: 'Blocking pop from the head side returns job-3 immediately (it would wait if empty).' },
    ],
  },
  {
    id: 'zset',
    label: 'Sorted-set skiplist',
    keyName: 'game:42',
    intro:
      'A sorted set is two structures in one: a dict for O(1) score lookups and a skiplist for ranked order. Lanes are express links: higher lanes skip over members, which is how rank queries jump in O(log N). Levels here are deterministic per member (hash-based) for stable teaching visuals.',
    steps: [
      { command: 'ZADD game:42 1500 ada', caption: 'Ada enters at score 1500 — one node, linked at every level it owns.' },
      { command: 'ZADD game:42 2300 grace', caption: 'Grace outranks Ada immediately; the ladder re-sorts by (score, member).' },
      { command: 'ZADD game:42 1800 linus', caption: 'Linus slots between them — insertion relinks only neighbours.' },
      { command: 'ZINCRBY game:42 900 ada', caption: 'Ada jumps to 2400 and leapfrogs to the top — highlighted in both dict and ladder views.' },
      { command: 'ZPOPMIN game:42', caption: 'Pop-min removes the lowest node (linus, 1800) and splices the lanes around it.' },
    ],
  },
];

function memberLevel(member: string): number {
  let h = 5381;
  for (let i = 0; i < member.length; i += 1) h = ((h << 5) + h + member.charCodeAt(i)) >>> 0;
  return 1 + (h % 3); // 1–3 lanes, deterministic per member
}

function SkiplistLanes({ members }: { members: string[] }) {
  if (members.length === 0) return null;
  const maxLevel = Math.max(...members.map(memberLevel));
  const laneLabels = Array.from({ length: maxLevel }, (_, i) => maxLevel - i);
  return (
    <div className="space-y-1.5">
      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        Skip list lanes (express links by level)
      </div>
      {laneLabels.map((lane) => (
        <div key={lane} className="flex items-center gap-2">
          <span className="w-8 shrink-0 font-mono text-[10px] font-bold text-muted-foreground">L{lane - 1}</span>
          <div className="flex flex-1 flex-wrap items-center gap-1">
            {members.map((m) => (
              <span
                key={m}
                className={`px-1.5 py-0.5 rounded font-mono text-[10px] border ${
                  memberLevel(m) >= lane
                    ? 'border-rose-500/50 bg-rose-500/10 text-foreground'
                    : 'border-dashed border-border text-muted-foreground/50'
                }`}
              >
                {m}
              </span>
            ))}
          </div>
        </div>
      ))}
      <p className="text-[11px] text-muted-foreground">
        Search starts on the top lane and drops down — spans make rank counting logarithmic.
      </p>
    </div>
  );
}

export default function StructureLab() {
  const [labId, setLabId] = useState<string>(LABS[0].id);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const lab = LABS.find((l) => l.id === labId) ?? LABS[0];

  const snapshots = useMemo(() => {
    const now = 1_718_000_000_000;
    const states: RedisStoreState[] = [emptyStore()];
    const highlights: string[][] = [[]];
    let current: RedisStoreState = emptyStore();
    for (const step of lab.steps) {
      const outcome = executeCommand(current, step.command, now);
      current = outcome.state;
      states.push(current);
      highlights.push(outcome.result.touchedMembers);
    }
    return { states, highlights, now };
  }, [labId]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= lab.steps.length) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);
    return () => clearInterval(id);
  }, [playing, lab.steps.length]);

  const switchLab = (id: string) => {
    setLabId(id);
    setStepIdx(0);
    setPlaying(false);
  };

  const entry: RedisEntry | undefined = getLiveEntry(snapshots.states[stepIdx], lab.keyName, snapshots.now);
  const highlight = snapshots.highlights[stepIdx] ?? [];
  const isZset = lab.id === 'zset';
  const zMembers =
    isZset && entry && entry.value.type === 'zset'
      ? [...entry.value.value.entries()].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1)).map(([m]) => m)
      : [];

  return (
    <div className="space-y-6 pb-24 max-w-7xl mx-auto px-4 sm:px-6 pt-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-border/80 bg-muted/30 text-muted-foreground font-mono text-xs">
          <Layers className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
          <span>Step-through data-structure anatomy</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Structure Anatomy Lab</h1>
        <p className="text-sm text-muted-foreground max-w-3xl leading-relaxed">{lab.intro}</p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {LABS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => switchLab(l.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              l.id === labId
                ? 'bg-foreground text-background font-semibold shadow-xs'
                : 'border border-border bg-card hover:bg-muted/40 text-muted-foreground'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <div className="rounded-xl border border-border bg-card p-4 space-y-4 h-fit">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
              Step {stepIdx} / {lab.steps.length}
            </div>
            <input
              type="range"
              min={0}
              max={lab.steps.length}
              value={stepIdx}
              onChange={(e) => {
                setPlaying(false);
                setStepIdx(Number(e.target.value));
              }}
              aria-label="Lab step"
              className="w-full accent-rose-600"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx(0);
              }}
              className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              aria-label="Reset lab"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx((v) => Math.max(0, v - 1));
              }}
              disabled={stepIdx === 0}
              className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
              aria-label="Previous step"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (stepIdx >= lab.steps.length) {
                  setStepIdx(0);
                  setPlaying(true);
                } else {
                  setPlaying((p) => !p);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {playing ? 'Pause' : stepIdx >= lab.steps.length ? 'Replay' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx((v) => Math.min(lab.steps.length, v + 1));
              }}
              disabled={stepIdx >= lab.steps.length}
              className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
              aria-label="Next step"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            <div className="font-mono text-sm font-bold text-foreground bg-muted/30 border border-border rounded-lg px-3 py-2.5 break-all">
              {stepIdx === 0 ? `# ${lab.keyName} does not exist yet` : lab.steps[stepIdx - 1].command}
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {stepIdx === 0
                ? 'Press Next (or Play) to execute the first command and watch the structure materialise.'
                : lab.steps[stepIdx - 1].caption}
            </p>
          </div>

          <ol className="space-y-1">
            {lab.steps.map((s, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setStepIdx(i + 1);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg font-mono text-[11px] transition-colors ${
                    stepIdx === i + 1
                      ? 'bg-rose-500/10 border border-rose-500/40 text-foreground'
                      : 'border border-transparent text-muted-foreground hover:bg-muted/40'
                  }`}
                >
                  {i + 1}. {s.command}
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-4 min-w-0">
          <div className="rounded-xl border border-border bg-card p-4">
            <StructureVisualizer
              keyName={lab.keyName}
              entry={entry}
              highlightMembers={highlight}
              now={snapshots.now}
            />
          </div>
          {isZset && (
            <div className="rounded-xl border border-border bg-card p-4">
              <SkiplistLanes members={zMembers} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
