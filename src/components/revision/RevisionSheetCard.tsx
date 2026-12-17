"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  Calculator,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileText,
  Lightbulb,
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
  MASTERY_BADGE_CLASSES,
  MASTERY_BAR_CLASSES,
  RATING_CONFIG,
  REASON_BADGE_CLASSES,
  formatRevisionDate,
  type RevisionRatingFeedback,
} from "./revision-ui";

const RATING_ORDER: readonly ReviewRating[] = ["again", "hard", "good", "easy"];

const ACTION_BUTTON_CLASS =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-ring";
const PRIMARY_ACTION_CLASS =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-ring";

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
      className="revision-sheet glass-card min-w-0 overflow-hidden rounded-2xl border border-border bg-card"
      aria-labelledby={`revision-sheet-title-${sheet.topicSlug}`}
    >
      <div
        aria-hidden="true"
        className={`h-1 w-full ${MASTERY_BAR_CLASSES[sheet.masteryLevel]} print:hidden`}
      />

      <div className="space-y-5 p-5 sm:p-6 md:p-7">
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-[11px] font-semibold text-foreground">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${domainDot}`} aria-hidden="true" />
              <span className="break-words">{sheet.domainName}</span>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${REASON_BADGE_CLASSES[sheet.reason]}`}
            >
              <ReasonIcon reason={sheet.reason} />
              {sheet.reason}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${MASTERY_BADGE_CLASSES[sheet.masteryLevel]}`}
            >
              <span className="tabular-nums">{masteryWidth}/100</span>
              <span aria-hidden="true">·</span>
              <span>{sheet.masteryLevelLabel}</span>
            </span>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Sheet {String(index + 1).padStart(2, "0")}
              </p>
              <h2
                id={`revision-sheet-title-${sheet.topicSlug}`}
                className="break-words font-display text-xl font-bold leading-tight tracking-tight text-foreground sm:text-2xl"
              >
                {sheet.title}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                <Link
                  href={sheet.canonicalPath}
                  className="inline-flex items-center gap-1 rounded-sm font-semibold text-foreground underline-offset-4 transition-colors hover:underline focus-ring"
                >
                  Open full lesson
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <span className="break-all font-mono text-[10px] text-muted-foreground">
                  {sheet.canonicalPath}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onRemove(sheet.topicSlug)}
              aria-label={`Remove ${sheet.title} from revision sheets`}
              className="revision-print-hidden inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground focus-ring print:hidden"
              data-print-hidden="true"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              <span>Mastery</span>
              <span className="tabular-nums">{masteryWidth}%</span>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={masteryWidth}
              aria-label={`Mastery: ${masteryWidth} out of 100 (${sheet.masteryLevelLabel})`}
              className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
            >
              <div
                className={`h-full rounded-full ${MASTERY_BAR_CLASSES[sheet.masteryLevel]}`}
                style={{ width: `${masteryWidth}%` }}
              />
            </div>
          </div>
        </header>

        <section
          aria-labelledby={`revision-concepts-${sheet.topicSlug}`}
          className="space-y-2.5"
        >
          <h3
            id={`revision-concepts-${sheet.topicSlug}`}
            className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground"
          >
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            Key concepts
          </h3>
          <ul className="space-y-2">
            {sheet.concepts.map((concept, conceptIndex) => (
              <li
                key={conceptIndex}
                className="flex gap-2.5 text-sm leading-relaxed text-foreground"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground/50"
                />
                <span className="min-w-0 break-words">{concept}</span>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby={`revision-formulas-${sheet.topicSlug}`}
          className="space-y-2.5"
        >
          <h3
            id={`revision-formulas-${sheet.topicSlug}`}
            className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground"
          >
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            Formulas &amp; rules
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {sheet.formulas.map((formula, formulaIndex) => (
              <div
                key={formulaIndex}
                className="min-w-0 rounded-xl border border-border/80 bg-secondary/30 p-3"
              >
                <p className="break-words text-[11px] font-bold uppercase tracking-[0.12em] text-foreground">
                  {formula.label}
                </p>
                <p className="mt-1 break-words text-xs leading-relaxed text-foreground/85">
                  {formula.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby={`revision-pitfalls-${sheet.topicSlug}`}
          className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4 dark:border-amber-400/25 dark:bg-amber-400/[0.06]"
        >
          <h3
            id={`revision-pitfalls-${sheet.topicSlug}`}
            className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-900 dark:text-amber-200"
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Common pitfalls
          </h3>
          <ul className="mt-2.5 space-y-2">
            {sheet.pitfalls.map((pitfall, pitfallIndex) => (
              <li
                key={pitfallIndex}
                className="flex gap-2.5 text-sm leading-relaxed text-foreground"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600/70 dark:bg-amber-400/70"
                />
                <span className="min-w-0 break-words">{pitfall}</span>
              </li>
            ))}
          </ul>
        </section>

        {sheet.notesExcerpt ? (
          <section
            aria-labelledby={`revision-notes-${sheet.topicSlug}`}
            className="rounded-xl border border-border bg-secondary/30 p-4"
          >
            <h3
              id={`revision-notes-${sheet.topicSlug}`}
              className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground"
            >
              <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
              From your notes
            </h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
              {sheet.notesExcerpt}
            </p>
          </section>
        ) : null}

        <section
          aria-labelledby={`revision-questions-${sheet.topicSlug}`}
          className="space-y-2.5"
        >
          <h3
            id={`revision-questions-${sheet.topicSlug}`}
            className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Self-check
            <span className="font-normal tracking-normal text-muted-foreground/80">
              {sheet.questions.length} {sheet.questions.length === 1 ? "question" : "questions"}
            </span>
          </h3>
          <div className="space-y-2">
            {sheet.questions.map((question, questionIndex) => (
              <details
                key={questionIndex}
                data-revision-qa="true"
                className="group min-w-0 rounded-xl border border-border bg-background/50 open:bg-background"
              >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3 rounded-xl p-3.5 text-left focus-ring [&::-webkit-details-marker]:hidden">
                  <span className="flex min-w-0 gap-2.5 text-sm font-semibold leading-snug text-foreground">
                    <span className="shrink-0 font-mono text-[11px] font-bold text-muted-foreground">
                      Q{questionIndex + 1}
                    </span>
                    <span className="min-w-0 break-words">{question.prompt}</span>
                  </span>
                  <Plus
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-45 motion-reduce:transition-none"
                    aria-hidden="true"
                    data-print-hide-icon="true"
                  />
                </summary>
                <div className="space-y-3 border-t border-border/70 px-3.5 pb-4 pt-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-300">
                      Answer
                    </p>
                    <p className="mt-1 break-words text-sm leading-relaxed text-foreground">
                      {question.answer}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border/70 bg-secondary/30 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      Why it works
                    </p>
                    <p className="mt-1 break-words text-sm leading-relaxed text-foreground/90">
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
          className="revision-print-hidden rounded-xl border border-border bg-secondary/25 p-4 print:hidden"
          data-print-hidden="true"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3
              id={`revision-rate-${sheet.topicSlug}`}
              className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground"
            >
              Rate your recall
            </h3>
            <p className="text-[10px] text-muted-foreground">
              Feeds your 1 → 3 → 7 → 14 → 30 day schedule
            </p>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                  className={`inline-flex min-h-10 items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2 text-left text-xs font-semibold transition-colors focus-ring ${config.className}`}
                >
                  <span className="flex min-w-0 flex-col leading-tight">
                    <span>{config.label}</span>
                    <span className="text-[10px] font-normal opacity-75">{config.hint}</span>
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
            className={`mt-3 flex items-start gap-1.5 text-xs leading-relaxed ${
              feedback ? "text-foreground" : "text-muted-foreground"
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
            className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-4"
          >
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Continue
            </span>
            {extraLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-8 max-w-full items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-secondary/60 focus-ring"
              >
                <span className="break-words">{link.label}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            ))}
          </nav>
        ) : null}

        <div
          className="revision-print-hidden flex flex-wrap items-center gap-2 border-t border-border/70 pt-4 print:hidden"
          data-print-hidden="true"
        >
          <button type="button" onClick={onPrint} className={ACTION_BUTTON_CLASS}>
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print / Save PDF
          </button>
          <button type="button" onClick={() => onDownload(sheet)} className={PRIMARY_ACTION_CLASS}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download Markdown
          </button>
          <button type="button" onClick={() => onCopy(sheet)} className={ACTION_BUTTON_CLASS}>
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            Copy Markdown
          </button>
        </div>
      </div>
    </article>
  );
}
