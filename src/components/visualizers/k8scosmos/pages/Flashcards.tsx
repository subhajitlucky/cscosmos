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
  K8S_FLASHCARDS,
  K8S_FLASHCARD_CATEGORIES,
  type K8sFlashcardCategory,
} from '../data/flashcards';
import { usePracticeProgress } from '../../shared/usePracticeProgress';

const BASE = '/devops/k8scosmos';
const STORAGE_KEY = 'k8scosmos_flashcard_progress';

export default function Flashcards() {
  const [category, setCategory] = useState<'All' | K8sFlashcardCategory>('All');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const { solved, markSolved, toggleSolved, resetProgress, solvedCount } =
    usePracticeProgress(STORAGE_KEY);

  const cards = useMemo(
    () => (category === 'All' ? K8S_FLASHCARDS : K8S_FLASHCARDS.filter((card) => card.category === category)),
    [category],
  );
  const card = cards[index] ?? cards[0];
  const known = Boolean(solved[card.id]);

  function chooseCategory(next: 'All' | K8sFlashcardCategory) {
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
    const next = new Map(cards.map((item, i) => [item.id, i]));
    const chosen = Math.floor(Math.random() * cards.length);
    setIndex((previous) => (chosen === previous && cards.length > 1 ? (previous + 1) % cards.length : chosen));
    void next;
  }

  return (
    <div className="k8-container k8-page k8-flashcards-page">
      <div className="k8-dossier-topline">
        <Link href={`${BASE}/labs`} className="k8-back-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Study tools
        </Link>
        <span className="k8-dossier-crumb">Recall deck · {K8S_FLASHCARDS.length} flight cards</span>
        <span className="k8-dossier-count">{solvedCount} marked known</span>
      </div>

      <header className="k8-page-head k8-flashcards-head">
        <div>
          <p className="k8-kicker">Keyboard recall · Enter or Space flips</p>
          <h1 className="k8-h1 k8-h1-sm">Say it before you see it.</h1>
          <p className="k8-lede">
            Retrieval beats rereading. Read the question, answer from memory, then flip. Mark cards
            you know and come back to the rest. Everything is stored in this browser.
          </p>
        </div>
        <div className="k8-flashcards-progress">
          <span className="k8-micro">Known locally</span>
          <strong>{solvedCount} <small>/ {K8S_FLASHCARDS.length}</small></strong>
          <div className="k8-meter-track" aria-hidden="true">
            <span className="k8-meter-fill tone-mint" style={{ width: `${(solvedCount / K8S_FLASHCARDS.length) * 100}%` }} />
          </div>
          {solvedCount > 0 && (
            <button type="button" className="k8-link-btn" onClick={resetProgress}>
              <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset deck progress
            </button>
          )}
        </div>
      </header>

      <div className="k8-flashcard-cats" role="group" aria-label="Filter flashcards by category">
        <button type="button" className={category === 'All' ? 'is-active' : ''} aria-pressed={category === 'All'} onClick={() => chooseCategory('All')}>
          All ({K8S_FLASHCARDS.length})
        </button>
        {K8S_FLASHCARD_CATEGORIES.map((item) => (
          <button key={item} type="button" className={category === item ? 'is-active' : ''} aria-pressed={category === item} onClick={() => chooseCategory(item)}>
            {item} ({K8S_FLASHCARDS.filter((entry) => entry.category === item).length})
          </button>
        ))}
      </div>

      {card && (
        <div className="k8-flashcard-stage">
          <button
            type="button"
            className={`k8-flashcard${flipped ? ' is-flipped' : ''}`}
            onClick={() => setFlipped((value) => !value)}
            aria-pressed={flipped}
          >
            <span className="k8-flashcard-top">
              <span className="k8-row">
                <span className="k8-visually-hidden">{flipped ? 'Hide answer for:' : 'Reveal answer for:'}</span>
                <span className="k8-status-pill tone-cobalt">{card.category}</span>
                <span className="k8-status-pill">{card.difficulty}</span>
                {known && <span className="k8-status-pill tone-mint"><CircleCheck className="h-3 w-3" /> Known</span>}
              </span>
              <span className="k8-micro">Card {index + 1} of {cards.length}</span>
            </span>

            <span className="k8-flashcard-body">
              {!flipped ? (
                <>
                  <span className="k8-flashcard-side"><HelpCircle className="h-4 w-4" aria-hidden="true" /> Question</span>
                  <span className="k8-flashcard-question">{card.question}</span>
                  <span className="k8-flashcard-hint">Answer from memory, then flip. Enter / Space also flips.</span>
                </>
              ) : (
                <>
                  <span className="k8-flashcard-side is-answer"><CircleCheck className="h-4 w-4" aria-hidden="true" /> Answer</span>
                  <span className="k8-flashcard-answer">{card.answer}</span>
                  {card.code && (
                    <span className="k8-flashcard-code">
                      <pre>{card.code}</pre>
                    </span>
                  )}
                  <span className="k8-flashcard-tip">
                    <Lightbulb className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span><strong>Field note:</strong> {card.tip}</span>
                  </span>
                </>
              )}
            </span>

            <span className="k8-flashcard-foot">
              <span>{flipped ? 'Click or press Enter to flip back' : 'Click or press Enter to reveal answer'}</span>
              <span className="k8-flashcard-flip">{flipped ? 'Show question' : 'Flip card'}</span>
            </span>
          </button>

          <div className="k8-flashcard-controls">
            <button type="button" className="k8-btn k8-btn-outline" onClick={goPrev}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Previous
            </button>
            <button
              type="button"
              className={`k8-btn ${known ? 'k8-btn-mint' : 'k8-btn-primary'}`}
              onClick={() => (known ? toggleSolved(card.id) : markSolved(card.id))}
              aria-pressed={known}
            >
              {known ? <CircleCheck className="h-4 w-4" aria-hidden="true" /> : <BookMarked className="h-4 w-4" aria-hidden="true" />}
              {known ? 'Known — click to unmark' : 'Mark as known'}
            </button>
            <button type="button" className="k8-btn k8-btn-outline" onClick={shuffle}>
              <Shuffle className="h-4 w-4" aria-hidden="true" /> Shuffle
            </button>
            <button type="button" className="k8-btn k8-btn-amber" onClick={goNext}>
              Next card <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <section className="k8-flashcards-foot">
        <p>Want the command reference beside the deck?</p>
        <div className="k8-actions">
          <Link href={`${BASE}/cheatsheet`} className="k8-btn k8-btn-outline k8-btn-sm">
            kubectl runbook <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link href={`${BASE}/learn`} className="k8-btn k8-btn-ghost k8-btn-sm">
            Guided path
          </Link>
        </div>
      </section>
    </div>
  );
}
