'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import { REDIS_TOPICS, type RedisTopicCategory } from '../data/topics';

const CATEGORY_LABELS: Record<RedisTopicCategory, string> = {
  architecture: 'Engine Architecture & Persistence',
  'strings-ttl': 'Strings, Counters & TTL',
  'hashes-lists': 'Hashes & Lists',
  'sets-sorted': 'Sets & Sorted Sets',
  messaging: 'Pub/Sub & Messaging',
  caching: 'Caching, Eviction & Patterns',
};

export default function Concepts() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = useMemo(() => {
    const counts = new Map<RedisTopicCategory, number>();
    for (const t of REDIS_TOPICS) counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
    return [
      { id: 'all', label: 'All Topics', count: REDIS_TOPICS.length },
      ...([...counts.entries()].map(([id, count]) => ({
        id,
        label: CATEGORY_LABELS[id],
        count,
      }))),
    ];
  }, []);

  const filtered = REDIS_TOPICS.filter((t) => {
    const matchesCat = selectedCategory === 'all' || t.category === selectedCategory;
    const q = search.toLowerCase();
    const matchesSearch =
      t.title.toLowerCase().includes(q) ||
      t.summary.toLowerCase().includes(q) ||
      t.definition.toLowerCase().includes(q) ||
      t.id.includes(q);
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-8 pb-24 max-w-7xl mx-auto px-4 sm:px-6 pt-10">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-border/80 bg-muted/30 text-muted-foreground font-mono text-xs">
          <BookOpen className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
          <span>Curriculum Directory • {REDIS_TOPICS.length} In-Depth Modules</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
          In-Memory Data Structure Concepts
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
          Master Redis internals from the single-threaded event loop and TTL sampling to skiplist rankings,
          eviction policies, cache stampede patterns, and cluster hash slots.
        </p>
      </div>

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search concepts, commands (ZADD, BLPOP), TTL, eviction..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-1 focus:ring-foreground transition-colors shadow-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-foreground text-background font-semibold shadow-xs'
                  : 'border border-border bg-card hover:bg-muted/40 text-muted-foreground'
              }`}
            >
              <span>{cat.label}</span>
              <span className="ml-1.5 opacity-60 font-mono text-[11px]">({cat.count})</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((topic) => (
          <Link
            key={topic.id}
            href={`/redisviz/concepts/${topic.id}`}
            className="p-5 rounded-xl border border-border bg-card hover:border-foreground/40 transition-colors space-y-2.5 group flex flex-col"
          >
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-bold text-rose-600 dark:text-rose-400">
                {topic.topicNumber.toString().padStart(2, '0')}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-muted text-muted-foreground">
                {topic.difficulty}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono capitalize bg-muted/60 text-muted-foreground">
                {CATEGORY_LABELS[topic.category]}
              </span>
            </div>
            <h3 className="text-sm font-bold text-foreground group-hover:underline leading-snug">
              {topic.title}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed flex-1">{topic.summary}</p>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
              Open lesson <ArrowRight className="w-3 h-3" />
            </span>
          </Link>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-16">
          No concepts match that search. Try a command name (ZADD, BLPOP) or a category.
        </p>
      )}
    </div>
  );
}
