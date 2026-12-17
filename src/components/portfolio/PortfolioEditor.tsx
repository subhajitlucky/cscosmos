"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  BadgeCheck,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  History,
  Link2,
  Loader2,
  Plus,
  QrCode,
  RefreshCw,
  ServerOff,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  BIO_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  HANDLE_MAX_LENGTH,
  HEADLINE_MAX_LENGTH,
  MAX_FEATURED_CERTIFICATES,
  MAX_REPORT_LINKS,
  MAX_REPORT_SHARE_URL_LENGTH,
  NOTES_SNIPPET_MAX_LENGTH,
  REPORT_LINK_DATE_MAX_LENGTH,
  REPORT_LINK_SCORE_MAX_LENGTH,
  REPORT_LINK_TITLE_MAX_LENGTH,
  REPORT_LINK_TRACK_MAX_LENGTH,
  buildBadgeAssertionPath,
  normalizeHandle,
  validateBio,
  validateDisplayName,
  validateHandle,
  validateHeadline,
  validateNotesSnippet,
  validatePortfolioInput,
  validateReportLinks,
  type NormalizedCertificate,
  type PortfolioReportLink,
  type PortfolioSettings,
} from "@/lib/portfolio";
import {
  HISTORY_STORAGE_KEY,
  buildReportPath,
  encodeReport,
  getRoundLabel,
  getTrack,
  parseHistory,
} from "@/lib/interview-studio";
import {
  NOTES_STORAGE_KEY,
  deriveNoteEntries,
  formatNoteSnippet,
  parseNotes,
  type TopicNoteEntry,
} from "@/lib/notes";
import {
  copyTextToClipboard,
  describeReportLinkUrl,
  downloadPortfolioQrSvg,
  formatIsoDate,
} from "./share-utils";

interface PortfolioApiPayload {
  ok?: boolean;
  error?: string;
  portfolio?: PortfolioSettings | null;
  published?: boolean;
  publicUrl?: string | null;
  publicPath?: string | null;
  origin?: string;
  certificates?: NormalizedCertificate[];
  updatedAt?: string | null;
}

interface HistoryItem {
  id: string;
  title: string;
  url: string;
  score?: string;
  track?: string;
  date?: string;
}

interface FieldTouched {
  handle: boolean;
  displayName: boolean;
  headline: boolean;
  bio: boolean;
  notes: boolean;
}

function reportDateStamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function buildExcerpt(text: string, maxChars: number): string {
  const normalized = text.replace(/\r\n?/g, "\n").trim();
  if (maxChars <= 0) return "";
  if (normalized.length <= maxChars) return normalized;
  if (maxChars === 1) return "…";
  return `${normalized.slice(0, maxChars - 1).trimEnd()}…`;
}

const INITIAL_TOUCHED: FieldTouched = {
  handle: false,
  displayName: false,
  headline: false,
  bio: false,
  notes: false,
};

export function PortfolioEditor() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{
    message: string;
    unavailable: boolean;
  } | null>(null);
  const [loadNonce, setLoadNonce] = useState(0);

  const [origin, setOrigin] = useState("");
  const [availableCertificates, setAvailableCertificates] = useState<NormalizedCertificate[]>([]);
  const [saved, setSaved] = useState<PortfolioSettings | null>(null);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);

  const [handle, setHandle] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [showMastery, setShowMastery] = useState(true);
  const [showCertificates, setShowCertificates] = useState(true);
  const [showReports, setShowReports] = useState(true);
  const [showNotes, setShowNotes] = useState(false);
  const [featuredIds, setFeaturedIds] = useState<string[]>([]);
  const [reportLinks, setReportLinks] = useState<PortfolioReportLink[]>([]);
  const [notesSnippet, setNotesSnippet] = useState("");

  const [touched, setTouched] = useState<FieldTouched>(INITIAL_TOUCHED);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmingUnpublish, setConfirmingUnpublish] = useState(false);
  const [formError, setFormError] = useState("");
  const [handleServerError, setHandleServerError] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const [actionStatus, setActionStatus] = useState("");

  const [manualTitle, setManualTitle] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [manualScore, setManualScore] = useState("");
  const [manualTrack, setManualTrack] = useState("");
  const [manualDate, setManualDate] = useState("");
  const [manualError, setManualError] = useState("");

  const [storageReady, setStorageReady] = useState(false);
  const [localNotes, setLocalNotes] = useState<TopicNoteEntry[]>([]);
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [notesPickerOpen, setNotesPickerOpen] = useState(false);
  const [notesPickerMessage, setNotesPickerMessage] = useState("");

  const unpublishTriggerRef = useRef<HTMLButtonElement | null>(null);
  const unpublishConfirmRef = useRef<HTMLButtonElement | null>(null);

  /* ------------------------------- Load data ------------------------------ */

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    (async () => {
      try {
        const response = await fetch("/api/portfolio", { cache: "no-store" });
        const payload = (await response.json().catch(() => null)) as PortfolioApiPayload | null;
        if (cancelled) return;
        if (!response.ok || !payload?.ok) {
          setLoadError({
            message: payload?.error || "Could not load your portfolio settings. Try again.",
            unavailable: response.status === 503,
          });
          return;
        }

        const certificates = Array.isArray(payload.certificates) ? payload.certificates : [];
        setAvailableCertificates(certificates);
        const nextOrigin = (
          payload.origin || (typeof window !== "undefined" ? window.location.origin : "")
        ).replace(/\/+$/, "");
        setOrigin(nextOrigin);

        if (payload.portfolio) {
          const loaded = payload.portfolio;
          setHandle(loaded.handle);
          setDisplayName(loaded.displayName);
          setHeadline(loaded.headline ?? "");
          setBio(loaded.bio ?? "");
          setShowMastery(loaded.showMastery);
          setShowCertificates(loaded.showCertificates);
          setShowReports(loaded.showReports);
          setShowNotes(loaded.showNotes);
          setFeaturedIds(loaded.featuredCertificateIds);
          setReportLinks(loaded.reportLinks);
          setNotesSnippet(loaded.notesSnippet ?? "");
          setSaved(loaded);
          setSavedUrl(payload.publicUrl || `${nextOrigin}/u/${loaded.handle}`);
        } else {
          setHandle("");
          setDisplayName("");
          setHeadline("");
          setBio("");
          setShowMastery(true);
          setShowCertificates(true);
          setShowReports(true);
          setShowNotes(false);
          setFeaturedIds(certificates.slice(0, MAX_FEATURED_CERTIFICATES).map((cert) => cert.id));
          setReportLinks([]);
          setNotesSnippet("");
          setSaved(null);
          setSavedUrl(null);
        }
      } catch {
        if (!cancelled) {
          setLoadError({
            message: "Network error. Could not load your portfolio settings.",
            unavailable: false,
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loadNonce]);

  /* --------------------- Local-only notes & report history ---------------- */

  useEffect(() => {
    try {
      const rawNotes = window.localStorage.getItem(NOTES_STORAGE_KEY);
      const parsedNotes = parseNotes(rawNotes);
      setLocalNotes(deriveNoteEntries(parsedNotes));
    } catch {
      setLocalNotes([]);
    }

    try {
      const rawHistory = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      const reports = parseHistory(rawHistory);
      const items: HistoryItem[] = [];
      for (const report of reports) {
        try {
          const token = encodeReport(report);
          const track = getTrack(report.trackId);
          items.push({
            id: report.id,
            title: `${track.name} · ${getRoundLabel(report.round)}`,
            url: buildReportPath(token),
            score: `${report.overall}/100`,
            track: track.name,
            date: reportDateStamp(report.createdAt),
          });
        } catch {
          // Skip entries that cannot be encoded into a share link.
        }
      }
      setHistoryItems(items);
    } catch {
      setHistoryItems([]);
    }

    setStorageReady(true);
  }, []);

  useEffect(() => {
    if (confirmingUnpublish) unpublishConfirmRef.current?.focus();
  }, [confirmingUnpublish]);

  /* ------------------------------ Derived state ---------------------------- */

  const normalizedHandle = useMemo(() => normalizeHandle(handle), [handle]);
  const handleValidation = useMemo(() => validateHandle(handle), [handle]);
  const displayNameValidation = useMemo(() => validateDisplayName(displayName), [displayName]);
  const headlineValidation = useMemo(() => validateHeadline(headline), [headline]);
  const bioValidation = useMemo(() => validateBio(bio), [bio]);
  const notesValidation = useMemo(() => validateNotesSnippet(notesSnippet), [notesSnippet]);

  const livePreviewUrl = `${origin}/u/${normalizedHandle || "your-handle"}`;
  const savedPath = saved ? `/u/${saved.handle}` : null;
  const badgePreviewPath =
    saved && saved.showCertificates && saved.featuredCertificateIds.length > 0
      ? buildBadgeAssertionPath(saved.handle, saved.featuredCertificateIds[0])
      : null;

  const handleErrorText =
    handleServerError ||
    ((touched.handle || attemptedSubmit) && !handleValidation.ok ? handleValidation.error : "");
  const displayNameErrorText =
    (touched.displayName || attemptedSubmit) && !displayNameValidation.ok
      ? displayNameValidation.error
      : "";
  const headlineErrorText =
    (touched.headline || attemptedSubmit) && !headlineValidation.ok
      ? headlineValidation.error
      : "";
  const bioErrorText =
    (touched.bio || attemptedSubmit) && !bioValidation.ok ? bioValidation.error : "";
  const notesErrorText =
    (touched.notes || attemptedSubmit) && !notesValidation.ok ? notesValidation.error : "";

  const selectedCertificates = useMemo(
    () =>
      featuredIds
        .map((id) => availableCertificates.find((cert) => cert.id === id))
        .filter((cert): cert is NormalizedCertificate => Boolean(cert)),
    [featuredIds, availableCertificates]
  );

  /* -------------------------------- Handlers ------------------------------- */

  const clearErrors = () => {
    if (formError) setFormError("");
  };

  const onHandleChange = (value: string) => {
    setHandle(value);
    setHandleServerError("");
    clearErrors();
  };

  const toggleFeatured = (certId: string) => {
    setFeaturedIds((previous) => {
      if (previous.includes(certId)) return previous.filter((id) => id !== certId);
      if (previous.length >= MAX_FEATURED_CERTIFICATES) return previous;
      return [...previous, certId];
    });
    clearErrors();
  };

  const moveFeatured = (certId: string, direction: -1 | 1) => {
    setFeaturedIds((previous) => {
      const index = previous.indexOf(certId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= previous.length) return previous;
      const next = [...previous];
      const current = next[index];
      next[index] = next[target];
      next[target] = current;
      return next;
    });
  };

  const addLinkFromFields = (
    title: string,
    url: string,
    score: string,
    track: string,
    date: string
  ): boolean => {
    if (reportLinks.length >= MAX_REPORT_LINKS) {
      setManualError(
        `You can add up to ${MAX_REPORT_LINKS} report links. Remove one before adding another.`
      );
      return false;
    }
    const candidate: PortfolioReportLink = { title, url };
    if (score.trim()) candidate.score = score;
    if (track.trim()) candidate.track = track;
    if (date.trim()) candidate.date = date;
    const result = validateReportLinks([...reportLinks, candidate]);
    if (!result.ok) {
      setManualError(result.error);
      return false;
    }
    setReportLinks(result.value);
    setManualError("");
    return true;
  };

  const addHistoryItem = (item: HistoryItem) => {
    if (reportLinks.some((link) => link.url === item.url)) return;
    addLinkFromFields(
      item.title,
      item.url,
      item.score ?? "",
      item.track ?? "",
      item.date ?? ""
    );
  };

  const addManualLink = () => {
    const added = addLinkFromFields(manualTitle, manualUrl, manualScore, manualTrack, manualDate);
    if (!added) return;
    setManualTitle("");
    setManualUrl("");
    setManualScore("");
    setManualTrack("");
    setManualDate("");
  };

  const handleManualKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addManualLink();
    }
  };

  const removeReportLink = (index: number) => {
    setReportLinks((previous) => previous.filter((_, itemIndex) => itemIndex !== index));
    setManualError("");
  };

  const insertNoteExcerpt = (entry: TopicNoteEntry) => {
    const current = notesSnippet;
    const separator = current.trim().length > 0 ? "\n\n" : "";
    const remaining = NOTES_SNIPPET_MAX_LENGTH - current.length - separator.length;
    if (remaining < 20) {
      setNotesPickerMessage("Your excerpt is nearly full. Shorten it before inserting more.");
      return;
    }
    const excerpt = buildExcerpt(entry.text, Math.min(400, remaining));
    if (!excerpt) {
      setNotesPickerMessage("That note is empty.");
      return;
    }
    setNotesSnippet(`${current}${separator}${excerpt}`.slice(0, NOTES_SNIPPET_MAX_LENGTH));
    setNotesPickerMessage(`Inserted an excerpt from “${entry.title}”.`);
    clearErrors();
  };

  const applySavedSettings = (settings: PortfolioSettings) => {
    setHandle(settings.handle);
    setDisplayName(settings.displayName);
    setHeadline(settings.headline ?? "");
    setBio(settings.bio ?? "");
    setShowMastery(settings.showMastery);
    setShowCertificates(settings.showCertificates);
    setShowReports(settings.showReports);
    setShowNotes(settings.showNotes);
    setFeaturedIds(settings.featuredCertificateIds);
    setReportLinks(settings.reportLinks);
    setNotesSnippet(settings.notesSnippet ?? "");
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || loading) return;
    setAttemptedSubmit(true);
    setFormError("");
    setHandleServerError("");
    setSaveStatus("");

    const validated = validatePortfolioInput({
      handle,
      displayName,
      headline,
      bio,
      showMastery,
      showCertificates,
      showReports,
      showNotes,
      featuredCertificateIds: featuredIds,
      reportLinks,
      notesSnippet,
    });
    if (!validated.ok) {
      setFormError(validated.error);
      return;
    }

    setSaving(true);
    const wasPublished = saved !== null;
    try {
      const response = await fetch("/api/portfolio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated.value),
      });
      const payload = (await response.json().catch(() => null)) as PortfolioApiPayload | null;
      if (!response.ok || !payload?.ok || !payload.portfolio) {
        const message = payload?.error || "Could not save your portfolio. Try again.";
        if (response.status === 409) setHandleServerError(message);
        setFormError(message);
        return;
      }

      const savedSettings = payload.portfolio;
      applySavedSettings(savedSettings);
      setSaved(savedSettings);
      const nextOrigin = (
        payload.origin || origin || (typeof window !== "undefined" ? window.location.origin : "")
      ).replace(/\/+$/, "");
      if (nextOrigin) setOrigin(nextOrigin);
      const url = payload.publicUrl || `${nextOrigin}/u/${savedSettings.handle}`;
      setSavedUrl(url);
      setAttemptedSubmit(false);
      setTouched(INITIAL_TOUCHED);
      setSaveStatus(
        wasPublished
          ? `Portfolio updated. It is live at ${url}.`
          : `Portfolio published! Your public link is live at ${url}.`
      );
    } catch {
      setFormError("Network error. Could not save your portfolio. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const cancelUnpublish = () => {
    setConfirmingUnpublish(false);
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => unpublishTriggerRef.current?.focus());
    }
  };

  const handleUnpublish = async () => {
    if (deleting) return;
    setDeleting(true);
    setFormError("");
    setSaveStatus("");
    try {
      const response = await fetch("/api/portfolio", { method: "DELETE" });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (!response.ok || !payload?.ok) {
        setFormError(payload?.error || "Could not unpublish your portfolio. Try again.");
        return;
      }
      setSaved(null);
      setSavedUrl(null);
      setConfirmingUnpublish(false);
      setActionStatus("");
      setSaveStatus("Portfolio unpublished. Your public link is no longer active.");
    } catch {
      setFormError("Network error. Could not unpublish your portfolio. Try again.");
    } finally {
      setDeleting(false);
    }
  };

  const copySavedLink = async () => {
    if (!savedUrl) return;
    setActionStatus("");
    const succeeded = await copyTextToClipboard(savedUrl);
    setActionStatus(
      succeeded
        ? "Public portfolio link copied to clipboard."
        : "Could not copy the link. Copy the URL shown above."
    );
  };

  const downloadQr = () => {
    if (!saved || !savedUrl) return;
    setActionStatus("");
    const succeeded = downloadPortfolioQrSvg({
      publicUrl: savedUrl,
      handle: saved.handle,
      displayName: saved.displayName,
    });
    setActionStatus(
      succeeded
        ? "QR code SVG downloaded."
        : "Could not generate the QR code. Try again."
    );
  };

  /* --------------------------------- Render -------------------------------- */

  if (loading) {
    return (
      <div
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
        role="status"
        aria-live="polite"
      >
        <div className="min-w-0 space-y-4">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-40 animate-pulse rounded-2xl border border-border bg-card/60 motion-reduce:animate-none"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl border border-border bg-card/60 motion-reduce:animate-none lg:sticky lg:top-24" />
        <span className="sr-only">Loading your portfolio…</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <section
        role="alert"
        className="glass-card relative min-w-0 overflow-hidden rounded-2xl p-6 md:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
        />
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300">
          {loadError.unavailable ? (
            <ServerOff className="h-5 w-5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
        <h2 className="mt-4 break-words text-2xl font-black tracking-tight text-foreground md:text-3xl">
          {loadError.unavailable
            ? "Portfolio editor is temporarily unavailable"
            : "Could not load your portfolio"}
        </h2>
        <p className="mt-2 max-w-2xl break-words text-sm leading-relaxed text-muted-foreground">
          {loadError.message}
        </p>
        {loadError.unavailable ? (
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">
            Your local learning progress and notes are still saved on this device.
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLoadNonce((value) => value + 1)}
            className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </button>
          <Link
            href="/progress"
            className="focus-ring inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50"
          >
            Open progress
          </Link>
          <Link
            href="/login"
            className="focus-ring inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50"
          >
            Sign in
          </Link>
        </div>
      </section>
    );
  }

  const sectionClass = "glass-card min-w-0 space-y-4 rounded-2xl p-5 sm:p-6";
  const sectionHeadingClass = "text-lg font-bold tracking-tight text-foreground";
  const sectionIconClass =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/40 text-foreground";
  const labelClass = "text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground";
  const inputClass =
    "mt-2 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-[invalid=true]:border-red-500/60";
  const textareaClass =
    "mt-2 w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-[invalid=true]:border-red-500/60";
  const helperClass = "mt-1.5 text-xs leading-relaxed text-muted-foreground";
  const errorClass = "mt-1.5 text-xs font-medium text-red-700 dark:text-red-300";
  const secondaryButtonClass =
    "focus-ring inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-45";

  const visibilityOptions: Array<{
    id: string;
    label: string;
    description: string;
    checked: boolean;
    onChange: (value: boolean) => void;
  }> = [
    {
      id: "visibility-mastery",
      label: "Learning snapshot",
      description: "Completed topics, domain coverage, and your top topics.",
      checked: showMastery,
      onChange: setShowMastery,
    },
    {
      id: "visibility-certificates",
      label: "Verified credentials",
      description: "Your featured completion and assessment certificates, with verify links.",
      checked: showCertificates,
      onChange: setShowCertificates,
    },
    {
      id: "visibility-reports",
      label: "Mock interview reports",
      description: "Self-reported practice links (clearly labelled as self-reported).",
      checked: showReports,
      onChange: setShowReports,
    },
    {
      id: "visibility-notes",
      label: "Notes excerpt",
      description: "A short plain-text excerpt from your topic notes.",
      checked: showNotes,
      onChange: setShowNotes,
    },
  ];

  const featuredAtLimit = featuredIds.length >= MAX_FEATURED_CERTIFICATES;
  const reportsAtLimit = reportLinks.length >= MAX_REPORT_LINKS;
  const insertableNotes = localNotes.slice(0, 24);

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <form
        id="portfolio-form"
        onSubmit={handleSave}
        noValidate
        className="min-w-0 space-y-6"
      >
        {/* Identity */}
        <section aria-labelledby="identity-heading" className={sectionClass}>
          <div className="flex items-start gap-3">
            <span className={sectionIconClass}>
              <User className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="identity-heading" className={sectionHeadingClass}>
                Identity
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Your handle sets your public URL. Headline and bio appear at the top of your
                portfolio.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 sm:col-span-2">
              <label htmlFor="portfolio-handle" className={labelClass}>
                Handle
              </label>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-muted-foreground"
                >
                  @
                </span>
                <input
                  id="portfolio-handle"
                  name="handle"
                  type="text"
                  value={handle}
                  onChange={(event) => onHandleChange(event.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, handle: true }))}
                  maxLength={HANDLE_MAX_LENGTH}
                  placeholder="ada-lovelace"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-invalid={Boolean(handleErrorText)}
                  aria-describedby="portfolio-handle-help portfolio-handle-error"
                  className={`${inputClass} pl-7 font-mono`}
                />
              </div>
              <p id="portfolio-handle-help" className={helperClass}>
                3–30 lowercase letters, numbers, or hyphens. Cannot start or end with a hyphen.
                Reserved site routes are unavailable.
              </p>
              <p className="mt-1.5 break-all font-mono text-[11px] leading-relaxed text-muted-foreground">
                Public URL preview:{" "}
                <span className="text-foreground">{livePreviewUrl}</span>
              </p>
              {handleErrorText ? (
                <p id="portfolio-handle-error" className={errorClass}>
                  {handleErrorText}
                </p>
              ) : (
                <span id="portfolio-handle-error" className="sr-only" />
              )}
            </div>

            <div className="min-w-0 sm:col-span-2">
              <label htmlFor="portfolio-display-name" className={labelClass}>
                Display name
              </label>
              <input
                id="portfolio-display-name"
                name="displayName"
                type="text"
                value={displayName}
                onChange={(event) => {
                  setDisplayName(event.target.value);
                  clearErrors();
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, displayName: true }))}
                maxLength={DISPLAY_NAME_MAX_LENGTH}
                placeholder="Ada Lovelace"
                autoComplete="name"
                aria-invalid={Boolean(displayNameErrorText)}
                aria-describedby="portfolio-display-name-error"
                className={inputClass}
              />
              {displayNameErrorText ? (
                <p id="portfolio-display-name-error" className={errorClass}>
                  {displayNameErrorText}
                </p>
              ) : (
                <span id="portfolio-display-name-error" className="sr-only" />
              )}
            </div>

            <div className="min-w-0 sm:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="portfolio-headline" className={labelClass}>
                  Headline <span className="normal-case tracking-normal">(optional)</span>
                </label>
                <span className="text-[10px] tabular-nums text-muted-foreground">
                  {headline.length}/{HEADLINE_MAX_LENGTH}
                </span>
              </div>
              <input
                id="portfolio-headline"
                name="headline"
                type="text"
                value={headline}
                onChange={(event) => {
                  setHeadline(event.target.value);
                  clearErrors();
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, headline: true }))}
                maxLength={HEADLINE_MAX_LENGTH}
                placeholder="Systems & algorithms explorer"
                aria-invalid={Boolean(headlineErrorText)}
                aria-describedby="portfolio-headline-error"
                className={inputClass}
              />
              {headlineErrorText ? (
                <p id="portfolio-headline-error" className={errorClass}>
                  {headlineErrorText}
                </p>
              ) : (
                <span id="portfolio-headline-error" className="sr-only" />
              )}
            </div>

            <div className="min-w-0 sm:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="portfolio-bio" className={labelClass}>
                  Bio <span className="normal-case tracking-normal">(optional)</span>
                </label>
                <span className="text-[10px] tabular-nums text-muted-foreground">
                  {bio.length}/{BIO_MAX_LENGTH}
                </span>
              </div>
              <textarea
                id="portfolio-bio"
                name="bio"
                rows={4}
                value={bio}
                onChange={(event) => {
                  setBio(event.target.value);
                  clearErrors();
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, bio: true }))}
                maxLength={BIO_MAX_LENGTH}
                placeholder="What are you learning, building, or exploring?"
                aria-invalid={Boolean(bioErrorText)}
                aria-describedby="portfolio-bio-error"
                className={textareaClass}
              />
              {bioErrorText ? (
                <p id="portfolio-bio-error" className={errorClass}>
                  {bioErrorText}
                </p>
              ) : (
                <span id="portfolio-bio-error" className="sr-only" />
              )}
            </div>
          </div>
        </section>

        {/* Visibility */}
        <section aria-labelledby="visibility-heading" className={sectionClass}>
          <div>
            <h2 id="visibility-heading" className={sectionHeadingClass}>
              What appears publicly
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Turn sections on or off. Your email and private account details are never shown.
            </p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {visibilityOptions.map((option) => (
              <label
                key={option.id}
                htmlFor={option.id}
                className="flex min-w-0 cursor-pointer items-start justify-between gap-3 rounded-xl border border-border bg-background/60 p-3.5 transition-colors hover:bg-secondary/30"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    {option.label}
                  </span>
                  <span
                    id={`${option.id}-desc`}
                    className="mt-0.5 block text-xs leading-relaxed text-muted-foreground"
                  >
                    {option.description}
                  </span>
                </span>
                <span className="relative mt-0.5 inline-flex shrink-0">
                  <input
                    id={option.id}
                    type="checkbox"
                    role="switch"
                    checked={option.checked}
                    onChange={(event) => {
                      option.onChange(event.target.checked);
                      clearErrors();
                    }}
                    aria-describedby={`${option.id}-desc`}
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="relative block h-6 w-11 rounded-full border border-border bg-secondary transition-colors after:absolute after:left-[3px] after:top-[3px] after:h-4 after:w-4 after:rounded-full after:bg-background after:shadow-sm after:transition-transform after:content-[''] peer-checked:border-emerald-500/50 peer-checked:bg-emerald-500 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
                  />
                </span>
              </label>
            ))}
          </div>
        </section>

        {/* Featured certificates */}
        <section aria-labelledby="certificates-heading" className={sectionClass}>
          <div className="flex items-start gap-3">
            <span className={sectionIconClass}>
              <Award className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="certificates-heading" className={sectionHeadingClass}>
                  Featured credentials
                </h2>
                <span className="inline-flex rounded-full border border-border bg-secondary/40 px-2 py-0.5 font-mono text-[10px] tabular-nums text-muted-foreground">
                  {featuredIds.length} / {MAX_FEATURED_CERTIFICATES}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Pick up to {MAX_FEATURED_CERTIFICATES} certificates and order how they appear on
                your public page. Only featured certificates are shown or exposed as badge
                assertions.
              </p>
            </div>
          </div>

          {!showCertificates ? (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
              Verified credentials are currently hidden. Turn on “Verified credentials” above to
              show your featured certificates.
            </p>
          ) : null}

          {availableCertificates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-background/40 p-5">
              <p className="text-sm font-semibold text-foreground">No certificates yet</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Complete 10 topics from your progress page, or pass a timed assessment, to earn a
                verified certificate you can feature here.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href="/progress" className={secondaryButtonClass}>
                  Open progress
                </Link>
                <Link href="/assessments" className={secondaryButtonClass}>
                  Browse assessments
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {selectedCertificates.length > 0 ? (
                <div className="rounded-xl border border-border bg-secondary/20 p-3">
                  <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                    Featured order
                  </p>
                  <ol className="mt-2 space-y-1.5">
                    {featuredIds.map((id, index) => {
                      const cert = availableCertificates.find((item) => item.id === id);
                      if (!cert) return null;
                      return (
                        <li
                          key={id}
                          className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg border border-border bg-background/80 px-2.5 py-2 text-xs"
                        >
                          <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                            {index + 1}.
                          </span>
                          <span className="min-w-0 flex-1 break-words font-medium text-foreground">
                            {cert.title}
                          </span>
                          <span className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveFeatured(id, -1)}
                              disabled={index === 0}
                              aria-label={`Move ${cert.title} up`}
                              title="Move up"
                              className="focus-ring inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background text-foreground transition-colors hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveFeatured(id, 1)}
                              disabled={index === featuredIds.length - 1}
                              aria-label={`Move ${cert.title} down`}
                              title="Move down"
                              className="focus-ring inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background text-foreground transition-colors hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFeatured(id)}
                              aria-label={`Remove ${cert.title} from featured`}
                              title="Remove"
                              className="focus-ring inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background text-foreground transition-colors hover:bg-secondary/60"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ) : null}

              <ul className="space-y-2">
                {availableCertificates.map((cert) => {
                  const selected = featuredIds.includes(cert.id);
                  const disabled = !selected && featuredAtLimit;
                  const inputId = `featured-cert-${cert.id}`;
                  return (
                    <li key={cert.id} className="min-w-0">
                      <label
                        htmlFor={inputId}
                        className={`flex min-w-0 items-start gap-3 rounded-xl border p-3 transition-colors ${
                          selected
                            ? "border-emerald-500/40 bg-emerald-500/[0.06]"
                            : "border-border bg-background/60 hover:bg-secondary/30"
                        } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                      >
                        <input
                          id={inputId}
                          type="checkbox"
                          checked={selected}
                          disabled={disabled}
                          onChange={() => toggleFeatured(cert.id)}
                          aria-describedby="featured-cert-limit"
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="break-words text-sm font-semibold text-foreground">
                              {cert.title}
                            </span>
                            <span className="inline-flex rounded-full border border-border bg-secondary/50 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                              {cert.certificateType === "assessment" ? "Assessment" : "Completion"}
                            </span>
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                            <span>Issued {formatIsoDate(cert.issuedAt)}</span>
                            {cert.certificateType === "assessment" ? (
                              <span className="font-medium text-emerald-700 dark:text-emerald-300">
                                {cert.score !== null && cert.maxScore !== null
                                  ? `Score ${cert.score} / ${cert.maxScore}${
                                      cert.scorePercent !== null ? ` (${cert.scorePercent}%)` : ""
                                    }`
                                  : "Passed assessment"}
                              </span>
                            ) : (
                              <span>{cert.completedCount} topics completed</span>
                            )}
                            <span className="break-all font-mono text-[10px] text-muted-foreground/80">
                              {cert.id}
                            </span>
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <p id="featured-cert-limit" className={helperClass}>
                {featuredAtLimit
                  ? `You've selected the maximum of ${MAX_FEATURED_CERTIFICATES} featured certificates. Remove one to pick another.`
                  : "Featured certificates appear in the order shown above on your public page."}
              </p>
            </div>
          )}
        </section>

        {/* Report links */}
        <section aria-labelledby="reports-heading" className={sectionClass}>
          <div className="flex items-start gap-3">
            <span className={sectionIconClass}>
              <History className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="reports-heading" className={sectionHeadingClass}>
                  Mock interview reports
                </h2>
                <span className="inline-flex rounded-full border border-border bg-secondary/40 px-2 py-0.5 font-mono text-[10px] tabular-nums text-muted-foreground">
                  {reportLinks.length} / {MAX_REPORT_LINKS}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Add up to {MAX_REPORT_LINKS} self-reported practice links. These are clearly
                labelled as self-reported and are never treated as verified credentials.
              </p>
            </div>
          </div>

          {!showReports ? (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
              Mock interview reports are currently hidden on your public page.
            </p>
          ) : null}

          {/* Local history */}
          <div className="rounded-xl border border-border bg-secondary/20 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                From this device&apos;s Mock Interview Studio history
              </p>
              <Link
                href="/mock-interview/studio"
                className="focus-ring inline-flex items-center gap-1 rounded text-[11px] font-semibold text-foreground underline decoration-border underline-offset-4 hover:text-primary"
              >
                Open studio
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Read from this browser only. Adding a report turns it into a shareable link; scores
              are self-assessed practice.
            </p>
            {!storageReady ? (
              <p className="mt-3 text-xs text-muted-foreground" role="status">
                Checking this browser for saved mock interviews…
              </p>
            ) : historyItems.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                No saved Mock Interview Studio sessions found in this browser yet. Finish a mock
                session and save it to history, or paste a report link manually below.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {historyItems.map((item) => {
                  const added = reportLinks.some((link) => link.url === item.url);
                  const disabled = added || reportsAtLimit;
                  return (
                    <li
                      key={item.id}
                      className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg border border-border bg-background/80 px-3 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-xs font-semibold text-foreground">
                          {item.title}
                        </p>
                        <p className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                          {item.date ? <span>{formatIsoDate(item.date)}</span> : null}
                          {item.score ? <span>Self-score {item.score}</span> : null}
                          {item.track ? <span>{item.track}</span> : null}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addHistoryItem(item)}
                        disabled={disabled}
                        title={
                          added
                            ? "Already added"
                            : reportsAtLimit
                              ? "Remove a report link first"
                              : "Add this report link"
                        }
                        className={secondaryButtonClass}
                      >
                        {added ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {added ? "Added" : "Add"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Selected report links */}
          <div className="space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
              Report links to publish
            </p>
            {reportLinks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-background/40 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
                No report links added yet. Add one from your local history above or paste a URL
                below.
              </p>
            ) : (
              <ol className="space-y-2">
                {reportLinks.map((link, index) => (
                  <li
                    key={`${link.url.slice(0, 96)}-${index}`}
                    className="flex min-w-0 items-start gap-2.5 rounded-xl border border-border bg-background/70 p-3"
                  >
                    <span className="mt-0.5 font-mono text-[10px] tabular-nums text-muted-foreground">
                      {index + 1}.
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="break-words text-sm font-semibold text-foreground">
                        {link.title}
                      </p>
                      {link.score || link.track || link.date ? (
                        <p className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                          {link.score ? <span>Score {link.score}</span> : null}
                          {link.track ? <span>{link.track}</span> : null}
                          {link.date ? <span>{link.date}</span> : null}
                        </p>
                      ) : null}
                      <p className="break-all font-mono text-[10px] leading-relaxed text-muted-foreground">
                        {link.url.startsWith("/")
                          ? describeReportLinkUrl(link.url)
                          : link.url}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeReportLink(index)}
                      aria-label={`Remove report link ${link.title}`}
                      title="Remove report link"
                      className="focus-ring inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Manual link add */}
          <div className="rounded-xl border border-border bg-background/50 p-3.5">
            <p className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              Add a report link manually
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)]">
              <div className="min-w-0">
                <label htmlFor="report-link-title" className={labelClass}>
                  Title
                </label>
                <input
                  id="report-link-title"
                  type="text"
                  value={manualTitle}
                  onChange={(event) => {
                    setManualTitle(event.target.value);
                    setManualError("");
                  }}
                  onKeyDown={handleManualKeyDown}
                  maxLength={REPORT_LINK_TITLE_MAX_LENGTH}
                  placeholder="Backend mock interview — system design"
                  className={`${inputClass} h-9`}
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="report-link-url" className={labelClass}>
                  Report URL
                </label>
                <textarea
                  id="report-link-url"
                  rows={2}
                  value={manualUrl}
                  onChange={(event) => {
                    setManualUrl(event.target.value);
                    setManualError("");
                  }}
                  maxLength={MAX_REPORT_SHARE_URL_LENGTH}
                  placeholder="https://… or /mock-interview/studio/report#r=…"
                  spellCheck={false}
                  className={`${textareaClass} font-mono text-xs`}
                />
                <p className={helperClass}>
                  Only CSCosmos Mock Interview Studio share links
                  (/mock-interview/studio/report#r=…) or https:// URLs are accepted.
                </p>
              </div>
              <details className="group rounded-lg border border-border bg-background/60 px-3 py-2">
                <summary className="focus-ring cursor-pointer list-none text-[11px] font-semibold text-foreground">
                  Optional score, track, and date
                </summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <div className="min-w-0">
                    <label htmlFor="report-link-score" className={labelClass}>
                      Score
                    </label>
                    <input
                      id="report-link-score"
                      type="text"
                      value={manualScore}
                      onChange={(event) => {
                        setManualScore(event.target.value);
                        setManualError("");
                      }}
                      onKeyDown={handleManualKeyDown}
                      maxLength={REPORT_LINK_SCORE_MAX_LENGTH}
                      placeholder="82/100"
                      className={`${inputClass} h-9`}
                    />
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="report-link-track" className={labelClass}>
                      Track
                    </label>
                    <input
                      id="report-link-track"
                      type="text"
                      value={manualTrack}
                      onChange={(event) => {
                        setManualTrack(event.target.value);
                        setManualError("");
                      }}
                      onKeyDown={handleManualKeyDown}
                      maxLength={REPORT_LINK_TRACK_MAX_LENGTH}
                      placeholder="Backend Engineer"
                      className={`${inputClass} h-9`}
                    />
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="report-link-date" className={labelClass}>
                      Date
                    </label>
                    <input
                      id="report-link-date"
                      type="text"
                      value={manualDate}
                      onChange={(event) => {
                        setManualDate(event.target.value);
                        setManualError("");
                      }}
                      onKeyDown={handleManualKeyDown}
                      maxLength={REPORT_LINK_DATE_MAX_LENGTH}
                      placeholder="2026-12-16"
                      className={`${inputClass} h-9`}
                    />
                  </div>
                </div>
              </details>
            </div>
            {manualError ? (
              <p role="alert" className={`${errorClass} break-words`}>
                {manualError}
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={addManualLink}
                disabled={reportsAtLimit}
                title={reportsAtLimit ? "Remove a report link before adding another" : undefined}
                className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-foreground px-3.5 text-xs font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add report link
              </button>
              {reportsAtLimit ? (
                <span className="text-[11px] text-muted-foreground">
                  Limit reached — remove a link to add another.
                </span>
              ) : null}
            </div>
          </div>
        </section>

        {/* Notes excerpt */}
        <section aria-labelledby="notes-heading" className={sectionClass}>
          <div className="flex items-start gap-3">
            <span className={sectionIconClass}>
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="notes-heading" className={sectionHeadingClass}>
                Notes excerpt
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Optionally share a short plain-text excerpt from your topic notes. It appears
                exactly as written, with line breaks preserved.
              </p>
            </div>
          </div>

          {!showNotes ? (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:text-amber-200">
              The notes excerpt is currently hidden. Turn on “Notes excerpt” above to show it.
            </p>
          ) : null}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="notes-snippet" className={labelClass}>
                Excerpt <span className="normal-case tracking-normal">(optional)</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setNotesPickerOpen((open) => !open);
                  setNotesPickerMessage("");
                }}
                aria-expanded={notesPickerOpen}
                aria-controls="notes-picker"
                className={secondaryButtonClass}
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                {notesPickerOpen ? "Hide my notes" : "Insert from my notes"}
              </button>
            </div>
            <textarea
              id="notes-snippet"
              name="notesSnippet"
              rows={5}
              value={notesSnippet}
              onChange={(event) => {
                setNotesSnippet(event.target.value);
                clearErrors();
              }}
              onBlur={() => setTouched((prev) => ({ ...prev, notes: true }))}
              maxLength={NOTES_SNIPPET_MAX_LENGTH}
              placeholder="Share a short excerpt from your topic notes…"
              aria-invalid={Boolean(notesErrorText)}
              aria-describedby="notes-snippet-count notes-snippet-error"
              className={textareaClass}
            />
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <p id="notes-snippet-error" className={notesErrorText ? errorClass : "sr-only"}>
                {notesErrorText}
              </p>
              <p
                id="notes-snippet-count"
                className="ml-auto text-[11px] tabular-nums text-muted-foreground"
              >
                {notesSnippet.length} / {NOTES_SNIPPET_MAX_LENGTH}
              </p>
            </div>
          </div>

          {notesPickerOpen ? (
            <div
              id="notes-picker"
              className="rounded-xl border border-border bg-secondary/20 p-3.5"
            >
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                Notes saved in this browser
              </p>
              {!storageReady ? (
                <p className="mt-2 text-xs text-muted-foreground" role="status">
                  Looking for notes saved in this browser…
                </p>
              ) : localNotes.length === 0 ? (
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  No local notes found on this device yet. Open any topic and add a note in its
                  Notes panel, then come back to insert an excerpt.
                </p>
              ) : (
                <>
                  <ul className="mt-2.5 max-h-72 space-y-2 overflow-y-auto pr-1">
                    {insertableNotes.map((entry) => (
                      <li
                        key={entry.slug}
                        className="flex min-w-0 flex-wrap items-start gap-2 rounded-lg border border-border bg-background/80 px-3 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="break-words text-xs font-semibold text-foreground">
                            {entry.title}
                          </p>
                          <p className="mt-0.5 break-words text-[11px] leading-relaxed text-muted-foreground">
                            {formatNoteSnippet(entry.text, 140)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => insertNoteExcerpt(entry)}
                          disabled={notesSnippet.length >= NOTES_SNIPPET_MAX_LENGTH - 19}
                          className={secondaryButtonClass}
                        >
                          Insert
                        </button>
                      </li>
                    ))}
                  </ul>
                  {localNotes.length > insertableNotes.length ? (
                    <p className={helperClass}>
                      Showing the first {insertableNotes.length} of {localNotes.length} notes.
                    </p>
                  ) : null}
                </>
              )}
              <div
                role="status"
                aria-live="polite"
                className={
                  notesPickerMessage
                    ? "mt-2 text-[11px] text-muted-foreground"
                    : "sr-only"
                }
              >
                {notesPickerMessage}
              </div>
            </div>
          ) : null}
        </section>
      </form>

      {/* Sidebar */}
      <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <div className="glass-card min-w-0 space-y-4 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                Your public link
              </p>
              <h2 className="mt-1 text-lg font-bold tracking-tight text-foreground">
                Portfolio status
              </h2>
            </div>
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${
                saved
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
                  : "border-border bg-secondary/40 text-muted-foreground"
              }`}
            >
              {saved ? "Published" : "Not published"}
            </span>
          </div>

          <div className="rounded-xl border border-border bg-secondary/20 p-3">
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
              Live URL preview
            </p>
            <p className="mt-1.5 flex items-start gap-2 break-all font-mono text-xs leading-relaxed text-foreground">
              <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>{livePreviewUrl}</span>
            </p>
            {saved && saved.handle !== normalizedHandle ? (
              <p className="mt-1.5 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                Your draft handle differs from your published handle (@{saved.handle}). Save changes
                to update the live URL.
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
              Published portfolio{saved ? ` (@${saved.handle})` : ""}
            </p>
            <div className="grid gap-2">
              {saved && savedPath ? (
                <a
                  href={savedPath}
                  target="_blank"
                  rel="noreferrer"
                  className="focus-ring inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  View public portfolio
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex h-10 w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background opacity-40"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  View public portfolio
                </button>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void copySavedLink()}
                  disabled={!savedUrl}
                  className={secondaryButtonClass}
                >
                  <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Copy link</span>
                </button>
                <button
                  type="button"
                  onClick={downloadQr}
                  disabled={!savedUrl || !saved}
                  className={secondaryButtonClass}
                >
                  <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">QR SVG</span>
                </button>
              </div>
              {badgePreviewPath ? (
                <a
                  href={badgePreviewPath}
                  target="_blank"
                  rel="noreferrer"
                  className={`${secondaryButtonClass} h-10 w-full`}
                >
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Preview badge JSON
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  title={
                    saved
                      ? "Feature at least one certificate with Verified credentials enabled, then update."
                      : "Publish your portfolio with a featured certificate to enable."
                  }
                  className={`${secondaryButtonClass} h-10 w-full`}
                >
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Preview badge JSON
                </button>
              )}
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              “Preview badge JSON” opens the Open Badges 2.0 assertion for your first featured
              certificate. Recipient emails are hashed and never shown.
            </p>
          </div>

          <div
            role="status"
            aria-live="polite"
            className={
              actionStatus
                ? "rounded-lg border border-border bg-secondary/30 px-3 py-2 text-xs text-muted-foreground"
                : "sr-only"
            }
          >
            {actionStatus}
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            {formError ? (
              <p
                role="alert"
                className="break-words rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300"
              >
                {formError}
              </p>
            ) : null}
            <div
              role="status"
              aria-live="polite"
              className={
                saveStatus
                  ? "break-words rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200"
                  : "sr-only"
              }
            >
              {saveStatus}
            </div>
            <button
              type="submit"
              form="portfolio-form"
              disabled={saving || loading}
              aria-busy={saving}
              className="focus-ring inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2
                  className="h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : saved ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Globe className="h-4 w-4" aria-hidden="true" />
              )}
              {saving ? "Saving…" : saved ? "Update portfolio" : "Publish portfolio"}
            </button>

            {saved ? (
              confirmingUnpublish ? (
                <div
                  role="group"
                  aria-label="Confirm unpublish"
                  className="space-y-2 rounded-xl border border-red-500/30 bg-red-500/5 p-3"
                >
                  <p className="text-xs font-semibold text-foreground">
                    Unpublish your public portfolio?
                  </p>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Your public link (/u/{saved.handle}) will stop working. Your settings stay in
                    this form so you can publish again later.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      ref={unpublishConfirmRef}
                      type="button"
                      onClick={() => void handleUnpublish()}
                      disabled={deleting}
                      aria-busy={deleting}
                      className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50 dark:bg-red-500 dark:hover:bg-red-400"
                    >
                      {deleting ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                      ) : null}
                      {deleting ? "Unpublishing…" : "Yes, unpublish"}
                    </button>
                    <button
                      type="button"
                      onClick={cancelUnpublish}
                      disabled={deleting}
                      className="focus-ring inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  ref={unpublishTriggerRef}
                  type="button"
                  onClick={() => setConfirmingUnpublish(true)}
                  disabled={deleting}
                  className="focus-ring inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/5 px-3 text-xs font-semibold text-red-700 transition-colors hover:bg-red-500/10 disabled:opacity-50 dark:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Unpublish portfolio
                </button>
              )
            ) : null}

            <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
              Free forever — no billing or paywall. Only the sections you enable are public, and
              your email is never shown.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
