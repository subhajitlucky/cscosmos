import type { DomainKey } from "@/data/domains";
import type { MasteryLevel, ReviewRating } from "@/lib/mastery";
import type { RevisionReason } from "@/lib/revision";

export interface RevisionRatingFeedback {
  rating: ReviewRating;
  dueAt: number;
  intervalDays: number;
}

export const RATING_CONFIG: Record<
  ReviewRating,
  { label: string; hint: string; className: string }
> = {
  again: {
    label: "Again",
    hint: "Forgot it",
    className:
      "border-red-500/35 text-red-700 hover:bg-red-500/10 dark:border-red-400/35 dark:text-red-300",
  },
  hard: {
    label: "Hard",
    hint: "Shaky",
    className:
      "border-amber-500/35 text-amber-800 hover:bg-amber-500/10 dark:border-amber-400/35 dark:text-amber-300",
  },
  good: {
    label: "Good",
    hint: "Got it",
    className:
      "border-sky-500/35 text-sky-800 hover:bg-sky-500/10 dark:border-sky-400/35 dark:text-sky-300",
  },
  easy: {
    label: "Easy",
    hint: "Instant",
    className:
      "border-emerald-500/35 text-emerald-800 hover:bg-emerald-500/10 dark:border-emerald-400/35 dark:text-emerald-300",
  },
};

export const MASTERY_BADGE_CLASSES: Record<MasteryLevel, string> = {
  "not-started": "border-border bg-secondary/60 text-muted-foreground",
  learning:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:border-amber-400/30 dark:text-amber-300",
  practicing:
    "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:border-sky-400/30 dark:text-sky-300",
  mastered:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/30 dark:text-emerald-300",
};

export const MASTERY_BAR_CLASSES: Record<MasteryLevel, string> = {
  "not-started": "bg-muted-foreground/40",
  learning: "bg-amber-500",
  practicing: "bg-sky-500",
  mastered: "bg-emerald-500",
};

export const REASON_BADGE_CLASSES: Record<RevisionReason, string> = {
  "Due for review":
    "border-rose-500/30 bg-rose-500/10 text-rose-800 dark:border-rose-400/30 dark:text-rose-300",
  "Needs practice":
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:border-amber-400/30 dark:text-amber-300",
  Bookmarked:
    "border-violet-500/30 bg-violet-500/10 text-violet-800 dark:border-violet-400/30 dark:text-violet-300",
  "From your notes":
    "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:border-sky-400/30 dark:text-sky-300",
  Starter: "border-border bg-secondary/60 text-foreground",
  "Added by you":
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/30 dark:text-emerald-300",
};

export const DOMAIN_DOT_CLASSES: Record<DomainKey, string> = {
  fullstack: "bg-blue-500",
  dsa: "bg-green-500",
  web3: "bg-purple-500",
  security: "bg-rose-500",
  ai: "bg-red-500",
  corecs: "bg-yellow-500",
  devops: "bg-orange-500",
  advanced: "bg-indigo-500",
};

const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatRevisionDate(timestamp: number): string {
  if (!Number.isFinite(timestamp)) return "—";
  try {
    return DATE_FORMATTER.format(new Date(timestamp));
  } catch {
    return "—";
  }
}

export function formatRelativeFreshness(updatedAt: number, now: number): string {
  if (!Number.isFinite(updatedAt) || !Number.isFinite(now)) return "just now";
  const seconds = Math.max(0, Math.round((now - updatedAt) / 1000));
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function revisionFileSlug(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || "sheet";
}

export function downloadMarkdownFile(filename: string, content: string): boolean {
  if (typeof document === "undefined") return false;
  try {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Permission denied or insecure context: try the legacy fallback below.
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-1000px";
    textarea.style.left = "-1000px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    const selection = document.getSelection();
    const previousRange =
      selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
    textarea.focus();
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    if (previousRange && selection) {
      selection.removeAllRanges();
      selection.addRange(previousRange);
    }
    return copied;
  } catch {
    return false;
  }
}
