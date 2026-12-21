'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BookMarked,
  Check,
  Copy,
  FlaskConical,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  SUPPLY_RECIPE_GROUPS,
  SUPPLY_RECIPES,
  type SupplyRecipe,
} from '../data/cheatsheet';

export default function CheatSheet() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<(typeof SUPPLY_RECIPE_GROUPS)[number]>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = SUPPLY_RECIPES.filter((recipe) => {
    const matchesGroup = group === 'All' || recipe.group === group;
    const needle = query.trim().toLowerCase();
    const matchesQuery =
      needle.length === 0 ||
      [recipe.title, recipe.description, recipe.command, recipe.note]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    return matchesGroup && matchesQuery;
  });

  async function copyRecipe(recipe: SupplyRecipe) {
    try {
      await navigator.clipboard.writeText(recipe.command);
      setCopiedId(recipe.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === recipe.id ? null : current));
      }, 1800);
    } catch {
      // Command remains selectable when clipboard access is unavailable.
    }
  }

  return (
    <div className="sc-container sc-stack" style={{ gap: '1.25rem' }}>
      <section className="sc-stack" style={{ gap: '0.65rem' }}>
        <div className="sc-row">
          <span className="sc-badge sc-badge-ochre">
            <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
            Command deck
          </span>
          <span className="sc-badge">{SUPPLY_RECIPES.length} copy-ready recipes</span>
        </div>
        <h1 className="sc-h1" style={{ fontSize: 'clamp(1.9rem, 4vw, 3rem)' }}>
          Verification recipes
        </h1>
        <p className="sc-lede">
          Practical commands for generating SBOMs, scanning them, signing and verifying with
          Sigstore, checking SLSA provenance, hardening installs, and building fail-closed admission
          rules. Examples use the fictional <span className="sc-mono">acme/payments</span> release —
          replace identities and digests with your own.
        </p>
        <div className="sc-actions">
          <Link href="/supplychain/lab" className="sc-btn sc-btn-primary">
            <FlaskConical className="h-4 w-4" aria-hidden="true" />
            See them in the forge
          </Link>
          <Link href="/supplychain/concepts" className="sc-btn">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Concept dossiers
          </Link>
        </div>
      </section>

      <section className="sc-card sc-card-flat">
        <div className="sc-row" style={{ alignItems: 'flex-end' }}>
          <div className="sc-search">
            <Search className="h-4 w-4" aria-hidden="true" />
            <label htmlFor="supplychain-recipe-search" className="sc-visually-hidden">
              Search verification recipes
            </label>
            <input
              id="supplychain-recipe-search"
              type="search"
              className="sc-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search cosign, slsa-verifier, SBOM, Rekor, npm…"
            />
          </div>
          <div className="sc-row" style={{ gap: '0.4rem' }} aria-label="Filter recipes by group">
            {SUPPLY_RECIPE_GROUPS.map((item) => (
              <button
                key={item}
                type="button"
                className="sc-pill"
                aria-pressed={group === item}
                onClick={() => setGroup(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        <p className="sc-small sc-muted" style={{ margin: '0.65rem 0 0' }} role="status" aria-live="polite">
          Showing {filtered.length} of {SUPPLY_RECIPES.length} recipes
          {query.trim() ? ` matching “${query.trim()}”` : ''}.
        </p>
      </section>

      {filtered.length === 0 ? (
        <div className="sc-empty">
          No recipe matches that search.
          <div style={{ marginTop: '0.75rem' }}>
            <button
              type="button"
              className="sc-btn sc-btn-sm"
              onClick={() => {
                setQuery('');
                setGroup('All');
              }}
            >
              Reset filters
            </button>
          </div>
        </div>
      ) : (
        <div className="sc-cheat-grid">
          {filtered.map((recipe) => (
            <article key={recipe.id} className="sc-cheat-card">
              <div className="sc-between">
                <span className="sc-badge sc-badge-ochre">{recipe.group}</span>
                <span className="sc-mono-label">{recipe.id}</span>
              </div>
              <h2>{recipe.title}</h2>
              <p>{recipe.description}</p>
              <div className="sc-code">
                <div className="sc-code-head">
                  <span>command</span>
                  <button
                    type="button"
                    className="sc-code-copy"
                    onClick={() => copyRecipe(recipe)}
                    aria-label={`Copy recipe: ${recipe.title}`}
                  >
                    {copiedId === recipe.id ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    )}
                    {copiedId === recipe.id ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre tabIndex={0}>
                  <code>{recipe.command}</code>
                </pre>
              </div>
              <p style={{ fontSize: '0.72rem' }}>{recipe.note}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
