'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  FileCode2,
  Search,
} from 'lucide-react';
import { REDIS_CHEATSHEET } from '../data/cheatsheet';

export default function CheatSheet() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedSection, setSelectedSection] = useState<string>('all');

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredSections = REDIS_CHEATSHEET.filter((sec) => {
    if (selectedSection !== 'all' && sec.id !== selectedSection) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      sec.title.toLowerCase().includes(q) ||
      sec.subtitle.toLowerCase().includes(q) ||
      sec.recipes.some(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q),
      )
    );
  });

  return (
    <div className="space-y-10 pb-24 max-w-5xl mx-auto px-4 sm:px-6 pt-10 text-foreground">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-border/80 bg-muted/30 text-muted-foreground font-mono text-xs">
          <FileCode2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
          <span>Production Reference • {REDIS_CHEATSHEET.length} Command Modules</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
          Redis Command Cheatsheet
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
          The commands behind sessions, queues, leaderboards, and limiters — with the production
          pitfalls that usually arrive a sprint later than the feature.
        </p>
      </div>

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search commands, patterns (BLPOP, ZINCRBY, stampede)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-1 focus:ring-foreground transition-colors shadow-xs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[{ id: 'all', title: 'All Modules' }, ...REDIS_CHEATSHEET].map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setSelectedSection(sec.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                selectedSection === sec.id
                  ? 'bg-foreground text-background font-semibold shadow-xs'
                  : 'border border-border bg-card hover:bg-muted/40 text-muted-foreground'
              }`}
            >
              {sec.title}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-12">
        {filteredSections.map((sec) => (
          <section key={sec.id} className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-foreground">{sec.title}</h2>
              <p className="text-sm text-muted-foreground">{sec.subtitle}</p>
            </div>
            <div className="grid gap-4">
              {sec.recipes.map((recipe, idx) => {
                const copyId = `${sec.id}-${idx}`;
                return (
                  <article key={copyId} className="rounded-xl border border-border bg-card p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-sm font-bold text-foreground">{recipe.title}</h3>
                      <button
                        type="button"
                        onClick={() => handleCopy(recipe.code, copyId)}
                        aria-label="Copy code"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors shrink-0"
                      >
                        {copiedId === copyId ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedId === copyId ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{recipe.description}</p>
                    <pre className="p-3 rounded-lg border border-border bg-muted/10 font-mono text-xs text-foreground overflow-x-auto">
                      {recipe.code}
                    </pre>
                    {recipe.pitfall && (
                      <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span><span className="font-bold">Pitfall: </span>{recipe.pitfall}</span>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        ))}
        {filteredSections.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-12">
            No cheatsheet sections match that search.
          </p>
        )}
      </div>
    </div>
  );
}
