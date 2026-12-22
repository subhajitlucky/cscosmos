'use client';

import { useMemo, useState } from 'react';
import { Check, Copy, Search, Terminal } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  MLAI_CHEAT_GROUPS,
  MLAI_CHEATSHEET,
  type MlaiCheat,
} from '../data/cheatsheet';

export default function CheatSheetPage() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<'all' | string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MLAI_CHEATSHEET.filter((cheat) => {
      const matchesGroup = group === 'all' || cheat.group === group;
      const matchesQuery =
        !q ||
        cheat.title.toLowerCase().includes(q) ||
        cheat.when.toLowerCase().includes(q) ||
        cheat.note.toLowerCase().includes(q) ||
        cheat.code.toLowerCase().includes(q);
      return matchesGroup && matchesQuery;
    });
  }, [group, query]);

  const copy = async (cheat: MlaiCheat) => {
    try {
      await navigator.clipboard.writeText(cheat.code);
      setCopiedId(cheat.id);
      window.setTimeout(() => setCopiedId((current) => (current === cheat.id ? null : current)), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const groups = MLAI_CHEAT_GROUPS.filter(
    (item) => group === 'all' || item.id === group,
  );

  return (
    <div className="ml-container" style={{ paddingBlock: 'clamp(1.8rem, 4vw, 3rem)' }}>
      <header style={{ marginBottom: '1.5rem' }}>
        <div className="ml-kicker">
          <Terminal className="h-3.5 w-3.5" aria-hidden="true" /> Recipe book · 18 copy-ready snippets
        </div>
        <h1 className="ml-h1" style={{ marginTop: '0.6rem', fontSize: 'clamp(2.1rem, 4.6vw, 3.4rem)' }}>
          The commands you need at 03:00.
        </h1>
        <p className="ml-lead" style={{ marginTop: '0.85rem', maxWidth: '44rem' }}>
          Load-bearing snippets for leakage-free training, evaluation, LLM/RAG engineering,
          and production operations. Each one pairs the command with when to reach for it and
          the trap it prevents.
        </p>

        <div className="ml-index-controls">
          <div className="ml-index-search">
            <Search className="ml-index-search-icon h-4 w-4" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search recipes — split, calibration, LoRA, vLLM, PSI..."
              aria-label="Search recipes"
              className="ml-input"
            />
          </div>
          <div className="ml-filter-row">
            <span className="ml-filter-label">Group</span>
            <div className="ml-filter-group" role="group" aria-label="Recipe group">
              <button
                type="button"
                className={cn('ml-tab', group === 'all' && 'is-active')}
                aria-pressed={group === 'all'}
                onClick={() => setGroup('all')}
              >
                All
              </button>
              {MLAI_CHEAT_GROUPS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cn('ml-tab', group === item.id && 'is-active')}
                  aria-pressed={group === item.id}
                  onClick={() => setGroup(item.id)}
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {filtered.length === 0 ? (
        <div className="ml-empty-state">
          <h2 className="ml-h3">No recipes match that search</h2>
          <button
            type="button"
            className="ml-btn ml-btn-primary ml-btn-sm"
            onClick={() => {
              setQuery('');
              setGroup('all');
            }}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="ml-stack ml-gap-xl">
          {groups.map((meta) => {
            const items = filtered.filter((cheat) => cheat.group === meta.id);
            if (items.length === 0) return null;
            return (
              <section key={meta.id} aria-labelledby={`cheat-${meta.id}`}>
                <div className="ml-between ml-row ml-wrap ml-gap-sm" style={{ marginBottom: '0.8rem' }}>
                  <div>
                    <h2 id={`cheat-${meta.id}`} className="ml-h2" style={{ fontSize: '1.65rem' }}>
                      {meta.title}
                    </h2>
                    <p className="ml-body" style={{ fontSize: '0.9rem', marginTop: '0.3rem' }}>
                      {meta.subtitle}
                    </p>
                  </div>
                  <span className="ml-chip">{items.length} recipes</span>
                </div>

                <div className="ml-stack ml-gap-md">
                  {items.map((cheat) => {
                    const copied = copiedId === cheat.id;
                    return (
                      <article key={cheat.id} className="ml-cheat-card" data-testid="cheat-card">
                        <div className="ml-cheat-meta">
                          <div className="ml-between ml-row ml-wrap ml-gap-sm">
                            <h3 style={{ fontSize: '1.02rem', letterSpacing: '-0.02em' }}>
                              {cheat.title}
                            </h3>
                            <span className="ml-chip ml-chip-teal">{cheat.language}</span>
                          </div>
                          <p className="ml-body" style={{ fontSize: '0.9rem', marginTop: '0.35rem' }}>
                            <strong style={{ color: 'var(--ml-ink)' }}>When:</strong> {cheat.when}
                          </p>
                        </div>
                        <div className="ml-code" style={{ borderRadius: 0, border: 0 }}>
                          <div className="ml-code-header">
                            <span>recipe · {cheat.id}</span>
                            <button
                              type="button"
                              className="ml-code-copy"
                              onClick={() => copy(cheat)}
                              aria-label={
                                copied
                                  ? `Copied recipe: ${cheat.title}`
                                  : `Copy recipe: ${cheat.title}`
                              }
                            >
                              {copied ? (
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {copied ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                          <pre tabIndex={0}>
                            <code>{cheat.code}</code>
                          </pre>
                        </div>
                        <p className="ml-body" style={{ fontSize: '0.86rem', padding: '0.75rem 1rem', borderTop: '1px solid var(--ml-line)' }}>
                          {cheat.note}
                        </p>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
