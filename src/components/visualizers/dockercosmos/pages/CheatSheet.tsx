'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, BookMarked, Check, Copy, Search, Terminal, X } from 'lucide-react';
import { DOCKER_CHEATSHEET, DOCKER_CHEATSHEET_COUNT } from '../data/cheatsheet';

const BASE = '/devops/dockercosmos';

export default function CheatSheet() {
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  const sections = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return DOCKER_CHEATSHEET.map((section) => ({
      ...section,
      snippets: section.snippets.filter(
        (snippet) =>
          needle.length === 0 ||
          [snippet.title, snippet.description, snippet.code, snippet.tip].join(' ').toLowerCase().includes(needle),
      ),
    })).filter((section) => section.snippets.length > 0);
  }, [search]);

  const shown = sections.reduce((total, section) => total + section.snippets.length, 0);

  async function copy(code: string, id: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(id);
      window.setTimeout(() => setCopied((current) => (current === id ? null : current)), 1600);
    } catch {
      // Clipboard unavailable; code stays selectable.
    }
  }

  return (
    <div className="dd-container dd-page">
      <div className="dd-topline">
        <Link href={`${BASE}/labs`} className="dd-back-link"><ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Test bay floor</Link>
        <span className="dd-topline-label">Pocket manual · {DOCKER_CHEATSHEET_COUNT} recipes</span>
        <span className="dd-topline-label">Docker Engine · cgroup v2</span>
      </div>

      <header className="dd-page-head">
        <div>
          <p className="dd-kicker">Ops recipe wall · copy-ready commands</p>
          <h1 className="dd-h1 dd-h1-sm">The commands you need at 03:00.</h1>
          <p className="dd-lede">
            Production commands for resource limits, state inspection, layer and volume work,
            bridge DNS, hardening, graceful shutdown, and cleanup — each with the field note that
            explains why it works.
          </p>
          <div className="dd-actions">
            <Link href={`${BASE}/problems`} className="dd-btn dd-btn-orange"><Terminal className="h-4 w-4" aria-hidden="true" /> Practice breakdowns</Link>
            <Link href={`${BASE}/playground`} className="dd-btn dd-btn-outline">Docker CLI bench</Link>
          </div>
        </div>
      </header>

      <div className="dd-register-filter">
        <div className="dd-search">
          <Search className="h-4 w-4" aria-hidden="true" />
          <label htmlFor="dd-recipe-search" className="dd-visually-hidden">Search recipes</label>
          <input id="dd-recipe-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="limits, inspect, OOM, volume, DNS, compose…" />
          {search && <button type="button" onClick={() => setSearch('')} aria-label="Clear recipe search"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>}
        </div>
        <div className="dd-register-count" role="status" aria-live="polite">
          <span>Showing {shown} of {DOCKER_CHEATSHEET_COUNT} recipes{search.trim() ? ` matching “${search.trim()}”` : ''}.</span>
          {search && <button type="button" className="dd-text-btn" onClick={() => setSearch('')}>Clear search</button>}
        </div>
      </div>

      <div className="dd-recipe-layout">
        <aside className="dd-recipe-rail">
          <span className="dd-micro"><BookMarked className="h-3 w-3" /> Sections</span>
          {DOCKER_CHEATSHEET.map((section, index) => (
            <a key={section.id} href={`#dd-recipe-${section.id}`}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              {section.title}
            </a>
          ))}
          <p className="dd-recipe-note">Examples use fictional containers; adapt names and paths.</p>
        </aside>

        <div className="dd-recipe-main">
          {sections.length === 0 ? (
            <div className="dd-empty">
              <h2>No recipe matches that search.</h2>
              <button type="button" className="dd-btn dd-btn-outline" onClick={() => setSearch('')}>Reset search</button>
            </div>
          ) : (
            sections.map((section) => (
              <section key={section.id} id={`dd-recipe-${section.id}`} className="dd-recipe-section">
                <div className="dd-recipe-section-head">
                  <span className="dd-fig-tag">{section.category}</span>
                  <h2>{section.title}</h2>
                </div>
                <div className="dd-recipe-list">
                  {section.snippets.map((snippet, index) => {
                    const id = `${section.id}-${index}`;
                    return (
                      <article key={id} className="dd-recipe-card">
                        <div className="dd-recipe-card-top">
                          <div>
                            <h3>{snippet.title}</h3>
                            <p>{snippet.description}</p>
                          </div>
                          <button type="button" className="dd-btn dd-btn-outline dd-btn-sm" onClick={() => copy(snippet.code, id)} aria-label={`Copy recipe: ${snippet.title}`}>
                            {copied === id ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                            {copied === id ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                        <div className="dd-code dd-recipe-code">
                          <pre tabIndex={0}><code>{snippet.code}</code></pre>
                        </div>
                        <p className="dd-recipe-tip"><strong>Field note:</strong> {snippet.tip}</p>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))
          )}

          <div className="dd-next-panel">
            <div>
              <p className="dd-kicker">From commands to diagnosis</p>
              <h2 className="dd-h2">Work a real breakdown ticket next.</h2>
            </div>
            <Link href={`${BASE}/problems`} className="dd-btn dd-btn-orange">Open breakdown tickets <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </div>
  );
}
