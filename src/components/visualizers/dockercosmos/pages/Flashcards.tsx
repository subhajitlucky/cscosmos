'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CircleCheck,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import {
  DOCKER_FLASHCARDS,
  DOCKER_FLASHCARD_CATEGORIES,
  type DockerFlashcardCategory,
} from '../data/flashcards';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/dockercosmos';
const STORAGE_KEY = 'dockercosmos_flashcard_progress';

export default function Flashcards() {
  const [category, setCategory] = useState<'All' | DockerFlashcardCategory>('All');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const { solved, markSolved, toggleSolved, resetProgress, solvedCount } = usePracticeProgress(STORAGE_KEY);

  const cards = useMemo(
    () => (category === 'All' ? DOCKER_FLASHCARDS : DOCKER_FLASHCARDS.filter((card) => card.category === category)),
    [category],
  );
  const card = cards[index] ?? cards[0];
  const known = Boolean(solved[card.id]);

  function chooseCategory(next: 'All' | DockerFlashcardCategory) {
    setCategory(next);
    setIndex(0);
    setFlipped(false);
  }

  function goNext() {
    setFlipped(false);
    setIndex((previous) => (previous + 1) % cards.length);
  }

  function goPrev() {
    setFlipped(false);
    setIndex((previous) => (previous - 1 + cards.length) % cards.length);
  }

  function shuffle() {
    setFlipped(false);
    setIndex((previous) => (cards.length > 1 ? (previous + 1 + Math.floor(Math.random() * (cards.length - 1))) % cards.length : previous));
  }

  return (
    <div className="dd-container dd-page">
      <div className="dd-topline">
        <Link href={`${BASE}/labs`} className="dd-back-link"><ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Test bay floor</Link>
        <span className="dd-topline-label">Cargo tag cards · {DOCKER_FLASHCARDS.length} tags</span>
        <span className="dd-topline-label">{solvedCount} marked known</span>
      </div>

      <header className="dd-page-head">
        <div>
          <p className="dd-kicker">Spaced recall · Enter or Space flips the tag</p>
          <h1 className="dd-h1 dd-h1-sm">Pull the mechanism from memory.</h1>
          <p className="dd-lede">
            Read the question, answer it aloud, then flip the card. Mark what you know and leave the
            rest in rotation. Every known mark is saved in this browser only.
          </p>
        </div>
        <aside className="dd-workorder dd-workorder-compact">
          <div className="dd-workorder-top">
            <span className="dd-micro">Known locally</span>
            <strong>{solvedCount}<small> / {DOCKER_FLASHCARDS.length}</small></strong>
          </div>
          <div className="dd-segment-bar" aria-hidden="true">
            {DOCKER_FLASHCARDS.map((item) => <span key={item.id} className={solved[item.id] ? 'is-on' : ''} />)}
          </div>
          {solvedCount > 0 && (
            <button type="button" className="dd-text-btn" onClick={resetProgress}><RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset card log</button>
          )}
        </aside>
      </header>

      <div className="dd-filter-chips" role="group" aria-label="Filter cards by category">
        <button type="button" className={category === 'All' ? 'is-active' : ''} aria-pressed={category === 'All'} onClick={() => chooseCategory('All')}>All ({DOCKER_FLASHCARDS.length})</button>
        {DOCKER_FLASHCARD_CATEGORIES.map((item) => (
          <button key={item} type="button" className={category === item ? 'is-active' : ''} aria-pressed={category === item} onClick={() => chooseCategory(item)}>
            {item} ({DOCKER_FLASHCARDS.filter((entry) => entry.category === item).length})
          </button>
        ))}
      </div>

      {card && (
        <div className="dd-cargo-stage">
          <button
            type="button"
            className={`dd-cargo-card${flipped ? ' is-flipped' : ''}`}
            onClick={() => setFlipped((value) => !value)}
            aria-pressed={flipped}
          >
            <span className="dd-cargo-stub">
              <span className="dd-visually-hidden">{flipped ? 'Hide answer for:' : 'Reveal answer for:'}</span>
              <span className="dd-cargo-hole" aria-hidden="true" />
              <span className="dd-cargo-meta">
                <span>{card.category}</span>
                <span>{card.difficulty}</span>
                <span>Tag {index + 1} / {cards.length}</span>
              </span>
              {known && <span className="dd-status-ok"><CircleCheck className="h-3 w-3" aria-hidden="true" /> Known</span>}
            </span>
            <span className="dd-cargo-body">
              {!flipped ? (
                <>
                  <span className="dd-cargo-label"><HelpCircle className="h-4 w-4" aria-hidden="true" /> Question</span>
                  <span className="dd-cargo-question">{card.question}</span>
                  <span className="dd-cargo-hint">Formulate the mechanism first. Enter / Space flips the tag.</span>
                </>
              ) : (
                <>
                  <span className="dd-cargo-label is-answer"><CircleCheck className="h-4 w-4" aria-hidden="true" /> Answer</span>
                  <span className="dd-cargo-answer">{card.answer}</span>
                  {card.code && (
                    <span className="dd-cargo-code">
                      <span className="dd-micro">Command</span>
                      <pre>{card.code}</pre>
                    </span>
                  )}
                  <span className="dd-cargo-tip">
                    <Lightbulb className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span><strong>Field note:</strong> {card.tip}</span>
                  </span>
                </>
              )}
            </span>
            <span className="dd-cargo-foot">
              <span>{flipped ? 'Click or press Enter to hide the answer' : 'Click or press Enter to reveal the answer'}</span>
              <span>{flipped ? 'Show question' : 'Flip tag'}</span>
            </span>
          </button>

          <div className="dd-cargo-controls">
            <button type="button" className="dd-btn dd-btn-outline" onClick={goPrev}><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Previous</button>
            <button
              type="button"
              className={`dd-btn ${known ? 'dd-btn-teal' : 'dd-btn-blue'}`}
              onClick={() => (known ? toggleSolved(card.id) : markSolved(card.id))}
              aria-pressed={known}
            >
              {known ? <CircleCheck className="h-4 w-4" aria-hidden="true" /> : <BookMarked className="h-4 w-4" aria-hidden="true" />}
              {known ? 'Known — click to unmark' : 'Mark as known'}
            </button>
            <button type="button" className="dd-btn dd-btn-outline" onClick={shuffle}><Shuffle className="h-4 w-4" aria-hidden="true" /> Shuffle</button>
            <button type="button" className="dd-btn dd-btn-orange" onClick={goNext}>Next tag <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
          </div>
        </div>
      )}

      <section className="dd-next-panel">
        <div>
          <p className="dd-kicker">Reference desk</p>
          <h2 className="dd-h2">Need the exact command while drilling?</h2>
        </div>
        <div className="dd-actions">
          <Link href={`${BASE}/cheatsheet`} className="dd-btn dd-btn-outline">Ops recipes <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          <Link href={`${BASE}/concepts`} className="dd-btn dd-btn-ghost">Drawing register</Link>
        </div>
      </section>
    </div>
  );
}
