'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  NotebookPen,
  Shuffle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  MLAI_FLASHCARDS,
  MLAI_FLASHCARD_CATEGORIES,
  type MlaiFlashcard,
} from '../data/flashcards';
import { MLAI_BASE } from '../lib/routes';
import { useKnownCards } from '../lib/progress';

type Category = (typeof MLAI_FLASHCARD_CATEGORIES)[number];

export default function FlashcardsPage() {
  const { knownSet, toggleKnown, resetKnown } = useKnownCards();
  const [category, setCategory] = useState<Category>('All');
  const [order, setOrder] = useState<number[]>(() =>
    MLAI_FLASHCARDS.map((_, index) => index),
  );
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const deck = useMemo(() => {
    const filtered = MLAI_FLASHCARDS.filter(
      (card) => category === 'All' || card.category === category,
    );
    return order
      .map((position) => MLAI_FLASHCARDS[position])
      .filter((card): card is MlaiFlashcard => Boolean(card))
      .filter((card) => category === 'All' || card.category === category)
      .concat(
        filtered.filter(
          (card) => !order.some((position) => MLAI_FLASHCARDS[position]?.id === card.id),
        ),
      );
  }, [category, order]);

  const safeIndex = Math.min(index, Math.max(0, deck.length - 1));
  const card = deck[safeIndex];
  const knownCount = MLAI_FLASHCARDS.filter((item) => knownSet.has(item.id)).length;

  if (!card) return null;
  const isKnown = knownSet.has(card.id);

  const move = (delta: number) => {
    setFlipped(false);
    setIndex((current) => {
      const next = current + delta;
      if (next < 0) return deck.length - 1;
      if (next >= deck.length) return 0;
      return next;
    });
  };

  const shuffle = () => {
    const next = MLAI_FLASHCARDS.map((_, position) => position);
    for (let i = next.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    setOrder(next);
    setIndex(0);
    setFlipped(false);
  };

  return (
    <div className="ml-container" style={{ paddingBlock: 'clamp(1.8rem, 4vw, 3rem)', maxWidth: '960px' }}>
      <header style={{ marginBottom: '1.4rem' }}>
        <div className="ml-between ml-row ml-wrap ml-gap-md" style={{ alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 520px', minWidth: 0 }}>
            <div className="ml-kicker">
              <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" /> Recall deck · 18 cards
            </div>
            <h1 className="ml-h1" style={{ marginTop: '0.6rem', fontSize: 'clamp(2.1rem, 4.5vw, 3.3rem)' }}>
              Pull the mechanism from memory.
            </h1>
            <p className="ml-lead" style={{ marginTop: '0.8rem', maxWidth: '42rem' }}>
              Active recall beats rereading. Answer out loud before flipping; mark only the
              cards you can explain from first principles.
            </p>
          </div>
          <div className="ml-progress-panel" style={{ minWidth: 'min(100%, 220px)' }}>
            <div className="ml-mono-label">Cards known</div>
            <div className="ml-row ml-between" style={{ alignItems: 'baseline', marginTop: '0.2rem' }}>
              <strong className="ml-font-mono" style={{ fontSize: '1.6rem', color: 'var(--ml-accent-text)' }}>
                {knownCount}/{MLAI_FLASHCARDS.length}
              </strong>
              {knownCount > 0 && (
                <button type="button" className="ml-btn ml-btn-ghost ml-btn-sm" onClick={resetKnown}>
                  Reset
                </button>
              )}
            </div>
            <div
              className="ml-progress"
              role="progressbar"
              aria-label="Cards known"
              aria-valuemin={0}
              aria-valuemax={MLAI_FLASHCARDS.length}
              aria-valuenow={knownCount}
              style={{ marginTop: '0.4rem' }}
            >
              <span style={{ width: `${(knownCount / MLAI_FLASHCARDS.length) * 100}%` }} />
            </div>
          </div>
        </div>

        <div className="ml-row ml-wrap ml-gap-xs" style={{ marginTop: '1rem' }} role="group" aria-label="Card category">
          {MLAI_FLASHCARD_CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              className={cn('ml-tab', category === item && 'is-active')}
              aria-pressed={category === item}
              onClick={() => {
                setCategory(item);
                setIndex(0);
                setFlipped(false);
              }}
            >
              {item}
            </button>
          ))}
          <button type="button" className="ml-btn ml-btn-sm ml-btn-outline" onClick={shuffle} style={{ marginLeft: 'auto' }}>
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" /> Shuffle
          </button>
        </div>
      </header>

      <button
        type="button"
        className={cn('ml-flashcard', flipped && 'is-back', isKnown && 'is-known')}
        onClick={() => setFlipped((value) => !value)}
      >
        <span className="ml-row ml-between ml-gap-sm" style={{ width: '100%' }}>
          <span className="ml-row ml-wrap ml-gap-xs">
            <span className="ml-chip ml-chip-accent">{card.category}</span>
            <span className="ml-chip">{card.difficulty}</span>
            {isKnown && (
              <span className="ml-chip ml-chip-ok">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Known
              </span>
            )}
          </span>
          <span className="ml-mono-label">
            {flipped ? 'answer' : 'question'} · {safeIndex + 1}/{deck.length}
          </span>
        </span>

        <span style={{ display: 'block' }}>
          {flipped ? (
            <span className="ml-flashcard-back" data-testid="flashcard-back">
              {card.back}
            </span>
          ) : (
            <span className="ml-flashcard-front" data-testid="flashcard-front">
              {card.front}
            </span>
          )}
        </span>

        <span className="ml-mono-label" style={{ display: 'block' }}>
          Click or press Enter / Space to flip
        </span>
      </button>

      <div
        className="ml-row ml-wrap ml-between ml-gap-sm"
        style={{ marginTop: '1rem' }}
      >
        <div className="ml-row ml-gap-xs">
          <button type="button" className="ml-btn ml-btn-outline ml-btn-sm" onClick={() => move(-1)}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Prev
          </button>
          <button
            type="button"
            className="ml-btn ml-btn-outline ml-btn-sm"
            onClick={() => setFlipped((value) => !value)}
          >
            Flip
          </button>
          <button type="button" className="ml-btn ml-btn-outline ml-btn-sm" onClick={() => move(1)}>
            Next <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="ml-row ml-wrap ml-gap-xs">
          <Link
            href={`${MLAI_BASE}/concepts/${card.conceptId}`}
            className="ml-btn ml-btn-ghost ml-btn-sm"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> Dossier
          </Link>
          <button
            type="button"
            className="ml-btn ml-btn-sm"
            style={
              isKnown
                ? {
                    background: 'var(--ml-ok-soft)',
                    border: '1px solid var(--ml-ok-line)',
                    color: 'var(--ml-ok)',
                  }
                : { background: 'var(--ml-accent-fill)', color: 'var(--ml-on-accent)' }
            }
            aria-pressed={isKnown}
            onClick={() => toggleKnown(card.id)}
          >
            {isKnown ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Known
              </>
            ) : (
              <>
                <Circle className="h-3.5 w-3.5" aria-hidden="true" /> Mark known
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
