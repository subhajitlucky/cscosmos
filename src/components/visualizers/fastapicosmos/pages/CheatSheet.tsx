'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Copy, Search, Terminal } from 'lucide-react';
import { FASTAPI_CHEATSHEET } from '../data/cheatsheet';

export function CheatSheet() {
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FASTAPI_CHEATSHEET.map((section) => ({
      ...section,
      snippets: section.snippets.filter(
        (snippet) =>
          q.length === 0 ||
          snippet.title.toLowerCase().includes(q) ||
          snippet.description.toLowerCase().includes(q) ||
          snippet.code.toLowerCase().includes(q),
      ),
    })).filter((section) => section.snippets.length > 0);
  }, [query]);

  const copy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 1800);
    } catch {
      // Clipboard may be unavailable; the code stays selectable.
    }
  };

  return (
    <div className="fastapi-transit-page">
      <header className="fastapi-cheat-hero">
        <div>
          <div className="fastapi-transit-badge">
            <Terminal className="h-3.5 w-3.5" /> ASGI Transit · production cheat sheet
          </div>
          <h1 className="font-display">
            Copy-ready FastAPI
            <br />
            <span>recipes and reroutes.</span>
          </h1>
          <p>
            Verified patterns for async versus sync routing, yield dependencies, strict Pydantic
            contracts, SSE/WebSocket cleanup, worker deployment, domain exceptions, and test
            overrides.
          </p>
        </div>
        <div className="fastapi-cheat-actions">
          <Link href="/fastapicosmos/problems" className="fastapi-btn fastapi-btn-accent">
            Practice 12 drills <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/fastapicosmos/learn" className="fastapi-btn fastapi-btn-muted">
            Concept map
          </Link>
        </div>
      </header>

      <label className="fastapi-cheat-search">
        <span className="sr-only">Search cheat sheet snippets</span>
        <Search className="h-4 w-4" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search recipes (yield, streaming, HTTPBearer, workers...)"
        />
      </label>

      <div className="space-y-8">
        {filtered.map((section) => (
          <section key={section.id} className="fastapi-cheat-section">
            <div className="border-b border-[var(--fastapi-border-subtle)] pb-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--fastapi-teal-text)]">
                {section.label}
              </p>
              <p className="mt-1 text-xs text-[var(--fastapi-muted)]">{section.summary}</p>
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {section.snippets.map((snippet) => (
                <article
                  key={snippet.id}
                  className="overflow-hidden rounded-xl border border-[var(--fastapi-border-subtle)] bg-[var(--fastapi-surface)]"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-[var(--fastapi-border-subtle)] p-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-[var(--fastapi-text)]">
                        {snippet.title}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--fastapi-muted)]">
                        {snippet.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copy(snippet.id, snippet.code)}
                      aria-label={
                        copiedId === snippet.id
                          ? `Copied ${snippet.title}`
                          : `Copy ${snippet.title}`
                      }
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--fastapi-border-subtle)] text-[var(--fastapi-muted)] transition-colors hover:border-[var(--fastapi-teal-text)] hover:text-[var(--fastapi-text)]"
                    >
                      {copiedId === snippet.id ? (
                        <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto bg-[var(--fastapi-bg)] p-4 font-mono text-[11px] leading-relaxed text-[var(--fastapi-text)]">
                    <code>{snippet.code}</code>
                  </pre>
                </article>
              ))}
            </div>
          </section>
        ))}
        {filtered.length === 0 && (
          <p className="rounded-xl border border-dashed border-[var(--fastapi-border-subtle)] p-6 text-center text-sm text-[var(--fastapi-muted)]">
            No recipes match that search. Try “yield”, “stream”, or “workers”.
          </p>
        )}
      </div>
    </div>
  );
}

export default CheatSheet;
