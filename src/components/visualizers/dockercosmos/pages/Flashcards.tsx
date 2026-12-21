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
} from 'lucide-react';
import {
  DOCKER_FLASHCARDS,
  DOCKER_FLASHCARD_CATEGORIES,
  type DockerFlashcardCategory,
} from '../data/flashcards';

export default function Flashcards() {
  const [selectedCat, setSelectedCat] = useState<'All' | DockerFlashcardCategory>('All');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const filteredCards = useMemo(
    () =>
      selectedCat === 'All'
        ? DOCKER_FLASHCARDS
        : DOCKER_FLASHCARDS.filter((card) => card.category === selectedCat),
    [selectedCat],
  );
  const currentCard = filteredCards[currentIndex] ?? filteredCards[0];

  function chooseCategory(category: 'All' | DockerFlashcardCategory) {
    setSelectedCat(category);
    setCurrentIndex(0);
    setIsFlipped(false);
  }

  function nextCard() {
    setIsFlipped(false);
    setCurrentIndex((previous) => (previous < filteredCards.length - 1 ? previous + 1 : 0));
  }

  function prevCard() {
    setIsFlipped(false);
    setCurrentIndex((previous) => (previous > 0 ? previous - 1 : filteredCards.length - 1));
  }

  return (
    <div className="dc-container dc-container-narrow dc-stack" style={{ gap: '1.1rem' }}>
      <div className="dc-between">
        <Link href="/dockercosmos/labs" className="dc-back-link">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Labs &amp; tools
        </Link>
        <span className="dc-badge">Keyboard accessible · Enter / Space flips</span>
      </div>

      <header className="dc-stack" style={{ gap: '0.55rem' }}>
        <div className="dc-row">
          <span className="dc-badge dc-badge-primary">
            <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
            Spaced recall trainer
          </span>
          <span className="dc-badge">{DOCKER_FLASHCARDS.length} container interview cards</span>
        </div>
        <h1 className="dc-h1" style={{ fontSize: 'clamp(1.9rem, 4vw, 2.85rem)' }}>
          Container interview flashcards
        </h1>
        <p className="dc-lede">
          Recall the exact mechanism behind namespaces, cgroups, runtime layers, OverlayFS, DNS,
          hardening, exit codes, Compose readiness, and distroless debugging.
        </p>
      </header>

      <div className="dc-filter-row" role="group" aria-label="Filter flashcards by category">
        <button
          type="button"
          className="dc-pill"
          aria-pressed={selectedCat === 'All'}
          onClick={() => chooseCategory('All')}
        >
          All ({DOCKER_FLASHCARDS.length})
        </button>
        {DOCKER_FLASHCARD_CATEGORIES.map((category) => (
          <button
            key={category}
            type="button"
            className="dc-pill"
            aria-pressed={selectedCat === category}
            onClick={() => chooseCategory(category)}
          >
            {category} ({DOCKER_FLASHCARDS.filter((card) => card.category === category).length})
          </button>
        ))}
      </div>

      <div
        className="dc-flashcard"
        role="button"
        tabIndex={0}
        onClick={() => setIsFlipped((previous) => !previous)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setIsFlipped((previous) => !previous);
          }
        }}
        aria-pressed={isFlipped}
      >
        <span className="dc-visually-hidden">
          {isFlipped ? 'Hide answer for:' : 'Reveal answer for:'}
        </span>
        <span className="dc-flashcard-top" style={{ width: '100%' }}>
          <span className="dc-row">
            <span className="dc-badge dc-badge-primary">{currentCard.category}</span>
            <span className="dc-badge">{currentCard.difficulty}</span>
          </span>
          <span className="dc-mono-label">
            Card {currentIndex + 1} of {filteredCards.length}
          </span>
        </span>

        <span className="dc-flashcard-body" style={{ width: '100%' }}>
          {!isFlipped ? (
            <>
              <span className="dc-mono-label">
                <HelpCircle className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                Question
              </span>
              <span className="dc-flashcard-question">{currentCard.question}</span>
            </>
          ) : (
            <>
              <span className="dc-mono-label" style={{ color: 'var(--dc-teal)' }}>
                <CircleCheck className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                Answer
              </span>
              <span className="dc-flashcard-answer">{currentCard.answer}</span>
              {currentCard.code && (
                <span className="dc-code" style={{ display: 'block' }}>
                  <pre style={{ margin: 0 }}>{currentCard.code}</pre>
                </span>
              )}
              <span className="dc-callout dc-callout-primary" style={{ display: 'block' }}>
                <span className="dc-row" style={{ alignItems: 'flex-start' }}>
                  <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="dc-small">
                    <strong>Pro tip:</strong> {currentCard.tip}
                  </span>
                </span>
              </span>
            </>
          )}
        </span>

        <span className="dc-flashcard-foot" style={{ width: '100%' }}>
          <span>{isFlipped ? 'Click or press Enter to flip back' : 'Click or press Enter to reveal answer'}</span>
          <span style={{ color: 'var(--dc-primary)', fontWeight: 700 }}>
            {isFlipped ? 'Show question' : 'Flip card'}
          </span>
        </span>
      </div>

      <div className="dc-flashcard-controls">
        <button type="button" onClick={prevCard} className="dc-btn dc-btn-sm">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Previous card
        </button>
        <button
          type="button"
          onClick={() => setIsFlipped(false)}
          className="dc-btn dc-btn-ghost dc-btn-sm"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Show question
        </button>
        <button type="button" onClick={nextCard} className="dc-btn dc-btn-primary dc-btn-sm">
          Next card
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <section className="dc-card dc-card-flat dc-between">
        <p className="dc-small dc-muted" style={{ margin: 0 }}>
          Want command references alongside the cards?
        </p>
        <Link href="/dockercosmos/cheatsheet" className="dc-btn dc-btn-sm">
          Open Docker ops recipes
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
