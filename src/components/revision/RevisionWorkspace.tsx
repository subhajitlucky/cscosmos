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

const PRIMARY_BUTTON_CLASS =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-ring disabled:cursor-not-allowed disabled:opacity-50";
const SECONDARY_BUTTON_CLASS =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-ring disabled:cursor-not-allowed disabled:opacity-50";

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

  const starterSelection =
    autoVisible.length > 0 && autoVisible.every((sheet) => sheet.reason === "Starter");
  const showStarterCallout = starterSelection;
  const actionDisabled = sheets.length === 0;

  return (
    <div className="space-y-6 md:space-y-7">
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
              ? "pointer-events-auto flex max-w-xl items-start gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground shadow-lg"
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
                className="-mr-1 ml-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-ring"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      <section
        aria-label="Revision sheet controls"
        className="revision-print-hidden glass-card rounded-2xl border border-border p-4 sm:p-5 print:hidden"
        data-print-hidden="true"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-foreground" aria-live="polite">
                {sheets.length} of {MAX_REVISION_SHEETS} sheets
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    recentlyUpdated ? "bg-emerald-500" : "bg-muted-foreground/50"
                  }`}
                  aria-hidden="true"
                />
                {recentlyUpdated ? "Updated" : "Live snapshot"}
              </span>
              {starterSelection && (
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/50 px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Starter set
                </span>
              )}
            </div>
            <p className="break-all font-mono text-[10px] leading-relaxed text-muted-foreground">
              Snapshot {snapshot.fingerprint} · Updated{" "}
              {formatRelativeFreshness(snapshot.updatedAt, snapshot.now)} · local-only
            </p>
          </div>

          <div className="flex flex-wrap gap-2 lg:justify-end">
            <button
              type="button"
              onClick={handleRefresh}
              className={SECONDARY_BUTTON_CLASS}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={actionDisabled}
              className={SECONDARY_BUTTON_CLASS}
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadAll}
              disabled={actionDisabled}
              className={PRIMARY_BUTTON_CLASS}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download all (.md)
            </button>
            <button
              type="button"
              onClick={handleCopyAll}
              disabled={actionDisabled}
              className={SECONDARY_BUTTON_CLASS}
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy all
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 border-t border-border/70 pt-4 lg:grid-cols-[auto_1fr] lg:items-start lg:gap-6">
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 self-start text-xs font-semibold text-foreground">
            <input
              type="checkbox"
              checked={includeBookmarked}
              onChange={(event) => setIncludeBookmarked(event.target.checked)}
              className="h-4 w-4 rounded border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              style={{ accentColor: "hsl(var(--foreground))" }}
            />
            Include bookmarked topics
          </label>

          <form id="revision-adder" onSubmit={handleAddTopic} className="min-w-0 space-y-2">
            <label
              htmlFor="revision-add-topic"
              className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
            >
              <Plus className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              Add a topic
            </label>
            <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]">
              <div className="relative min-w-0">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={topicQuery}
                  onChange={(event) => setTopicQuery(event.target.value)}
                  placeholder="Filter topics…"
                  aria-label="Filter topics to add"
                  className="min-h-10 w-full min-w-0 rounded-lg border border-border bg-background pl-8 pr-3 py-2 text-xs text-foreground placeholder:text-muted-foreground/70 focus-ring"
                />
              </div>
              <select
                id="revision-add-topic"
                value={selectValue}
                onChange={(event) => setSelectedSlug(event.target.value)}
                aria-label="Topic to add"
                className="min-h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground focus-ring"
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
                className={`${PRIMARY_BUTTON_CLASS} w-full sm:w-auto`}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add sheet
              </button>
            </div>
            <p className="text-[10px] leading-relaxed text-muted-foreground">
              {sheets.length >= MAX_REVISION_SHEETS
                ? `Sheet limit reached (${MAX_REVISION_SHEETS}). Remove a sheet to add another.`
                : `Pick any active topic to build an instant sheet. Up to ${MAX_REVISION_SHEETS} sheets total.`}
            </p>
          </form>
        </div>
      </section>

      {showStarterCallout && (
        <section
          aria-labelledby="revision-starter-heading"
          className="revision-print-hidden relative overflow-hidden rounded-2xl border border-dashed border-border bg-card p-5 sm:p-6 print:hidden"
          data-print-hidden="true"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/60 text-foreground"
                aria-hidden="true"
              >
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h2
                  id="revision-starter-heading"
                  className="text-base font-bold leading-snug text-foreground"
                >
                  Starting from a curated set
                </h2>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  No eligible progress yet, so these starter sheets cover high-yield
                  fundamentals. Visit topics, bookmark lessons, write notes, or rate your
                  recall to personalize the set automatically.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 lg:shrink-0">
              <Link href="/topics" className={PRIMARY_BUTTON_CLASS}>
                Browse topics
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link href="/mastery" className={SECONDARY_BUTTON_CLASS}>
                Open mastery
              </Link>
            </div>
          </div>
        </section>
      )}

      {sheets.length > 0 ? (
        <div className="space-y-5 md:space-y-6">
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
          className="glass-card rounded-2xl border border-dashed border-border p-8 text-center"
        >
          <span
            className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-secondary/50 text-muted-foreground"
            aria-hidden="true"
          >
            <FileText className="h-6 w-6" />
          </span>
          <h2
            id="revision-empty-heading"
            className="mt-4 text-lg font-bold text-foreground"
          >
            No revision sheets on display
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            You removed every suggested sheet. Restore the suggestions, or add any active
            topic with the adder above.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={handleRestore}
              className={PRIMARY_BUTTON_CLASS}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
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
              className={SECONDARY_BUTTON_CLASS}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add a topic
            </a>
            <Link
              href="/topics"
              className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-semibold text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-ring"
            >
              Browse topics
            </Link>
          </div>
        </section>
      )}

      <p className="text-[11px] leading-relaxed text-muted-foreground print:hidden">
        Sheets are built from progress stored only in this browser (mastery reviews,
        bookmarks, completions, visits, and notes). Confidence ratings update your
        spaced-repetition schedule immediately and sync across open tabs.
      </p>
    </div>
  );
}

function RevisionSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4 md:space-y-5">
      <span className="sr-only">Loading your personalized revision sheets…</span>
      <div
        className="glass-card h-36 animate-pulse rounded-2xl border border-border bg-card motion-reduce:animate-none"
        aria-hidden="true"
      />
      {[0, 1].map((item) => (
        <div
          key={item}
          className="glass-card h-80 animate-pulse rounded-2xl border border-border bg-card motion-reduce:animate-none"
          aria-hidden="true"
        />
      ))}
    </div>
  );
}
