'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  HelpCircle,
  Layers,
  Terminal,
  Timer,
  Zap,
} from 'lucide-react';
import { REDIS_TOPICS, type RedisTopicCategory } from '../data/topics';
import { REDIS_FLASHCARDS } from '../data/flashcards';
import { REDIS_PROBLEMS } from '../data/problems';

const CATEGORY_LABELS: Record<RedisTopicCategory, string> = {
  architecture: 'Engine Architecture & Persistence',
  'strings-ttl': 'Strings, Counters & TTL',
  'hashes-lists': 'Hashes & Lists',
  'sets-sorted': 'Sets & Sorted Sets',
  messaging: 'Pub/Sub & Messaging',
  caching: 'Caching, Eviction & Patterns',
};

export default function Home() {
  const categories = Object.keys(CATEGORY_LABELS) as RedisTopicCategory[];
  return (
    <div className="space-y-16 pb-24 max-w-7xl mx-auto px-4 sm:px-6 pt-10">
      <section className="space-y-6 max-w-4xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-border/80 bg-muted/30 text-muted-foreground font-mono text-xs">
          <Zap className="w-3.5 h-3.5 text-rose-700 dark:text-rose-400" />
          <span>In-memory data structure engine &amp; visualizers</span>
        </div>

        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-foreground leading-tight">
          Master Redis &amp; In-Memory Data Structures
        </h1>

        <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-3xl mx-auto">
          A command-driven lab for the world&apos;s fastest data structures: single-threaded event loops,
          expiring keys, hash/list/set anatomy, skiplist leaderboards, eviction sampling, and the cache patterns
          that keep production systems alive at 100k ops/sec.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/redisviz/concepts"
            className="px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors shadow-xs flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4" />
            <span>Explore {REDIS_TOPICS.length} Concepts</span>
          </Link>

          <Link
            href="/redisviz/learn"
            className="px-5 py-2.5 rounded-lg border border-border bg-card hover:bg-muted/40 text-foreground font-semibold text-xs transition-colors shadow-xs flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4" />
            <span>Operator Path</span>
          </Link>

          <Link
            href="/redisviz/playground"
            className="px-5 py-2.5 rounded-lg border border-border bg-card hover:bg-muted/40 text-foreground font-semibold text-xs transition-colors shadow-xs flex items-center gap-2"
          >
            <Terminal className="w-4 h-4" />
            <span>Command Playground</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-border/60">
          <div className="p-3.5 rounded-xl border border-border bg-card text-left">
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground">
              {REDIS_TOPICS.length}
            </div>
            <div className="text-xs text-muted-foreground font-medium">Engine lessons</div>
          </div>
          <div className="p-3.5 rounded-xl border border-border bg-card text-left">
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground">3</div>
            <div className="text-xs text-muted-foreground font-medium">Interactive labs</div>
          </div>
          <div className="p-3.5 rounded-xl border border-border bg-card text-left">
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground text-rose-700 dark:text-rose-400">
              {REDIS_PROBLEMS.length}
            </div>
            <div className="text-xs text-muted-foreground font-medium">Command challenges</div>
          </div>
          <div className="p-3.5 rounded-xl border border-border bg-card text-left">
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground">
              {REDIS_FLASHCARDS.length}
            </div>
            <div className="text-xs text-muted-foreground font-medium">Staff flashcards</div>
          </div>
        </div>
      </section>

      <section className="grid sm:grid-cols-3 gap-6 pt-4">
        <Link
          href="/redisviz/concepts"
          className="p-6 rounded-xl bg-card border border-border hover:border-foreground/40 shadow-xs transition-colors space-y-3 group"
        >
          <div className="w-9 h-9 rounded-lg border border-border bg-muted/50 text-foreground flex items-center justify-center font-bold">
            <BookOpen className="w-4 h-4" />
          </div>
          <h3 className="text-base font-bold text-foreground group-hover:underline">
            {REDIS_TOPICS.length} Core Concepts
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            From the single-threaded event loop and TTL sampling to skiplist rankings, eviction policies,
            and cluster hash slots — each lesson ships real commands you can run in the playground.
          </p>
        </Link>

        <Link
          href="/redisviz/problems"
          className="p-6 rounded-xl bg-card border border-border hover:border-foreground/40 shadow-xs transition-colors space-y-3 group"
        >
          <div className="w-9 h-9 rounded-lg border border-border bg-muted/50 text-foreground flex items-center justify-center font-bold">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <h3 className="text-base font-bold text-foreground group-hover:underline">
            {REDIS_PROBLEMS.length} Practice Problems
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Prove it in the console: build the profile hash, drain the queue correctly, stage the leaderboard
            comeback — validated against the live store state.
          </p>
        </Link>

        <Link
          href="/redisviz/flashcards"
          className="p-6 rounded-xl bg-card border border-border hover:border-foreground/40 shadow-xs transition-colors space-y-3 group"
        >
          <div className="w-9 h-9 rounded-lg border border-border bg-muted/50 text-foreground flex items-center justify-center font-bold">
            <HelpCircle className="w-4 h-4" />
          </div>
          <h3 className="text-base font-bold text-foreground group-hover:underline">
            {REDIS_FLASHCARDS.length} Senior Flashcards
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            High-yield questions on expiry sampling, encodings, eviction approximations, stampede patterns,
            and when Redis is simply the wrong store.
          </p>
        </Link>
      </section>

      <section className="space-y-4 pt-4 border-t border-border/60">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-foreground">Interactive Engine Simulators</h2>
            <p className="text-xs text-muted-foreground">Step through data-structure anatomy, expiry/eviction, and cache failure modes</p>
          </div>
          <Link
            href="/redisviz/cheatsheet"
            className="text-xs font-semibold text-rose-700 dark:text-rose-400 hover:underline flex items-center gap-1"
          >
            <span>View Cheatsheet</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            href="/redisviz/structure-lab"
            className="p-4 rounded-xl border border-border bg-card hover:border-foreground/40 transition-colors space-y-2 group"
          >
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-400 flex items-center justify-center font-bold">
              <Layers className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-foreground group-hover:underline">Structure Anatomy Lab</h4>
            <p className="text-xs text-muted-foreground">Hash buckets, listpack nodes, intsets and skiplist lanes — step through inserts command by command.</p>
          </Link>

          <Link
            href="/redisviz/ttl-lab"
            className="p-4 rounded-xl border border-border bg-card hover:border-foreground/40 transition-colors space-y-2 group"
          >
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold">
              <Timer className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-foreground group-hover:underline">TTL &amp; Eviction Lab</h4>
            <p className="text-xs text-muted-foreground">Watch the expiry sampler delete due keys and maxmemory evict by policy: LRU, LFU-sampled, TTL-first.</p>
          </Link>

          <Link
            href="/redisviz/cache-lab"
            className="p-4 rounded-xl border border-border bg-card hover:border-foreground/40 transition-colors space-y-2 group"
          >
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
              <Database className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-foreground group-hover:underline">Cache Patterns Lab</h4>
            <p className="text-xs text-muted-foreground">Cache-aside under traffic: hits, misses, stampedes — and the locks/jitter that tame them.</p>
          </Link>
        </div>
      </section>

      <section className="space-y-4 pt-4 border-t border-border/60">
        <h2 className="text-xl font-bold text-foreground">Syllabus</h2>
        <div className="grid gap-6 md:grid-cols-2">
          {categories.map((cat) => {
            const items = REDIS_TOPICS.filter((t) => t.category === cat);
            if (items.length === 0) return null;
            return (
              <div key={cat} className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {CATEGORY_LABELS[cat]} ({items.length})
                </h3>
                <ul className="space-y-1">
                  {items.map((t) => (
                    <li key={t.id}>
                      <Link
                        href={`/redisviz/concepts/${t.id}`}
                        className="flex items-baseline gap-2 text-sm text-foreground/90 hover:text-foreground hover:underline"
                      >
                        <span className="font-mono text-[11px] text-rose-700 dark:text-rose-400 shrink-0">
                          {t.topicNumber.toString().padStart(2, '0')}
                        </span>
                        <span>{t.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
