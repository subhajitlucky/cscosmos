"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { recordTopicReview, type ReviewRating } from "@/lib/mastery";
import {
  DEFAULT_REVISION_LIMIT,
  MAX_REVISION_SHEETS,
  buildSheetForTopic,
  createRevisionDocument,
  selectRevisionTopics,
  toRevisionMarkdown,
  getRevisionDomainLabel,
  type RevisionCatalogEntry,
  type RevisionTopicOption,
  type TopicRevisionSheet,
} from "@/lib/revision";
import { RevisionSheetCard } from "./RevisionSheetCard";
import { useRevisionSnapshot } from "./useRevisionSnapshot";
import {
  copyTextToClipboard,
  downloadMarkdownFile,
  formatRelativeFreshness,
  revisionFileSlug,
  type RevisionRatingFeedback,
} from "./revision-ui";

const TOOL_BUTTON_CLASS =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--csc-line)] bg-transparent px-3 py-1.5 text-xs font-semibold text-[var(--csc-ink)] transition-colors hover:border-[var(--csc-line-strong)] hover:bg-[var(--csc-surface-2)] focus-ring disabled:cursor-not-allowed disabled:opacity-45";
const TOOL_PRIMARY_BUTTON_CLASS =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full bg-[var(--csc-ink)] px-3.5 py-1.5 text-xs font-semibold text-[var(--csc-bg)] transition-opacity hover:opacity-90 focus-ring disabled:cursor-not-allowed disabled:opacity-45";
const ADD_BUTTON_CLASS =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-[var(--csc-ink)] px-4 py-2 text-xs font-semibold text-[var(--csc-bg)] transition-opacity hover:opacity-90 focus-ring disabled:cursor-not-allowed disabled:opacity-45";
const CTA_PRIMARY_CLASS = "csc-btn csc-btn-primary focus-ring";
const CTA_SECONDARY_CLASS = "csc-btn csc-btn-ghost focus-ring";

interface Notice {
  tone: "success" | "error";
  message: string;
}

export interface RevisionWorkspaceProps {
  catalog: readonly RevisionCatalogEntry[];
  topicOptions: readonly RevisionTopicOption[];
}

export function RevisionWorkspace({ catalog, topicOptions }: RevisionWorkspaceProps) {
  const { snapshot, refresh } = useRevisionSnapshot();
  const [includeBookmarked, setIncludeBookmarked] = useState(true);
  const [addedSlugs, setAddedSlugs] = useState<string[]>([]);
  const [removedSlugs, setRemovedSlugs] = useState<string[]>([]);
  const [topicQuery, setTopicQuery] = useState("");
  const [selectedSlug, setSelectedSlug] = useState("");
  const [ratingFeedback, setRatingFeedback] = useState<
    Record<string, RevisionRatingFeedback>
  >({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [recentlyUpdated, setRecentlyUpdated] = useState(false);
  const seenFingerprintRef = useRef<string | null>(null);

  const showNotice = useCallback((tone: Notice["tone"], message: string) => {
    setNotice({ tone, message });
  }, []);

  const autoSheets = useMemo(() => {
    if (!snapshot.mounted) return [];
    return selectRevisionTopics({
      masteryStore: snapshot.reviews,
      learning: snapshot.learning,
      notes: snapshot.notes,
      limit: DEFAULT_REVISION_LIMIT,
      includeBookmarked,
      now: snapshot.now,
      topics: topicOptions,
      catalog,
    });
  }, [
    snapshot.mounted,
    snapshot.reviews,
    snapshot.learning,
    snapshot.notes,
    snapshot.now,
    includeBookmarked,
    topicOptions,
    catalog,
  ]);

  const autoVisible = useMemo(
    () => autoSheets.filter((sheet) => !removedSlugs.includes(sheet.topicSlug)),
    [autoSheets, removedSlugs]
  );

  const autoVisibleSlugs = useMemo(
    () => new Set(autoVisible.map((sheet) => sheet.topicSlug)),
    [autoVisible]
  );

  const addedSheets = useMemo(() => {
    if (!snapshot.mounted) return [];
    const bySlug = new Map(topicOptions.map((option) => [option.slug, option]));
    const result: TopicRevisionSheet[] = [];
    for (const slug of addedSlugs) {
      if (removedSlugs.includes(slug) || autoVisibleSlugs.has(slug)) continue;
      const meta = bySlug.get(slug);
      if (!meta) continue;
      result.push(
        buildSheetForTopic(meta, catalog, snapshot.notes, snapshot.reviews, {
          learning: snapshot.learning,
          now: snapshot.now,
          reason: "Added by you",
        })
      );
    }
    return result;
  }, [
    snapshot,
    addedSlugs,
    removedSlugs,
    autoVisibleSlugs,
    topicOptions,
    catalog,
  ]);

  const sheets = useMemo(
    () => [...autoVisible, ...addedSheets].slice(0, MAX_REVISION_SHEETS),
    [autoVisible, addedSheets]
  );

  const displayedSlugs = useMemo(
    () => new Set(sheets.map((sheet) => sheet.topicSlug)),
    [sheets]
  );

  const filteredTopicOptions = useMemo(() => {
    const query = topicQuery.trim().toLowerCase();
    if (!query) return topicOptions;
    return topicOptions.filter((option) =>
      `${option.title} ${option.slug} ${getRevisionDomainLabel(option.domain)}`
        .toLowerCase()
        .includes(query)
    );
  }, [topicOptions, topicQuery]);

  const selectValue = filteredTopicOptions.some(
    (option) => option.slug === selectedSlug && !displayedSlugs.has(option.slug)
  )
    ? selectedSlug
    : "";

  // Show a transient "Updated" badge when local state actually changes.
  useEffect(() => {
    if (!snapshot.mounted) return;
    const previous = seenFingerprintRef.current;
    if (previous === null) {
      seenFingerprintRef.current = snapshot.fingerprint;
      return;
    }
    if (previous === snapshot.fingerprint) return;
    seenFingerprintRef.current = snapshot.fingerprint;
    setRecentlyUpdated(true);
    const timer = window.setTimeout(() => setRecentlyUpdated(false), 3500);
    return () => window.clearTimeout(timer);
  }, [snapshot.mounted, snapshot.fingerprint]);

  // Print should include every self-check answer, even when collapsed on screen.
  useEffect(() => {
    const opened: HTMLDetailsElement[] = [];
    const handleBeforePrint = () => {
      opened.length = 0;
      document
        .querySelectorAll<HTMLDetailsElement>("details[data-revision-qa]")
        .forEach((element) => {
          if (!element.open) {
            element.open = true;
            opened.push(element);
          }
        });
    };
    const handleAfterPrint = () => {
      for (const element of opened) element.open = false;
      opened.length = 0;
    };
    window.addEventListener("beforeprint", handleBeforePrint);
    window.addEventListener("afterprint", handleAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", handleBeforePrint);
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, []);

  const handleRate = useCallback(
    (slug: string, rating: ReviewRating) => {
      try {
        const outcome = recordTopicReview(slug, rating, Date.now());
        setRatingFeedback((previous) => ({
          ...previous,
          [slug]: {
            rating,
            dueAt: outcome.state.dueAt,
            intervalDays: outcome.state.intervalDays,
          },
        }));
      } catch {
        showNotice("error", "Could not save that rating in this browser.");
      }
    },
    [showNotice]
  );

  const handleAddTopic = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const option = topicOptions.find((item) => item.slug === selectedSlug);
    if (!option) {
      showNotice("error", "Choose a topic to add first.");
      return;
    }
    if (displayedSlugs.has(option.slug)) {
      showNotice("success", `${option.title} is already on your revision sheets.`);
      return;
    }
    if (sheets.length >= MAX_REVISION_SHEETS) {
      showNotice(
        "error",
        `Sheet limit reached (${MAX_REVISION_SHEETS}). Remove a sheet before adding another.`
      );
      return;
    }
    setRemovedSlugs((previous) => previous.filter((slug) => slug !== option.slug));
    setAddedSlugs((previous) =>
      previous.includes(option.slug) ? previous : [...previous, option.slug]
    );
    setSelectedSlug("");
    showNotice("success", `Added ${option.title} to your revision sheets.`);
  };

  const handleRemove = (slug: string) => {
    const title =
      sheets.find((sheet) => sheet.topicSlug === slug)?.title ??
      topicOptions.find((option) => option.slug === slug)?.title ??
      slug;
    setRemovedSlugs((previous) =>
      previous.includes(slug) ? previous : [...previous, slug]
    );
    setAddedSlugs((previous) => previous.filter((item) => item !== slug));
    setRatingFeedback((previous) => {
      if (!(slug in previous)) return previous;
      const next = { ...previous };
      delete next[slug];
      return next;
    });
    showNotice(
      "success",
      `Removed ${title}. Use Restore or Refresh to bring suggested sheets back.`
    );
  };

  const handleRestore = () => {
    setRemovedSlugs([]);
    setAddedSlugs([]);
    showNotice("success", "Restored suggested revision sheets.");
  };

  const handleRefresh = () => {
    refresh();
    setRemovedSlugs([]);
    setRatingFeedback({});
    showNotice("success", "Revision sheets refreshed from your latest local progress.");
  };

  const buildDocument = (selected: readonly TopicRevisionSheet[]) =>
    createRevisionDocument(selected, { generatedAt: new Date().toISOString() });

  const handleDownloadSheet = (sheet: TopicRevisionSheet) => {
    const markdown = toRevisionMarkdown(buildDocument([sheet]));
    const ok = downloadMarkdownFile(
      `cscosmos-revision-${revisionFileSlug(sheet.topicSlug)}.md`,
      markdown
    );
    showNotice(
      ok ? "success" : "error",
      ok
        ? `Downloaded Markdown for ${sheet.title}.`
        : "Could not download Markdown in this browser."
    );
  };

  const handleCopySheet = (sheet: TopicRevisionSheet) => {
    const markdown = toRevisionMarkdown(buildDocument([sheet]));
    void copyTextToClipboard(markdown).then((ok) => {
      showNotice(
        ok ? "success" : "error",
        ok
          ? `Copied Markdown for ${sheet.title}.`
          : "Copy failed — download the Markdown file instead."
      );
    });
  };

  const handleDownloadAll = () => {
    if (sheets.length === 0) return;
    const markdown = toRevisionMarkdown(buildDocument(sheets));
    const date = new Date().toISOString().slice(0, 10);
    const ok = downloadMarkdownFile(`cscosmos-revision-sheets-${date}.md`, markdown);
    showNotice(
      ok ? "success" : "error",
      ok
        ? `Downloaded ${sheets.length} revision ${sheets.length === 1 ? "sheet" : "sheets"} as Markdown.`
        : "Could not download Markdown in this browser."
    );
  };

  const handleCopyAll = () => {
    if (sheets.length === 0) return;
    const markdown = toRevisionMarkdown(buildDocument(sheets));
    void copyTextToClipboard(markdown).then((ok) => {
      showNotice(
        ok ? "success" : "error",
        ok
          ? `Copied ${sheets.length} revision ${sheets.length === 1 ? "sheet" : "sheets"} as Markdown.`
          : "Copy failed — download the Markdown file instead."
      );
    });
  };

  const handlePrint = () => {
    try {
      window.print();
    } catch {
      showNotice("error", "Printing is not available in this browser.");
    }
  };

  if (!snapshot.mounted) {
    return <RevisionSkeleton />;
  }

  const showStarterCallout =
    autoVisible.length > 0 && autoVisible.every((sheet) => sheet.reason === "Starter");
  const actionDisabled = sheets.length === 0;

  return (
    <div className="space-y-6 md:space-y-8">
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 print:hidden"
        data-print-hidden="true"
      >
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={
            notice
              ? "pointer-events-auto flex max-w-xl items-start gap-2.5 rounded-2xl border border-[var(--csc-line)] bg-[var(--csc-surface)] px-4 py-3 text-sm text-[var(--csc-ink)] shadow-2xl"
              : "sr-only"
          }
        >
          {notice && (
            <>
              {notice.tone === "error" ? (
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              )}
              <span className="min-w-0 break-words">{notice.message}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss notification"
                className="-mr-1 ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--csc-muted)] transition-colors hover:bg-[var(--csc-surface-2)] hover:text-[var(--csc-ink)] focus-ring"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      <section
        aria-label="Revision sheet controls"
        className="revision-print-hidden border-y border-[var(--csc-line)] py-5 print:hidden"
        data-print-hidden="true"
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p
                  className="text-sm font-bold text-[var(--csc-ink)]"
                  aria-live="polite"
                >
                  {sheets.length} of {MAX_REVISION_SHEETS} sheets
                </p>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--csc-muted)]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      recentlyUpdated ? "bg-primary" : "bg-[var(--csc-line-strong)]"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{recentlyUpdated ? "Updated" : "Live snapshot"}</span>
                </span>
              </div>
              <p className="break-all font-mono text-[10px] leading-relaxed text-[var(--csc-muted)]">
                Snapshot {snapshot.fingerprint} · Updated{" "}
                {formatRelativeFreshness(snapshot.updatedAt, snapshot.now)} · local-only
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--csc-muted)] transition-colors hover:bg-[var(--csc-surface-2)] hover:text-[var(--csc-ink)] focus-ring"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Refresh
              </button>
              <button
                type="button"
                onClick={handlePrint}
                disabled={actionDisabled}
                className={TOOL_BUTTON_CLASS}
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={handleCopyAll}
                disabled={actionDisabled}
                className={TOOL_BUTTON_CLASS}
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy all
              </button>
              <button
                type="button"
                onClick={handleDownloadAll}
                disabled={actionDisabled}
                className={TOOL_PRIMARY_BUTTON_CLASS}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download all (.md)
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-[var(--csc-line)] pt-4 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
            <form
              id="revision-adder"
              onSubmit={handleAddTopic}
              className="min-w-0 w-full space-y-2 lg:max-w-3xl"
            >
              <label
                htmlFor="revision-add-topic"
                className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--csc-muted)]"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                Add a topic
              </label>
              <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]">
                <div className="relative min-w-0">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--csc-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={topicQuery}
                    onChange={(event) => setTopicQuery(event.target.value)}
                    placeholder="Filter topics…"
                    aria-label="Filter topics to add"
                    className="min-h-10 w-full min-w-0 rounded-full border border-[var(--csc-line)] bg-[var(--csc-bg)] pl-9 pr-3.5 py-2 text-xs text-[var(--csc-ink)] placeholder:text-[var(--csc-muted)] focus-ring"
                  />
                </div>
                <select
                  id="revision-add-topic"
                  value={selectValue}
                  onChange={(event) => setSelectedSlug(event.target.value)}
                  aria-label="Topic to add"
                  className="min-h-10 w-full min-w-0 rounded-full border border-[var(--csc-line)] bg-[var(--csc-bg)] px-3.5 py-2 text-xs text-[var(--csc-ink)] focus-ring"
                >
                  <option value="">
                    {filteredTopicOptions.length === 0
                      ? "No matching topics"
                      : "Choose a topic…"}
                  </option>
                  {filteredTopicOptions.map((option) => {
                    const alreadyShown = displayedSlugs.has(option.slug);
                    return (
                      <option key={option.slug} value={option.slug} disabled={alreadyShown}>
                        {option.title} · {getRevisionDomainLabel(option.domain)}
                        {alreadyShown ? " (on sheets)" : ""}
                      </option>
                    );
                  })}
                </select>
                <button
                  type="submit"
                  disabled={!selectValue || sheets.length >= MAX_REVISION_SHEETS}
                  className={`${ADD_BUTTON_CLASS} w-full sm:w-auto`}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add sheet
                </button>
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--csc-muted)]">
                {sheets.length >= MAX_REVISION_SHEETS
                  ? `Sheet limit reached (${MAX_REVISION_SHEETS}). Remove a sheet to add another.`
                  : `Pick any active topic. Up to ${MAX_REVISION_SHEETS} sheets total.`}
              </p>
            </form>

            <label className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 self-start text-xs font-semibold text-[var(--csc-ink)] lg:self-end">
              <input
                type="checkbox"
                checked={includeBookmarked}
                onChange={(event) => setIncludeBookmarked(event.target.checked)}
                className="h-4 w-4 rounded border-[var(--csc-line-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                style={{ accentColor: "hsl(var(--foreground))" }}
              />
              Include bookmarked topics
            </label>
          </div>
        </div>
      </section>

      {showStarterCallout && (
        <section
          aria-labelledby="revision-starter-heading"
          className="revision-print-hidden border-y border-[var(--csc-line)] py-6 print:hidden"
          data-print-hidden="true"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--csc-accent)] text-[var(--csc-accent-ink)]"
                aria-hidden="true"
              >
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h2
                  id="revision-starter-heading"
                  className="font-display text-xl font-bold tracking-[-0.03em] text-[var(--csc-ink)]"
                >
                  Starting from a curated set
                </h2>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--csc-muted)]">
                  No eligible progress yet, so these starter sheets cover high-yield
                  fundamentals. Visit topics, bookmark lessons, write notes, or rate your
                  recall to personalize the set automatically.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 lg:shrink-0">
              <Link href="/topics" className={CTA_PRIMARY_CLASS}>
                Browse topics
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/mastery" className={CTA_SECONDARY_CLASS}>
                Open mastery
              </Link>
            </div>
          </div>
        </section>
      )}

      {sheets.length > 0 ? (
        <div className="space-y-6 md:space-y-8">
          {sheets.map((sheet, index) => (
            <RevisionSheetCard
              key={sheet.topicSlug}
              sheet={sheet}
              index={index}
              review={snapshot.reviews.reviews[sheet.topicSlug]}
              feedback={ratingFeedback[sheet.topicSlug]}
              onRate={handleRate}
              onRemove={handleRemove}
              onPrint={handlePrint}
              onDownload={handleDownloadSheet}
              onCopy={handleCopySheet}
            />
          ))}
        </div>
      ) : (
        <section
          aria-labelledby="revision-empty-heading"
          className="border-y border-[var(--csc-line)] px-4 py-14 text-center"
        >
          <span
            className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--csc-line)] text-[var(--csc-muted)]"
            aria-hidden="true"
          >
            <FileText className="h-5 w-5" />
          </span>
          <h2
            id="revision-empty-heading"
            className="csc-display mt-5 text-[clamp(1.9rem,3.4vw,2.6rem)]"
          >
            No revision sheets on display
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--csc-muted)]">
            You removed every suggested sheet. Restore the suggestions, or add any active
            topic with the adder above.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-3">
            <button
              type="button"
              onClick={handleRestore}
              className={CTA_PRIMARY_CLASS}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Restore suggested sheets
            </button>
            <a
              href="#revision-adder"
              onClick={() => {
                const field = document.querySelector<HTMLSelectElement>(
                  "#revision-add-topic"
                );
                field?.focus();
              }}
              className={CTA_SECONDARY_CLASS}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add a topic
            </a>
            <Link
              href="/topics"
              className="inline-flex min-h-10 items-center rounded-full px-2 text-xs font-semibold text-[var(--csc-muted)] underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:text-[var(--csc-ink)] hover:decoration-[var(--csc-accent)] focus-ring"
            >
              Browse topics
            </Link>
          </div>
        </section>
      )}

      <p className="text-[11px] leading-relaxed text-[var(--csc-muted)] print:hidden">
        Sheets are built from progress stored only in this browser. Confidence ratings
        update your spaced-repetition schedule immediately and sync across open tabs.
      </p>
    </div>
  );
}

function RevisionSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-5 md:space-y-6">
      <span className="sr-only">Loading your personalized revision sheets…</span>
      <div
        className="h-28 animate-pulse rounded-2xl border border-[var(--csc-line)] bg-[var(--csc-surface)] motion-reduce:animate-none"
        aria-hidden="true"
      />
      {[0, 1].map((item) => (
        <div
          key={item}
          className="h-80 animate-pulse rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] motion-reduce:animate-none"
          aria-hidden="true"
        />
      ))}
    </div>
  );
}
