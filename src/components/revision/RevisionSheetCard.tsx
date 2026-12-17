"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  NotebookPen,
  Plus,
  Printer,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import {
  previewIntervalDays,
  type ReviewRating,
  type TopicReviewState,
} from "@/lib/mastery";
import type { RevisionReason, TopicRevisionSheet } from "@/lib/revision";
import {
  DOMAIN_DOT_CLASSES,
  MASTERY_BAR_CLASSES,
  RATING_CONFIG,
  formatRevisionDate,
  type RevisionRatingFeedback,
} from "./revision-ui";

const RATING_ORDER: readonly ReviewRating[] = ["again", "hard", "good", "easy"];

const ACTION_BUTTON_CLASS =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-[var(--csc-line)] px-4 py-2 text-xs font-semibold text-[var(--csc-ink)] transition-colors hover:border-[var(--csc-line-strong)] hover:bg-[var(--csc-surface-2)] focus-ring";
const PRIMARY_ACTION_CLASS =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-[var(--csc-ink)] px-4 py-2 text-xs font-semibold text-[var(--csc-bg)] transition-opacity hover:opacity-90 focus-ring";

function ReasonIcon({ reason }: { reason: RevisionReason }) {
  const className = "h-3.5 w-3.5 shrink-0";
  switch (reason) {
    case "Due for review":
      return <Clock className={className} aria-hidden="true" />;
    case "Needs practice":
      return <Target className={className} aria-hidden="true" />;
    case "Bookmarked":
      return <Bookmark className={className} aria-hidden="true" />;
    case "From your notes":
      return <NotebookPen className={className} aria-hidden="true" />;
    case "Added by you":
      return <Plus className={className} aria-hidden="true" />;
    case "Starter":
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

export interface RevisionSheetCardProps {
  sheet: TopicRevisionSheet;
  index: number;
  review: TopicReviewState | undefined;
  feedback: RevisionRatingFeedback | undefined;
  onRate: (topicSlug: string, rating: ReviewRating) => void;
  onRemove: (topicSlug: string) => void;
  onPrint: () => void;
  onDownload: (sheet: TopicRevisionSheet) => void;
  onCopy: (sheet: TopicRevisionSheet) => void;
}

export function RevisionSheetCard({
  sheet,
  index,
  review,
  feedback,
  onRate,
  onRemove,
  onPrint,
  onDownload,
  onCopy,
}: RevisionSheetCardProps) {
  const masteryWidth = Math.max(0, Math.min(100, Math.round(sheet.masteryScore)));
  const extraLinks = sheet.links.filter((link) => link.href !== sheet.canonicalPath);
  const domainDot = DOMAIN_DOT_CLASSES[sheet.domain] ?? "bg-muted-foreground";

  let scheduleText: string;
  if (feedback) {
    const dayWord = feedback.intervalDays === 1 ? "day" : "days";
    scheduleText = `Rated ${RATING_CONFIG[feedback.rating].label} — next review in ${feedback.intervalDays} ${dayWord} (${formatRevisionDate(feedback.dueAt)}).`;
  } else if (review && review.reps > 0) {
    const dayWord = review.intervalDays === 1 ? "day" : "days";
    scheduleText = `Next review: ${formatRevisionDate(review.dueAt)} · interval ${review.intervalDays} ${dayWord}.`;
  } else if (review) {
    scheduleText = "Queued for review — rate your recall to schedule it.";
  } else {
    scheduleText = "Not scheduled yet — rate your recall to set the first review.";
  }

  return (
    <article
      id={`revision-sheet-${sheet.topicSlug}`}
      className="revision-sheet min-w-0 overflow-hidden rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] shadow-[0_30px_70px_-54px_rgba(0,0,0,0.45)] print:shadow-none"
      aria-labelledby={`revision-sheet-title-${sheet.topicSlug}`}
    >
      <div
        aria-hidden="true"
        className="h-1 w-full bg-[var(--csc-accent)] print:hidden"
        data-print-hidden="true"
      />

      <div className="revision-sheet-body space-y-6 p-5 sm:p-7 md:p-8">
        <header className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--csc-muted)]">
              <span className="inline-flex min-w-0 items-center gap-1.5 font-medium">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${domainDot}`}
                  aria-hidden="true"
                />
                <span className="break-words">{sheet.domainName}</span>
              </span>
              <span aria-hidden="true" className="text-[var(--csc-line-strong)]">
                /
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--csc-ink)]">
                <ReasonIcon reason={sheet.reason} />
                {sheet.reason}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <span className="font-mono text-[11px] text-[var(--csc-muted)]">
                Sheet {String(index + 1).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={() => onRemove(sheet.topicSlug)}
                aria-label={`Remove ${sheet.title} from revision sheets`}
                className="revision-print-hidden inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-[var(--csc-muted)] transition-colors hover:bg-[var(--csc-surface-2)] hover:text-[var(--csc-ink)] focus-ring print:hidden"
                data-print-hidden="true"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="min-w-0">
              <h2
                id={`revision-sheet-title-${sheet.topicSlug}`}
                className="break-words font-display text-[clamp(1.75rem,3vw,2.35rem)] font-bold leading-[1.02] tracking-[-0.045em] text-[var(--csc-ink)]"
              >
                {sheet.title}
              </h2>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <Link
                  href={sheet.canonicalPath}
                  className="inline-flex items-center gap-1 rounded-sm font-semibold text-[var(--csc-ink)] underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:decoration-[var(--csc-accent)] focus-ring"
                >
                  Open full lesson
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <span className="break-all font-mono text-[10px] text-[var(--csc-muted)]">
                  {sheet.canonicalPath}
                </span>
              </div>
            </div>

            <div className="w-full space-y-1.5 sm:w-48 sm:shrink-0">
              <div className="flex items-baseline justify-between gap-3 text-[11px] text-[var(--csc-muted)]">
                <span className="font-medium">Mastery</span>
                <span className="tabular-nums">
                  <span className="font-semibold text-[var(--csc-ink)]">
                    {masteryWidth}/100
                  </span>{" "}
                  · {sheet.masteryLevelLabel}
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={masteryWidth}
                aria-label={`Mastery: ${masteryWidth} out of 100 (${sheet.masteryLevelLabel})`}
                className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--csc-surface-2)]"
              >
                <div
                  className={`h-full rounded-full ${MASTERY_BAR_CLASSES[sheet.masteryLevel]}`}
                  style={{ width: `${masteryWidth}%` }}
                />
              </div>
            </div>
          </div>
        </header>

        <section
          aria-labelledby={`revision-concepts-${sheet.topicSlug}`}
          className="space-y-3"
        >
          <h3
            id={`revision-concepts-${sheet.topicSlug}`}
            className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--csc-muted)]"
          >
            Key concepts
          </h3>
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {sheet.concepts.map((concept, conceptIndex) => (
              <li
                key={conceptIndex}
                className="flex gap-3 text-sm leading-relaxed text-[var(--csc-ink)]"
              >
                <span
                  aria-hidden="true"
                  className="mt-[0.5rem] h-1 w-1 shrink-0 rounded-full bg-primary"
                />
                <span className="min-w-0 break-words">{concept}</span>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby={`revision-formulas-${sheet.topicSlug}`}
          className="space-y-3"
        >
          <h3
            id={`revision-formulas-${sheet.topicSlug}`}
            className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--csc-muted)]"
          >
            Formulas &amp; rules
          </h3>
          <div className="grid overflow-hidden rounded-2xl border-l border-t border-[var(--csc-line)] sm:grid-cols-2">
            {sheet.formulas.map((formula, formulaIndex) => (
              <div
                key={formulaIndex}
                className="min-w-0 border-b border-r border-[var(--csc-line)] p-4"
              >
                <p className="break-words text-xs font-bold text-[var(--csc-ink)]">
                  {formula.label}
                </p>
                <p className="mt-1.5 break-words text-sm leading-relaxed text-[var(--csc-muted)]">
                  {formula.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby={`revision-pitfalls-${sheet.topicSlug}`}
          className="border-l-2 border-amber-500/60 pl-4 sm:pl-5"
        >
          <h3
            id={`revision-pitfalls-${sheet.topicSlug}`}
            className="flex items-center gap-2 text-xs font-bold text-[var(--csc-ink)]"
          >
            <AlertTriangle
              className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            Common pitfalls
          </h3>
          <ul className="mt-3 space-y-2">
            {sheet.pitfalls.map((pitfall, pitfallIndex) => (
              <li
                key={pitfallIndex}
                className="flex gap-3 text-sm leading-relaxed text-[var(--csc-ink)]"
              >
                <span
                  aria-hidden="true"
                  className="mt-[0.5rem] h-1 w-1 shrink-0 rounded-full bg-amber-600 dark:bg-amber-400"
                />
                <span className="min-w-0 break-words">{pitfall}</span>
              </li>
            ))}
          </ul>
        </section>

        {sheet.notesExcerpt ? (
          <section
            aria-labelledby={`revision-notes-${sheet.topicSlug}`}
            className="border-l-2 border-[var(--csc-accent)] pl-4 sm:pl-5"
          >
            <h3
              id={`revision-notes-${sheet.topicSlug}`}
              className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--csc-muted)]"
            >
              From your notes
            </h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--csc-ink)]">
              {sheet.notesExcerpt}
            </p>
          </section>
        ) : null}

        <section
          aria-labelledby={`revision-questions-${sheet.topicSlug}`}
          className="space-y-2"
        >
          <h3
            id={`revision-questions-${sheet.topicSlug}`}
            className="flex items-baseline justify-between gap-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--csc-muted)]"
          >
            <span>Self-check</span>
            <span className="font-normal normal-case tracking-normal">
              {sheet.questions.length} {sheet.questions.length === 1 ? "question" : "questions"}
            </span>
          </h3>
          <div className="divide-y divide-[var(--csc-line)] border-y border-[var(--csc-line)]">
            {sheet.questions.map((question, questionIndex) => (
              <details
                key={questionIndex}
                data-revision-qa="true"
                className="group min-w-0"
              >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3 py-3.5 text-left focus-ring [&::-webkit-details-marker]:hidden">
                  <span className="flex min-w-0 gap-3 text-sm font-semibold leading-snug text-[var(--csc-ink)]">
                    <span className="shrink-0 font-mono text-[11px] font-medium text-[var(--csc-muted)]">
                      Q{questionIndex + 1}
                    </span>
                    <span className="min-w-0 break-words">{question.prompt}</span>
                  </span>
                  <Plus
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--csc-muted)] transition-transform group-open:rotate-45 motion-reduce:transition-none"
                    aria-hidden="true"
                    data-print-hide-icon="true"
                  />
                </summary>
                <div className="space-y-3 pb-4 pr-1 sm:pl-7">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">
                      Answer
                    </p>
                    <p className="mt-1 break-words text-sm leading-relaxed text-[var(--csc-ink)]">
                      {question.answer}
                    </p>
                  </div>
                  <div className="border-l-2 border-[var(--csc-line)] pl-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--csc-muted)]">
                      Why it works
                    </p>
                    <p className="mt-1 break-words text-sm leading-relaxed text-[var(--csc-muted)]">
                      {question.explanation}
                    </p>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </section>

        <section
          aria-labelledby={`revision-rate-${sheet.topicSlug}`}
          className="revision-print-hidden space-y-3 border-t border-[var(--csc-line)] pt-5 print:hidden"
          data-print-hidden="true"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3
              id={`revision-rate-${sheet.topicSlug}`}
              className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--csc-muted)]"
            >
              Rate your recall
            </h3>
            <p className="text-[11px] text-[var(--csc-muted)]">
              Feeds your 1 → 3 → 7 → 14 → 30 day schedule
            </p>
          </div>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[var(--csc-line)] bg-[var(--csc-line)] sm:grid-cols-4">
            {RATING_ORDER.map((rating) => {
              const config = RATING_CONFIG[rating];
              const previewDays = previewIntervalDays(review, rating);
              const dayWord = previewDays === 1 ? "day" : "days";
              return (
                <button
                  key={rating}
                  type="button"
                  onClick={() => onRate(sheet.topicSlug, rating)}
                  aria-label={`Rate ${sheet.title} as ${config.label} — next interval ${previewDays} ${dayWord}`}
                  className={`inline-flex min-h-12 items-center justify-between gap-2 bg-[var(--csc-surface)] px-3 py-2.5 text-left text-xs font-semibold transition-colors hover:bg-[var(--csc-surface-2)] focus-ring ${config.className}`}
                >
                  <span className="flex min-w-0 flex-col leading-tight">
                    <span>{config.label}</span>
                    <span className="text-[10px] font-normal opacity-75">
                      {config.hint}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[10px] tabular-nums opacity-75">
                    {previewDays}d
                  </span>
                </button>
              );
            })}
          </div>
          <p
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className={`flex items-start gap-2 text-xs leading-relaxed ${
              feedback ? "text-[var(--csc-ink)]" : "text-[var(--csc-muted)]"
            }`}
          >
            {feedback ? (
              <CheckCircle2
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
            ) : (
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="min-w-0 break-words">{scheduleText}</span>
          </p>
        </section>

        {extraLinks.length > 0 ? (
          <nav
            aria-label={`Related links for ${sheet.title}`}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--csc-line)] pt-4 text-xs"
          >
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--csc-muted)]">
              Continue
            </span>
            {extraLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-8 max-w-full items-center gap-1 font-semibold text-[var(--csc-ink)] underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:decoration-[var(--csc-accent)] focus-ring"
              >
                <span className="break-words">{link.label}</span>
                <ArrowUpRight
                  className="h-3 w-3 shrink-0 text-[var(--csc-muted)]"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </nav>
        ) : null}

        <div
          className="revision-print-hidden flex flex-wrap items-center gap-2 border-t border-[var(--csc-line)] pt-5 print:hidden"
          data-print-hidden="true"
        >
          <button type="button" onClick={onPrint} className={ACTION_BUTTON_CLASS}>
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={() => onDownload(sheet)}
            className={PRIMARY_ACTION_CLASS}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download Markdown
          </button>
          <button
            type="button"
            onClick={() => onCopy(sheet)}
            className={ACTION_BUTTON_CLASS}
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Markdown
          </button>
        </div>
      </div>
    </article>
  );
}
