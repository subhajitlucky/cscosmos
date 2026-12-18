'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, ChevronRight, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import {
  VUE_CLINIC_CASES,
  VUE_CLINIC_CATEGORIES,
  type VueClinicCategory,
} from '../data/problems';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const STORAGE_KEY = 'vuecosmos_problems_progress';

export function Problems() {
  const { solved, hydrated, markSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);
  const [category, setCategory] = useState<'All' | VueClinicCategory>('All');
  const [activeId, setActiveId] = useState(VUE_CLINIC_CASES[0].id);
  const [selected, setSelected] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<'idle' | 'correct' | 'wrong'>('idle');

  const filtered = useMemo(
    () => VUE_CLINIC_CASES.filter((item) => category === 'All' || item.category === category),
    [category],
  );
  const active =
    VUE_CLINIC_CASES.find((item) => item.id === activeId) ?? VUE_CLINIC_CASES[0];
  const isSolved = Boolean(solved[active.id]);
  const percent = Math.round((solvedCount / VUE_CLINIC_CASES.length) * 100);

  const selectCase = (id: string) => {
    setActiveId(id);
    setSelected(null);
    setVerdict('idle');
  };

  const confirm = () => {
    if (selected === null) return;
    if (selected === active.answer) {
      setVerdict('correct');
      markSolved(active.id);
    } else {
      setVerdict('wrong');
    }
  };

  const nextCase = () => {
    const index = filtered.findIndex((item) => item.id === active.id);
    const next =
      filtered.slice(index + 1).find((item) => !solved[item.id]) ??
      filtered.find((item) => !solved[item.id]) ??
      filtered[(index + 1) % Math.max(filtered.length, 1)];
    if (next) selectCase(next.id);
  };

  return (
    <div className="page atelier-clinic">
      <section className="atelier-clinic-hero">
        <div className="atelier-clinic-hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-dot" /> Reactive atelier clinics <span className="eyebrow-line" /> 12 signals
          </div>
          <h1>
            Trace the signal.
            <br />
            <em>Heal the component.</em>
          </h1>
          <p>
            Each clinic starts with an observation, a tiny SFC snippet, and four explanations.
            Decide why Vue behaves that way, then read the minimal patch that restores a clean
            reactive flow.
          </p>
          <div className="atelier-clinic-hero-actions">
            <Link href="/vuecosmos/learn" className="button button-primary">
              Back to concept map <ArrowUpRight size={16} />
            </Link>
            <Link href="/vuecosmos/playground" className="text-link">
              Rebuild in the playground <ChevronRight size={15} />
            </Link>
          </div>
        </div>

        <aside className="atelier-clinic-progress">
          <div className="atelier-clinic-progress-head">
            <span>Clinic progress</span>
            <strong>{hydrated ? `${solvedCount}/${VUE_CLINIC_CASES.length}` : '—'}</strong>
          </div>
          <div className="atelier-clinic-progress-bar">
            <span style={{ width: `${hydrated ? percent : 0}%` }} />
          </div>
          <p>
            {solvedCount === VUE_CLINIC_CASES.length
              ? 'Every reactive trace is clean.'
              : 'Saved in this browser. Your next case is waiting in the probe list.'}
          </p>
          {solvedCount > 0 && (
            <button type="button" onClick={resetProgress} className="atelier-clinic-reset">
              <RotateCcw size={13} /> Reset clinic log
            </button>
          )}
        </aside>
      </section>

      <div className="atelier-clinic-filters" role="group" aria-label="Filter clinic cases by category">
        {(['All', ...VUE_CLINIC_CATEGORIES] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={category === item}
            onClick={() => {
              setCategory(item);
              const first = VUE_CLINIC_CASES.find(
                (entry) => item === 'All' || entry.category === item,
              );
              if (first) selectCase(first.id);
            }}
            className={category === item ? 'is-active' : ''}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="atelier-clinic-layout">
        <aside className="atelier-clinic-list">
          <p className="atelier-clinic-list-label">Signal probes</p>
          {filtered.map((item) => {
            const selectedItem = item.id === active.id;
            const done = Boolean(solved[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                aria-current={selectedItem ? 'true' : undefined}
                onClick={() => selectCase(item.id)}
                className={`atelier-probe ${selectedItem ? 'is-active' : ''}`}
              >
                <span className="atelier-probe-top">
                  <span>{item.category}</span>
                  {done ? <CheckCircle2 size={15} /> : <Sparkles size={14} />}
                </span>
                <strong>{item.title}</strong>
                <small>{item.difficulty}</small>
              </button>
            );
          })}
        </aside>

        <article className="atelier-clinic-stage">
          <header className="atelier-clinic-stage-head">
            <div>
              <span className="atelier-clinic-kicker">
                Case {active.id.replace('vue-', '')} / {active.category}
              </span>
              <h2>{active.title}</h2>
              <p>{active.observation}</p>
            </div>
            {isSolved && (
              <span className="atelier-clinic-solved">
                <CheckCircle2 size={16} /> Resolved
              </span>
            )}
          </header>

          <div className="atelier-clinic-code">
            <div className="atelier-clinic-code-bar">
              <span>Component probe</span>
              <span>Vue 3 · SFC</span>
            </div>
            <pre>
              <code>{active.code}</code>
            </pre>
          </div>

          <fieldset className="atelier-clinic-options">
            <legend>{active.prompt}</legend>
            {active.options.map((option, index) => {
              const chosen = selected === index;
              const right = verdict === 'correct' && chosen;
              const wrong = verdict === 'wrong' && chosen;
              return (
                <label
                  key={option}
                  className={`atelier-option ${chosen ? 'is-chosen' : ''} ${
                    right ? 'is-correct' : ''
                  } ${wrong ? 'is-wrong' : ''}`}
                >
                  <input
                    type="radio"
                    name={`vue-clinic-${active.id}`}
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

          <div className="atelier-clinic-actions">
            <button
              type="button"
              className="button button-primary"
              onClick={confirm}
              disabled={selected === null}
            >
              Confirm diagnosis
            </button>
            {verdict === 'correct' && (
              <button type="button" className="text-link" onClick={nextCase}>
                Next clinic <ChevronRight size={15} />
              </button>
            )}
          </div>

          {verdict === 'wrong' && (
            <div className="atelier-clinic-feedback is-wrong" role="status">
              <XCircle size={17} />
              <div>
                <strong>That trace is incomplete.</strong>
                <p>
                  Check whether the issue is identity, lifecycle timing, one-way data flow, or
                  template escaping, then pick another explanation.
                </p>
              </div>
            </div>
          )}

          {verdict === 'correct' && (
            <div className="atelier-clinic-feedback is-correct" role="status">
              <CheckCircle2 size={17} />
              <div>
                <strong>Signal understood</strong>
                <p>{active.explanation}</p>
                <p className="atelier-clinic-patch">
                  <span>Patch</span> {active.patch}
                </p>
              </div>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}

export default Problems;
