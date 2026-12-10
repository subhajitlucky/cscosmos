'use client';

import React from 'react';
import { Terminal } from 'lucide-react';
import { CommandConsole } from '../components/CommandConsole';

const SAMPLE_SCRIPTS = [
  {
    name: 'Session + Counter',
    commands: [
      'SET sess:tok1 user42 EX 300',
      'INCR pageviews:home',
      'INCR pageviews:home',
      'TTL sess:tok1',
      'GET pageviews:home',
    ],
  },
  {
    name: 'Profile Hash',
    commands: [
      'HSET user:1001 name Ada city Pune plan pro',
      'HINCRBY user:1001 logins 1',
      'HGETALL user:1001',
      'OBJECT ENCODING user:1001',
    ],
  },
  {
    name: 'Job Queue (FIFO)',
    commands: [
      'LPUSH jobs send-mail-1 send-mail-2',
      'BLPOP jobs 1',
      'RPOP jobs',
      'LLEN jobs',
    ],
  },
  {
    name: 'Leaderboard Comeback',
    commands: [
      'ZADD game:42 1500 ada 2300 grace 1800 linus',
      'ZRANGE game:42 0 -1 WITHSCORES',
      'ZINCRBY game:42 900 ada',
      'ZRANK game:42 ada',
    ],
  },
];

export default function Playground() {
  return (
    <div className="space-y-6 pb-24 max-w-7xl mx-auto px-4 sm:px-6 pt-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-border/80 bg-muted/30 text-muted-foreground font-mono text-xs">
          <Terminal className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
          <span>In-memory command engine · 40+ commands · live structure inspector</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Interactive Command Playground
        </h1>
        <p className="text-sm text-muted-foreground max-w-3xl leading-relaxed">
          Type real Redis commands against a simulated store running entirely in your browser.
          Watch hash buckets fill, lists link up, skiplists reorder, and TTLs count down in the inspector.
          Wrong-type access, bad integers, and arity errors answer exactly like Redis.
        </p>
      </div>

      <CommandConsole
        sampleScripts={SAMPLE_SCRIPTS}
        initialCommands={SAMPLE_SCRIPTS[1].commands}
      />
    </div>
  );
}
