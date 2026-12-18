'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  MapPin,
  RotateCcw,
  TrainFront,
  XCircle,
} from 'lucide-react';
import {
  FASTAPI_TRANSIT_CATEGORIES,
  FASTAPI_TRANSIT_DRILLS,
  type FastApiTransitCategory,
} from '../data/problems';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'fastapicosmos_problems_progress';

export function Problems() {
  const { solved, hydrated, markSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);
  const [category, setCategory] = useState<'All' | FastApiTransitCategory>('All');
  const [activeId, setActiveId] = useState(FASTAPI_TRANSIT_DRILLS[0].id);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'arrived' | 'delay'>('idle');

  const filtered = useMemo(
    () =>
      FASTAPI_TRANSIT_DRILLS.filter(
        (item) => category === 'All' || item.category === category,
      ),
    [category],
  );
  const active =
    FASTAPI_TRANSIT_DRILLS.find((item) => item.id === activeId) ??
    FASTAPI_TRANSIT_DRILLS[0];
  const solvedActive = Boolean(solved[active.id]);
  const percent = Math.round((solvedCount / FASTAPI_TRANSIT_DRILLS.length) * 100);

  const choose = (id: string) => {
    setActiveId(id);
    setSelected(null);
    setVerdict('idle');
  };

  const dispatch = () => {
    if (selected === null) return;
    if (selected === active.answer) {
      setVerdict('arrived');
      markSolved(active.id);
    } else {
      setVerdict('delay');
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
    <div className="fastapi-transit-page">
      <section className="fastapi-transit-hero">
        <div>
          <div className="fastapi-transit-badge">
            <TrainFront className="h-3.5 w-3.5" /> ASGI Transit · 12 dispatcher drills
          </div>
          <h1 className="font-display">
            Keep every request
            <br />
            on the <span>non-blocking line.</span>
          </h1>
          <p>
            Follow incidents across the ASGI platform: blocked event loops, leaked sessions,
            validation gaps, frozen workers, lost background jobs, and streaming disconnects. Pick
            the dispatch that keeps latency and correctness on schedule.
          </p>
          <div className="fastapi-transit-actions">
            <Link href="/fastapicosmos/learn" className="fastapi-btn fastapi-btn-muted">
              Concept map
            </Link>
            <Link href="/fastapicosmos/cheatsheet" className="fastapi-btn fastapi-btn-muted">
              Cheat sheet
            </Link>
            <Link href="/fastapicosmos/async-lab" className="fastapi-btn fastapi-btn-accent">
              AsyncIO Lab <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <aside className="fastapi-transit-progress">
          <div className="fastapi-transit-progress-top">
            <span>Transit status</span>
            <strong>
              {hydrated
                ? `${solvedCount}/${FASTAPI_TRANSIT_DRILLS.length}`
                : '—'}
            </strong>
          </div>
          <div className="fastapi-transit-line">
            <span style={{ width: `${hydrated ? percent : 0}%` }} />
            <i style={{ left: `${hydrated ? percent : 0}%` }} />
          </div>
          <div className="fastapi-transit-stations" aria-hidden="true">
            {FASTAPI_TRANSIT_CATEGORIES.map((station) => (
              <span key={station}>{station.split(' ')[0]}</span>
            ))}
          </div>
          <p>Saved locally in this browser. Each case has a concrete reroute playbook.</p>
          {solvedCount > 0 && (
            <button type="button" className="fastapi-reset" onClick={resetProgress}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset line status
            </button>
          )}
        </aside>
      </section>

      <div className="fastapi-transit-filters" role="group" aria-label="Filter transit drills">
        {(['All', ...FASTAPI_TRANSIT_CATEGORIES] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={category === item}
            className={category === item ? 'is-active' : ''}
            onClick={() => {
              setCategory(item);
              const first = FASTAPI_TRANSIT_DRILLS.find(
                (drill) => item === 'All' || drill.category === item,
              );
              if (first) choose(first.id);
            }}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="fastapi-transit-layout">
        <aside className="fastapi-transit-list">
          {filtered.map((item) => {
            const isActive = item.id === active.id;
            const done = Boolean(solved[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => choose(item.id)}
                className={`fastapi-transit-stop ${isActive ? 'is-active' : ''}`}
              >
                <span className="fastapi-transit-stop-meta">
                  <span>{item.category}</span>
                  {done ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <MapPin className="h-3.5 w-3.5 opacity-60" />
                  )}
                </span>
                <strong>{item.title}</strong>
                <small>{item.difficulty}</small>
              </button>
            );
          })}
        </aside>

        <article className="fastapi-transit-stage">
          <header>
            <div className="fastapi-transit-tags">
              <span className="fastapi-transit-chip">
                <GitBranch className="h-3.5 w-3.5" /> {active.category}
              </span>
              <span className="fastapi-transit-chip">{active.difficulty}</span>
              {solvedActive && (
                <span className="fastapi-transit-arrived">
                  <CheckCircle2 className="h-4 w-4" /> On schedule
                </span>
              )}
            </div>
            <h2 className="font-display">{active.title}</h2>
            <p className="fastapi-transit-symptom">{active.symptom}</p>
          </header>

          <div className="fastapi-transit-code">
            <div className="fastapi-code-head">
              <span>Incident trace · main.py</span>
              <span>FastAPI · ASGI</span>
            </div>
            <pre>
              <code>{active.code}</code>
            </pre>
          </div>

          <fieldset className="fastapi-transit-options">
            <legend>{active.prompt}</legend>
            {active.options.map((option, index) => {
              const chosen = selected === index;
              const right = verdict === 'arrived' && chosen;
              const wrong = verdict === 'delay' && chosen;
              return (
                <label
                  key={option}
                  className={`fastapi-transit-option ${chosen ? 'is-chosen' : ''} ${
                    right ? 'is-correct' : ''
                  } ${wrong ? 'is-wrong' : ''}`}
                >
                  <input
                    type="radio"
                    name={`fastapi-${active.id}`}
                    value={index}
                    checked={chosen}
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

          <div className="fastapi-transit-actions">
            <button
              type="button"
              onClick={dispatch}
              disabled={selected === null}
              className="fastapi-btn fastapi-btn-accent"
            >
              <TrainFront className="h-4 w-4" /> Dispatch fix
            </button>
            {verdict === 'arrived' && (
              <button type="button" onClick={nextDrill} className="fastapi-btn fastapi-btn-muted">
                Next stop <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>

          {verdict === 'delay' && (
            <div role="status" className="fastapi-transit-feedback is-wrong">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <strong>Signal delay.</strong>
                <p>
                  That choice leaves the incident on the rails. Check whether the event loop, worker
                  memory boundary, or dependency lifecycle is the real constraint, then dispatch
                  again.
                </p>
              </div>
            </div>
          )}

          {verdict === 'arrived' && (
            <div role="status" className="fastapi-transit-feedback is-correct">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="space-y-2">
                <strong>Arrived on schedule</strong>
                <p>{active.explanation}</p>
                <pre className="fastapi-reroute">
                  <code>{active.reroute}</code>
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
