'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Circle, CircleCheck, Search, X } from 'lucide-react';
import {
  SUPPLY_CONCEPTS,
  SUPPLY_PHASES,
  type SupplyPhaseId,
} from '../data/concepts';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/security/supplychain';
const STORAGE_KEY = 'supplychain_learn_progress';

export default function Concepts() {
  const { solved, toggleSolved } = usePracticeProgress(STORAGE_KEY);
  const [query, setQuery] = useState('');
  const [phase, setPhase] = useState<'all' | SupplyPhaseId>('all');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return SUPPLY_CONCEPTS.filter((concept) => {
      const inPhase = phase === 'all' || concept.phase === phase;
      const inQuery =
        needle.length === 0 ||
        [concept.title, concept.summary, concept.kicker, concept.definition]
          .join(' ')
          .toLowerCase()
          .includes(needle);
      return inPhase && inQuery;
    });
  }, [phase, query]);

  const reviewed = SUPPLY_CONCEPTS.filter((concept) => Boolean(solved[concept.id])).length;
  const phaseById = new Map(SUPPLY_PHASES.map((item) => [item.id, item]));

  return (
    <div className="ev-container ev-page">
      <header className="ev-page-head">
        <div>
          <span className="ev-mono-label">THE DOSSIER ARCHIVE · {SUPPLY_CONCEPTS.length} EXHIBITS</span>
          <h1 className="ev-h1 ev-h1-sm">Everything we can prove about the chain.</h1>
          <p className="ev-deck">
            Twelve evidence briefings across four chapters — definitions, working models, live
            exhibits, artifacts, failure signatures, and a cross-check for each. Search the archive
            or filter by chapter.
          </p>
        </div>
        <aside className="ev-ledger-card ev-ledger-card-compact">
          <div className="ev-ledger-card-head">
            <span className="ev-mono-label">ARCHIVE STATUS</span>
            <span className="ev-ledger-stamp">{reviewed}/{SUPPLY_CONCEPTS.length}</span>
          </div>
          <div className="ev-ledger-ticks" aria-hidden="true">
            {SUPPLY_CONCEPTS.map((concept) => <span key={concept.id} className={solved[concept.id] ? 'is-on' : ''} />)}
          </div>
          <p className="ev-small-note">Review stamps are shared with the custody path and saved locally.</p>
        </aside>
      </header>

      <section className="ev-archive-filter" aria-label="Archive filters">
        <div className="ev-search">
          <Search className="h-4 w-4" aria-hidden="true" />
          <label htmlFor="ev-archive-search" className="ev-visually-hidden">Search the dossier archive</label>
          <input id="ev-archive-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="search SBOM, VEX, Sigstore, SLSA, policy, runner…" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear archive search"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>}
        </div>
        <div className="ev-filter-tabs" role="group" aria-label="Filter by chapter">
          <button type="button" className={phase === 'all' ? 'is-active' : ''} aria-pressed={phase === 'all'} onClick={() => setPhase('all')}>All chapters</button>
          {SUPPLY_PHASES.map((item) => (
            <button key={item.id} type="button" className={phase === item.id ? 'is-active' : ''} aria-pressed={phase === item.id} onClick={() => setPhase(item.id)}>
              {item.number} · {item.name}
            </button>
          ))}
        </div>
        <p className="ev-archive-count" role="status" aria-live="polite">
          {filtered.length} of {SUPPLY_CONCEPTS.length} exhibits shown{query.trim() ? ` for “${query.trim()}”` : ''}
        </p>
      </section>

      {filtered.length === 0 ? (
        <div className="ev-empty">
          <h2>No exhibit answers that search.</h2>
          <p>Try “SBOM”, “attestation”, “keyless”, or clear the filters.</p>
          <button type="button" className="ev-btn ev-btn-outline" onClick={() => { setQuery(''); setPhase('all'); }}>Reset archive</button>
        </div>
      ) : (
        <div className="ev-archive-list">
          {filtered.map((concept) => {
            const done = Boolean(solved[concept.id]);
            const chapter = phaseById.get(concept.phase);
            return (
              <article key={concept.id} className={`ev-archive-row${done ? ' is-stamped' : ''}`}>
                <div className="ev-archive-number">
                  <span>{String(concept.number).padStart(2, '0')}</span>
                  <small>{chapter?.number}</small>
                </div>
                <div className="ev-archive-copy">
                  <span className="ev-archive-meta">{concept.kicker} · {concept.difficulty} · {concept.minutes} min</span>
                  <h2><Link href={`${BASE}/concepts/${concept.id}`}>{concept.title}</Link></h2>
                  <p>{concept.summary}</p>
                </div>
                <div className="ev-archive-actions">
                  <button
                    type="button"
                    className="ev-stamp-check"
                    onClick={() => toggleSolved(concept.id)}
                    aria-pressed={done}
                    aria-label={`${done ? 'Mark dossier unreviewed' : 'Log dossier reviewed'}: ${concept.title}`}
                  >
                    {done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-4 w-4" aria-hidden="true" />}
                  </button>
                  <Link href={`${BASE}/concepts/${concept.id}`} className="ev-archive-open" aria-label={`Open dossier: ${concept.title}`}>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
