'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookMarked,
  Check,
  Copy,
  FlaskConical,
  Search,
  Terminal,
} from 'lucide-react';
import {
  DOCKER_CHEATSHEET,
  DOCKER_CHEATSHEET_COUNT,
} from '../data/cheatsheet';

export default function CheatSheet() {
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredSections = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return DOCKER_CHEATSHEET.map((section) => ({
      ...section,
      snippets: section.snippets.filter(
        (snippet) =>
          needle.length === 0 ||
          [snippet.title, snippet.description, snippet.code, snippet.tip]
            .join(' ')
            .toLowerCase()
            .includes(needle),
      ),
    })).filter((section) => section.snippets.length > 0);
  }, [search]);

  const shown = filteredSections.reduce((total, section) => total + section.snippets.length, 0);

  async function handleCopy(code: string, uniqueId: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(uniqueId);
      window.setTimeout(() => {
        setCopiedId((current) => (current === uniqueId ? null : current));
      }, 1800);
    } catch {
      // Clipboard access may be blocked; the code block remains selectable.
    }
  }

  return (
    <div className="dc-container dc-stack" style={{ gap: '1.15rem' }}>
      <div className="dc-between">
        <Link href="/dockercosmos/labs" className="dc-back-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Labs &amp; tools
        </Link>
        <span className="dc-badge">{DOCKER_CHEATSHEET_COUNT} copy-ready recipes</span>
      </div>

      <header className="dc-stack" style={{ gap: '0.55rem' }}>
        <div className="dc-row">
          <span className="dc-badge dc-badge-primary">
            <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
            Docker production command deck
          </span>
        </div>
        <h1 className="dc-h1" style={{ fontSize: 'clamp(1.9rem, 4vw, 2.85rem)' }}>
          Docker ops recipes
        </h1>
        <p className="dc-lede">
          Copy-ready commands for resource limits, state inspection, layers and volumes, bridge DNS,
          hardening, signals, and evidence-first debugging. Examples use fictional containers.
        </p>
        <div className="dc-actions">
          <Link href="/dockercosmos/labs" className="dc-btn dc-btn-primary">
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            Practice in labs
          </Link>
          <Link href="/dockercosmos/problems" className="dc-btn">
            <Terminal className="h-4 w-4" aria-hidden="true" />
            Incident docket
          </Link>
        </div>
      </header>

      <section className="dc-card dc-card-flat">
        <div className="dc-row" style={{ alignItems: 'flex-end' }}>
          <div className="dc-search">
            <Search className="h-4 w-4" aria-hidden="true" />
            <label htmlFor="dockercosmos-recipe-search" className="dc-visually-hidden">
              Search Docker ops recipes
            </label>
            <input
              id="dockercosmos-recipe-search"
              type="search"
              className="dc-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search limits, inspect, OOM, volume, DNS, compose…"
            />
          </div>
          {search && (
            <button type="button" className="dc-btn dc-btn-ghost dc-btn-sm" onClick={() => setSearch('')}>
              Clear search
            </button>
          )}
        </div>
        <p className="dc-small dc-muted" style={{ margin: '0.6rem 0 0' }} role="status" aria-live="polite">
          Showing {shown} of {DOCKER_CHEATSHEET_COUNT} recipes
          {search.trim() ? ` matching “${search.trim()}”` : ''}.
        </p>
      </section>

      {filteredSections.length === 0 ? (
        <div className="dc-empty">
          No recipe matches that search.
          <div style={{ marginTop: '0.7rem' }}>
            <button type="button" className="dc-btn dc-btn-sm" onClick={() => setSearch('')}>
              Reset search
            </button>
          </div>
        </div>
      ) : (
        filteredSections.map((section) => (
          <section key={section.id} className="dc-section">
            <div className="dc-section-head">
              <div>
                <p className="dc-kicker">{section.category}</p>
                <h2 className="dc-h2" style={{ fontSize: '1.35rem' }}>{section.title}</h2>
              </div>
            </div>
            <div className="dc-cheat-grid">
              {section.snippets.map((snippet, index) => {
                const uniqueId = `${section.id}-${index}`;
                return (
                  <article key={uniqueId} className="dc-cheat-card">
                    <div className="dc-between">
                      <h3>{snippet.title}</h3>
                      <button
                        type="button"
                        className="dc-btn dc-btn-sm"
                        onClick={() => handleCopy(snippet.code, uniqueId)}
                        aria-label={`Copy recipe: ${snippet.title}`}
                      >
                        {copiedId === uniqueId ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {copiedId === uniqueId ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p>{snippet.description}</p>
                    <div className="dc-code">
                      <pre tabIndex={0}>
                        <code>{snippet.code}</code>
                      </pre>
                    </div>
                    <p style={{ fontSize: '0.71rem' }}>
                      <strong style={{ color: 'var(--dc-ink)' }}>Pro tip:</strong> {snippet.tip}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
