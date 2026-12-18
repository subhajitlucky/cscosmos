'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  LifeBuoy,
  RotateCcw,
  Sailboat,
  ShieldAlert,
  Waves,
  XCircle,
} from 'lucide-react';
import { Navigation } from '@/components/visualizers/golangviz/components/navigation';
import { Footer } from '@/components/visualizers/golangviz/components/footer';
import {
  GO_HARBOR_CATEGORIES,
  GO_HARBOR_DRILLS,
  type GoHarborCategory,
} from '@/components/visualizers/golangviz/data/problems-data';
import { usePracticeProgress } from '@/components/visualizers/shared/usePracticeProgress';

const STORAGE_KEY = 'golangviz_problems_progress';

export default function ProblemsPage() {
  const { solved, hydrated, markSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);
  const [category, setCategory] = useState<'All' | GoHarborCategory>('All');
  const [activeId, setActiveId] = useState(GO_HARBOR_DRILLS[0].id);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'passed' | 'failed'>('idle');

  const filtered = useMemo(
    () => GO_HARBOR_DRILLS.filter((item) => category === 'All' || item.category === category),
    [category],
  );
  const active =
    GO_HARBOR_DRILLS.find((item) => item.id === activeId) ?? GO_HARBOR_DRILLS[0];
  const solvedActive = Boolean(solved[active.id]);
  const percent = Math.round((solvedCount / GO_HARBOR_DRILLS.length) * 100);

  const choose = (id: string) => {
    setActiveId(id);
    setSelected(null);
    setVerdict('idle');
  };

  const dispatch = () => {
    if (selected === null) return;
    if (selected === active.answer) {
      setVerdict('passed');
      markSolved(active.id);
    } else {
      setVerdict('failed');
    }
  };

  const nextDrill = () => {
    const index = filtered.findIndex((item) => item.id === active.id);
    const next =
      filtered.slice(index + 1).find((item) => !solved[item.id]) ??
      filtered.find((item) => !solved[item.id]) ??
      filtered[(index + 1) % Math.max(filtered.length, 1)];
    if (next) choose(next.id);
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <Navigation />
      <main className="gv-harbor-page">
        <section className="gv-harbor-hero">
          <div>
            <div className="gv-harbor-chip">
              <Sailboat className="h-3.5 w-3.5" /> Gopher Harbor · scheduler drills
            </div>
            <h1>
              Keep the fleet moving
              <br />
              <span>without deadlocks.</span>
            </h1>
            <p>
              Twelve runtime incidents cover channel ownership, goroutine leaks, scheduler spins,
              concurrent map writes, slice aliasing, typed nil interfaces, and garbage-collector
              pressure. Read the trace, pick the safe repair, then copy the fix into your service.
            </p>
            <div className="gv-harbor-actions">
              <Link href="/golangviz/path" className="gv-btn">
                <Compass className="h-4 w-4" /> 70-concept roadmap
              </Link>
              <Link href="/golangviz/labs" className="gv-btn">
                Coding labs
              </Link>
              <Link href="/golangviz/playground" className="gv-btn gv-btn-primary">
                Open playground <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <aside className="gv-harbor-progress">
            <div className="gv-harbor-progress-top">
              <span>Harbor log</span>
              <strong>
                {hydrated ? `${solvedCount}/${GO_HARBOR_DRILLS.length}` : '—'}
              </strong>
            </div>
            <div className="gv-harbor-progress-bar">
              <span style={{ width: `${hydrated ? percent : 0}%` }} />
            </div>
            <p>
              Progress is saved in this browser. {GO_HARBOR_DRILLS.length} drills across six harbor
              categories.
            </p>
            {solvedCount > 0 && (
              <button type="button" className="gv-harbor-reset" onClick={resetProgress}>
                <RotateCcw className="h-3.5 w-3.5" /> Reset harbor log
              </button>
            )}
          </aside>
        </section>

        <div className="gv-harbor-filters" role="group" aria-label="Filter harbor drills">
          {(['All', ...GO_HARBOR_CATEGORIES] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              className={category === item ? 'is-active' : ''}
              onClick={() => {
                setCategory(item);
                const first = GO_HARBOR_DRILLS.find(
                  (drill) => item === 'All' || drill.category === item,
                );
                if (first) choose(first.id);
              }}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="gv-harbor-layout">
          <aside className="gv-harbor-list">
            {filtered.map((item) => {
              const isActive = item.id === active.id;
              const done = Boolean(solved[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => choose(item.id)}
                  className={`gv-harbor-list-item ${isActive ? 'is-active' : ''}`}
                >
                  <span className="gv-harbor-list-meta">
                    <span>{item.category}</span>
                    {done ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Waves className="h-3.5 w-3.5 opacity-60" />
                    )}
                  </span>
                  <strong>{item.title}</strong>
                  <small>{item.difficulty}</small>
                </button>
              );
            })}
          </aside>

          <article className="gv-harbor-stage">
            <header>
              <div className="gv-harbor-tags">
                <span className="gv-harbor-chip">{active.category}</span>
                <span className="gv-harbor-chip">{active.difficulty}</span>
                {solvedActive && (
                  <span className="gv-harbor-solved">
                    <CheckCircle2 className="h-4 w-4" /> Cleared
                  </span>
                )}
              </div>
              <h2>{active.title}</h2>
              <p className="gv-harbor-stage-symptom">{active.symptom}</p>
            </header>

            <div className="gv-harbor-code">
              <div className="gv-harbor-code-head">
                <span>Harbor trace · main.go</span>
                <span>Go 1.22+</span>
              </div>
              <pre>
                <code>{active.code}</code>
              </pre>
            </div>

            <fieldset className="gv-harbor-options">
              <legend>{active.prompt}</legend>
              {active.options.map((option, index) => {
                const isSelected = selected === index;
                const right = verdict === 'passed' && isSelected;
                const wrong = verdict === 'failed' && isSelected;
                return (
                  <label
                    key={option}
                    className={`gv-harbor-option ${isSelected ? 'is-chosen' : ''} ${
                      right ? 'is-correct' : ''
                    } ${wrong ? 'is-wrong' : ''}`}
                  >
                    <input
                      type="radio"
                      name={`harbor-${active.id}`}
                      value={index}
                      checked={isSelected}
                      onChange={() => {
                        setSelected(index);
                        setVerdict('idle');
                      }}
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </fieldset>

            <div className="gv-harbor-actions">
              <button
                type="button"
                onClick={dispatch}
                disabled={selected === null}
                className="gv-btn gv-btn-primary"
              >
                <LifeBuoy className="h-4 w-4" /> Dispatch repair
              </button>
              {verdict === 'passed' && (
                <button type="button" onClick={nextDrill} className="gv-btn">
                  Next drill <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {verdict === 'failed' && (
              <div role="status" className="gv-harbor-feedback is-wrong">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <strong>That repair leaks or blocks.</strong>
                  <p>
                    Re-check channel ownership, scheduler state, or memory aliasing, then dispatch a
                    different move.
                  </p>
                </div>
              </div>
            )}

            {verdict === 'passed' && (
              <div role="status" className="gv-harbor-feedback is-correct">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <strong>Harbor cleared</strong>
                  <p>{active.explanation}</p>
                  <div className="gv-harbor-fix">
                    <span>Repair</span>
                    {active.fix}
                  </div>
                </div>
              </div>
            )}
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}
