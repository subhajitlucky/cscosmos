'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Check,
  Copy,
  Search,
  Terminal,
  X,
} from 'lucide-react';
import { K8S_CHEATSHEET, K8S_CHEATSHEET_COUNT } from '../data/cheatsheet';

const BASE = '/devops/k8scosmos';

export default function CheatSheet() {
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const sections = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return K8S_CHEATSHEET.map((section) => ({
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
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 1600);
    } catch {
      // Clipboard blocked; snippet remains selectable.
    }
  }

  return (
    <div className="k8-container k8-page k8-runbook-page">
      <div className="k8-dossier-topline">
        <Link href={`${BASE}/labs`} className="k8-back-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Study tools
        </Link>
        <span className="k8-dossier-crumb">Runbook · {K8S_CHEATSHEET_COUNT} copy-ready recipes</span>
        <span className="k8-dossier-count">kubectl · v1.32</span>
      </div>

      <header className="k8-page-head">
        <div>
          <p className="k8-kicker">Ops runbook · evidence-first commands</p>
          <h1 className="k8-h1 k8-h1-sm">kubectl, without the guesswork.</h1>
          <p className="k8-lede">
            Copy-ready commands for cluster inspection, scheduling triage, placement policy, and
            safe operations. Each recipe includes the field to read and the trap to avoid.
          </p>
          <div className="k8-actions">
            <Link href={`${BASE}/problems`} className="k8-btn k8-btn-amber">
              <Terminal className="h-4 w-4" aria-hidden="true" /> Practice incidents
            </Link>
            <Link href={`${BASE}/playground`} className="k8-btn k8-btn-outline">
              kubectl sandbox
            </Link>
          </div>
        </div>
      </header>

      <div className="k8-runbook-layout">
        <aside className="k8-runbook-rail">
          <div className="k8-search">
            <Search className="h-4 w-4" aria-hidden="true" />
            <label htmlFor="k8-recipe-search" className="k8-visually-hidden">Search runbook recipes</label>
            <input
              id="k8-recipe-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="drain, taint, events, rollback…"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="Clear recipe search">
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <nav aria-label="Runbook sections">
            <span className="k8-micro">Sections</span>
            {K8S_CHEATSHEET.map((section) => (
              <a key={section.id} href={`#recipe-${section.id}`}>
                <span>{section.title}</span>
                <em>{section.snippets.length}</em>
              </a>
            ))}
          </nav>
          <div className="k8-runbook-note">
            <BookMarked className="h-4 w-4" aria-hidden="true" />
            <p>All examples target a fictional cluster with 3 workers, one GPU node, and the prod-us-east context.</p>
          </div>
        </aside>

        <div className="k8-runbook-main">
          <div className="k8-board-bar" role="status" aria-live="polite">
            <span>Showing {shown} of {K8S_CHEATSHEET_COUNT} recipes{search.trim() ? ` matching “${search.trim()}”` : ''}.</span>
            {search && (
              <button type="button" className="k8-link-btn" onClick={() => setSearch('')}>Clear search</button>
            )}
          </div>

          {sections.length === 0 ? (
            <div className="k8-empty">
              <Search className="h-5 w-5" aria-hidden="true" />
              <h2>No recipe matches that search.</h2>
              <button type="button" className="k8-btn k8-btn-outline" onClick={() => setSearch('')}>Reset search</button>
            </div>
          ) : (
            sections.map((section) => (
              <section key={section.id} id={`recipe-${section.id}`} className="k8-recipe-section">
                <div className="k8-recipe-section-head">
                  <span className="k8-recipe-index">{String(K8S_CHEATSHEET.findIndex((item) => item.id === section.id) + 1).padStart(2, '0')}</span>
                  <div>
                    <span className="k8-micro">{section.category}</span>
                    <h2>{section.title}</h2>
                  </div>
                </div>
                <div className="k8-recipe-list">
                  {section.snippets.map((snippet, index) => {
                    const id = `${section.id}-${index}`;
                    return (
                      <article key={id} className="k8-recipe">
                        <div className="k8-recipe-top">
                          <div>
                            <h3>{snippet.title}</h3>
                            <p>{snippet.description}</p>
                          </div>
                          <button
                            type="button"
                            className="k8-btn k8-btn-outline k8-btn-sm"
                            onClick={() => copy(snippet.code, id)}
                            aria-label={`Copy recipe: ${snippet.title}`}
                          >
                            {copiedId === id ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                            {copiedId === id ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                        <div className="k8-code k8-recipe-code">
                          <pre tabIndex={0}><code>{snippet.code}</code></pre>
                        </div>
                        <p className="k8-recipe-tip"><strong>Field note:</strong> {snippet.tip}</p>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))
          )}

          <div className="k8-runbook-cta">
            <div>
              <span className="k8-micro">Turn commands into judgment</span>
              <h2>Read an event, then prove you know the fix.</h2>
            </div>
            <Link href={`${BASE}/problems`} className="k8-btn k8-btn-amber">
              Enter incident desk <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
