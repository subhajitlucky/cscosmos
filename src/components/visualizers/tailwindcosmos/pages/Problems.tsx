'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Layers,
  RotateCcw,
  Ruler,
  Wind,
  XCircle,
} from 'lucide-react';
import {
  TAILWIND_SHELF_CATEGORIES,
  TAILWIND_SHELF_PUZZLES,
  type TailwindShelfCategory,
} from '../data/problems';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'tailwindcosmos_problems_progress';

export function Problems() {
  const { solved, hydrated, markSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);
  const [category, setCategory] = useState<'All' | TailwindShelfCategory>('All');
  const [activeId, setActiveId] = useState(TAILWIND_SHELF_PUZZLES[0].id);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const filtered = useMemo(
    () => TAILWIND_SHELF_PUZZLES.filter((item) => category === 'All' || item.category === category),
    [category],
  );
  const active =
    TAILWIND_SHELF_PUZZLES.find((item) => item.id === activeId) ?? TAILWIND_SHELF_PUZZLES[0];
  const solvedActive = Boolean(solved[active.id]);
  const percent = Math.round((solvedCount / TAILWIND_SHELF_PUZZLES.length) * 100);

  const choose = (id: string) => {
    setActiveId(id);
    setSelected(null);
    setVerdict('idle');
  };

  const compile = () => {
    if (selected === null) return;
    if (selected === active.answer) {
      setVerdict('correct');
      markSolved(active.id);
    } else {
      setVerdict('wrong');
    }
  };

  const nextPuzzle = () => {
    const index = filtered.findIndex((item) => item.id === active.id);
    const next =
      filtered.slice(index + 1).find((item) => !solved[item.id]) ??
      filtered.find((item) => !solved[item.id]) ??
      filtered[(index + 1) % Math.max(filtered.length, 1)];
    if (next) choose(next.id);
  };

  return (
    <div className="twshelf-page">
      <header className="twshelf-hero">
        <div>
          <div className="twshelf-eyebrow">
            <Wind className="w-3.5 h-3.5" /> Utility Token Shelf · 12 spec puzzles
          </div>
          <h1 className="font-display">
            Match the utility shelf
            <br />
            to the <span>rendered spec.</span>
          </h1>
          <p>
            Every puzzle gives you a target CSS spec and a short markup scenario. Select the exact
            utility classes that compile to the spec, then inspect the generated CSS before copying
            it into your own component.
          </p>
          <div className="twshelf-hero-actions">
            <Link href="/tailwindcosmos/learn" className="twshelf-btn twshelf-btn-muted">
              Concept map
            </Link>
            <Link href="/tailwindcosmos/token-matrix" className="twshelf-btn twshelf-btn-muted">
              <Layers className="w-4 h-4" /> Token matrix
            </Link>
            <Link href="/tailwindcosmos/playground" className="twshelf-btn twshelf-btn-accent">
              Open sandbox <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <aside className="twshelf-progress-card">
          <div className="twshelf-progress-top">
            <span>Specs compiled</span>
            <strong>
              {hydrated ? `${solvedCount}/${TAILWIND_SHELF_PUZZLES.length}` : '—'}
            </strong>
          </div>
          <div className="twshelf-progress-bar">
            <span style={{ width: `${hydrated ? percent : 0}%` }} />
          </div>
          <div className="twshelf-swatches" aria-hidden="true">
            <i style={{ background: '#06b6d4' }} />
            <i style={{ background: '#f59e0b' }} />
            <i style={{ background: '#f43f5e' }} />
            <i style={{ background: '#6366f1' }} />
            <i style={{ background: '#10b981' }} />
          </div>
          <p>Spacing scale · 4px base unit · tokens saved locally.</p>
          {solvedCount > 0 && (
            <button type="button" onClick={resetProgress} className="twshelf-reset">
              <RotateCcw className="w-3.5 h-3.5" /> Reset shelf progress
            </button>
          )}
        </aside>
      </header>

      <div className="twshelf-filters" role="group" aria-label="Filter utility puzzles">
        {(['All', ...TAILWIND_SHELF_CATEGORIES] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={category === item}
            className={category === item ? 'is-active' : ''}
            onClick={() => {
              setCategory(item);
              const first = TAILWIND_SHELF_PUZZLES.find(
                (puzzle) => item === 'All' || puzzle.category === item,
              );
              if (first) choose(first.id);
            }}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="twshelf-layout">
        <aside className="twshelf-list">
          <p className="twshelf-list-title">Shelf index</p>
          {filtered.map((item) => {
            const isActive = item.id === active.id;
            const done = Boolean(solved[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => choose(item.id)}
                className={`twshelf-list-item ${isActive ? 'is-active' : ''}`}
              >
                <div className="twshelf-list-meta">
                  <span>{item.category}</span>
                  {done ? <CheckCircle2 className="w-4 h-4" /> : null}
                </div>
                <strong>{item.title}</strong>
                <small>{item.difficulty}</small>
              </button>
            );
          })}
        </aside>

        <article className="twshelf-stage">
          <div className="twshelf-stage-head">
            <div>
              <div className="twshelf-tag-row">
                <span className="twshelf-chip">
                  <Ruler className="w-3.5 h-3.5" /> {active.category}
                </span>
                <span className="twshelf-chip">{active.difficulty}</span>
                {solvedActive && (
                  <span className="twshelf-solved">
                    <CheckCircle2 className="w-4 h-4" /> Compiled
                  </span>
                )}
              </div>
              <h2 className="font-display">{active.title}</h2>
              <p>{active.target}</p>
            </div>
          </div>

          <div className="twshelf-spec-grid">
            <div className="twshelf-spec-card">
              <div className="twshelf-code-head">
                <span>Target spec</span>
                <span>CSS</span>
              </div>
              <pre>
                <code>{active.preview}</code>
              </pre>
            </div>
            <div className="twshelf-ruler" aria-hidden="true">
              {['0', '4', '8', '12', '16', '24', '32', '48'].map((tick, index) => (
                <span key={tick} style={{ left: `${(index / 7) * 100}%` }}>
                  <i />
                  {tick}
                </span>
              ))}
            </div>
          </div>

          <fieldset className="twshelf-options">
            <legend>{active.prompt}</legend>
            {active.options.map((option, index) => {
              const chosen = selected === index;
              const right = verdict === 'correct' && chosen;
              const wrong = verdict === 'wrong' && chosen;
              return (
                <label
                  key={option}
                  className={`twshelf-option ${chosen ? 'is-chosen' : ''} ${
                    right ? 'is-correct' : ''
                  } ${wrong ? 'is-wrong' : ''}`}
                >
                  <input
                    type="radio"
                    name={`twshelf-${active.id}`}
                    value={index}
                    checked={chosen}
                    onChange={() => {
                      setSelected(index);
                      setVerdict('idle');
                    }}
                  />
                  <code>{option}</code>
                </label>
              );
            })}
          </fieldset>

          <div className="twshelf-actions">
            <button
              type="button"
              onClick={compile}
              disabled={selected === null}
              className="twshelf-btn twshelf-btn-accent"
            >
              <Copy className="w-4 h-4" /> Compile selection
            </button>
            {verdict === 'correct' && (
              <button type="button" onClick={nextPuzzle} className="twshelf-btn twshelf-btn-muted">
                Next spec <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {verdict === 'wrong' && (
            <div role="status" className="twshelf-feedback is-wrong">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>That output misses the spec.</strong>
                <p>
                  Check the axis, spacing scale, variant relationship, or scanner constraint again.
                  You can recompile as many times as you need.
                </p>
              </div>
            </div>
          )}

          {verdict === 'correct' && (
            <div role="status" className="twshelf-feedback is-correct">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <strong>Spec compiled</strong>
                <p>{active.explanation}</p>
                <pre className="twshelf-compiled">
                  <code>{active.compiled}</code>
                </pre>
              </div>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}

export default Problems;
