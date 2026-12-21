'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, Copy, FlaskConical, Search, X } from 'lucide-react';
import { SUPPLY_RECIPES, SUPPLY_RECIPE_GROUPS } from '../data/cheatsheet';

const BASE = '/security/supplychain';

export default function CheatSheet() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<(typeof SUPPLY_RECIPE_GROUPS)[number]>('All');
  const [copied, setCopied] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return SUPPLY_RECIPES.filter((recipe) => {
      const inGroup = group === 'All' || recipe.group === group;
      const inQuery =
        needle.length === 0 ||
        [recipe.title, recipe.description, recipe.command, recipe.note, recipe.group].join(' ').toLowerCase().includes(needle);
      return inGroup && inQuery;
    });
  }, [group, query]);

  const grouped = useMemo(() => {
    const groups = new Map<string, typeof filtered>();
    for (const recipe of filtered) {
      const list = groups.get(recipe.group) ?? [];
      list.push(recipe);
      groups.set(recipe.group, list);
    }
    return Array.from(groups.entries());
  }, [filtered]);

  async function copy(command: string, id: string) {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(id);
      window.setTimeout(() => setCopied((current) => (current === id ? null : current)), 1600);
    } catch {
      // Clipboard unavailable; command stays selectable.
    }
  }

  return (
    <div className="ev-container ev-page">
      <div className="ev-file-topline">
        <Link href={`${BASE}/learn`} className="ev-text-link"><ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Custody path</Link>
        <span className="ev-mono-label">VERIFICATION RECIPES · {SUPPLY_RECIPES.length} COMMANDS</span>
        <span className="ev-mono-label">SBOM · SIGSTORE · SLSA</span>
      </div>

      <header className="ev-page-head">
        <div>
          <span className="ev-mono-label">THE REFERENCE DESK</span>
          <h1 className="ev-h1 ev-h1-sm">Commands that produce evidence.</h1>
          <p className="ev-deck">
            Copy-ready recipes for generating inventories, signing artifacts, verifying identity and
            provenance, and hardening the build path. Each entry says what evidence it produces and
            what failure it catches.
          </p>
          <div className="ev-actions">
            <Link href={`${BASE}/lab`} className="ev-btn ev-btn-red"><FlaskConical className="h-4 w-4" aria-hidden="true" /> Try in Provenance Forge</Link>
            <Link href={`${BASE}/problems`} className="ev-btn ev-btn-outline">Incident files <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
        </div>
      </header>

      <section className="ev-archive-filter">
        <div className="ev-search">
          <Search className="h-4 w-4" aria-hidden="true" />
          <label htmlFor="ev-recipe-search" className="ev-visually-hidden">Search verification recipes</label>
          <input id="ev-recipe-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="syft, cosign, rekor, verify, policy…" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear recipe search"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>}
        </div>
        <div className="ev-filter-tabs" role="group" aria-label="Filter recipes by stage">
          {SUPPLY_RECIPE_GROUPS.map((item) => (
            <button key={item} type="button" className={group === item ? 'is-active' : ''} aria-pressed={group === item} onClick={() => setGroup(item)}>{item}</button>
          ))}
        </div>
        <p className="ev-archive-count" role="status" aria-live="polite">{filtered.length} of {SUPPLY_RECIPES.length} recipes shown</p>
      </section>

      {filtered.length === 0 ? (
        <div className="ev-empty">
          <h2>No recipe matches that search.</h2>
          <button type="button" className="ev-btn ev-btn-outline" onClick={() => { setQuery(''); setGroup('All'); }}>Reset search</button>
        </div>
      ) : (
        <div className="ev-recipes">
          {grouped.map(([groupName, recipes]) => (
            <section key={groupName} className="ev-recipe-group">
              <div className="ev-recipe-group-head">
                <span className="ev-big-num">{String(SUPPLY_RECIPE_GROUPS.indexOf(groupName as (typeof SUPPLY_RECIPE_GROUPS)[number])).padStart(2, '0')}</span>
                <h2>{groupName}</h2>
                <span className="ev-mono-label">{recipes.length} RECIPES</span>
              </div>
              <div className="ev-recipe-list">
                {recipes.map((recipe) => (
                  <article key={recipe.id} className="ev-recipe">
                    <div className="ev-recipe-head">
                      <div>
                        <h3>{recipe.title}</h3>
                        <p>{recipe.description}</p>
                      </div>
                      <button type="button" className="ev-btn ev-btn-outline ev-btn-sm" onClick={() => copy(recipe.command, recipe.id)} aria-label={`Copy recipe: ${recipe.title}`}>
                        {copied === recipe.id ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                        {copied === recipe.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div className="ev-code ev-recipe-code">
                      <pre tabIndex={0}><code>{recipe.command}</code></pre>
                    </div>
                    <p className="ev-recipe-note"><strong>Note:</strong> {recipe.note}</p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
