'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Database,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Search,
  Shuffle,
} from 'lucide-react';
import { REDIS_FLASHCARDS } from '../data/flashcards';

export default function Flashcards() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of REDIS_FLASHCARDS) counts.set(c.category, (counts.get(c.category) ?? 0) + 1);
    return ['All', ...[...counts.keys()]].map((id) => ({
      id,
      count: id === 'All' ? REDIS_FLASHCARDS.length : counts.get(id) ?? 0,
    }));
  }, []);

  const filtered = useMemo(
    () =>
      REDIS_FLASHCARDS.filter((c) => {
        const matchesCat = selectedCat === 'All' || c.category === selectedCat;
        const q = searchQuery.toLowerCase();
        const matchesSearch =
          c.question.toLowerCase().includes(q) || c.answer.toLowerCase().includes(q);
        return matchesCat && matchesSearch;
      }),
    [selectedCat, searchQuery],
  );

  const safeIndex = filtered.length === 0 ? 0 : Math.min(currentIndex, filtered.length - 1);
  const card = filtered[safeIndex];

  const move = (dir: 1 | -1) => {
    setIsFlipped(false);
    setCurrentIndex((prev) => {
      const next = prev + dir;
      if (next < 0) return filtered.length - 1;
      if (next >= filtered.length) return 0;
      return next;
    });
  };

  const shuffle = () => {
    setIsFlipped(false);
    setCurrentIndex(Math.floor(Math.random() * Math.max(1, filtered.length)));
  };

  return (
    <div className="space-y-8 pb-24 max-w-4xl mx-auto px-4 sm:px-6 pt-10">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-border/80 bg-muted/30 text-muted-foreground font-mono text-xs">
          <Database className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
          <span>Interview deck • {REDIS_FLASHCARDS.length} staff-level cards</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
          Redis Interview Flashcards
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
          Flip, shuffle, and drill the questions systems engineers actually get asked about Redis —
          expiry sampling, encodings, eviction approximations, and cache failure modes.
        </p>
      </div>

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search flashcards..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentIndex(0);
              setIsFlipped(false);
            }}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-1 focus:ring-foreground transition-colors shadow-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCat(cat.id);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                selectedCat === cat.id
                  ? 'bg-foreground text-background font-semibold shadow-xs'
                  : 'border border-border bg-card hover:bg-muted/40 text-muted-foreground'
              }`}
            >
              <span>{cat.id}</span>
              <span className="ml-1.5 opacity-60 font-mono text-[11px]">({cat.count})</span>
            </button>
          ))}
          <button
            type="button"
            onClick={shuffle}
            disabled={filtered.length === 0}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors disabled:opacity-40"
          >
            <Shuffle className="w-3.5 h-3.5" /> Shuffle
          </button>
        </div>
      </div>

      {card ? (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setIsFlipped((v) => !v)}
            aria-label={isFlipped ? 'Show question' : 'Reveal answer'}
            className="w-full text-left rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-4 hover:border-foreground/40 transition-colors min-h-64 flex flex-col"
          >
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-bold text-rose-600 dark:text-rose-400">
                {safeIndex + 1} / {filtered.length}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-muted text-muted-foreground">
                {card.difficulty}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono capitalize bg-muted/60 text-muted-foreground">
                {card.category}
              </span>
              <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                <RotateCcw className="w-3.5 h-3.5" /> Click to {isFlipped ? 'see question' : 'flip'}
              </span>
            </div>

            {!isFlipped ? (
              <>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <HelpCircle className="w-4 h-4 text-rose-500" /> Question
                </div>
                <p className="text-lg sm:text-xl font-bold text-foreground leading-snug">{card.question}</p>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <CheckBadge /> Answer
                </div>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{card.answer}</p>
                {card.code && (
                  <pre className="p-3 rounded-lg border border-border bg-muted/10 font-mono text-xs text-foreground overflow-x-auto">
                    {card.code}
                  </pre>
                )}
                <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
                  <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                  <span><span className="font-bold">Tip: </span>{card.tip}</span>
                </div>
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => move(-1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Previous
            </button>
            <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden mx-2">
              <div
                className="h-full bg-rose-500/80 transition-all"
                style={{ width: `${Math.round(((safeIndex + 1) / filtered.length) * 100)}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => move(1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            >
              Next <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-16">
          No flashcards match that filter. Clear the search or pick another category.
        </p>
      )}
    </div>
  );
}

function CheckBadge() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <path d="m9 11 3 3L22 4" />
    </svg>
  );
}
