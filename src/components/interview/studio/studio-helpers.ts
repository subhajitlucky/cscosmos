import type { StudioDifficulty, StudioRoundChoice, StudioReport } from "@/lib/interview-studio";

export const STUDIO_EYEBROW_CLASS =
  "text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground";

export const ROUND_BADGE_CLASSES: Record<StudioRoundChoice, string> = {
  coding: "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  "system-design": "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  behavioral: "border-teal-500/25 bg-teal-500/10 text-teal-700 dark:text-teal-300",
  mixed: "border-fuchsia-500/25 bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300",
};

export const DIFFICULTY_BADGE_CLASSES: Record<StudioDifficulty, string> = {
  beginner: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  intermediate: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  advanced: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

export function scoreToneClass(score: number): string {
  if (!Number.isFinite(score)) return "text-muted-foreground";
  if (score >= 80) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 55) return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
}

export function scoreToneStrokeClass(score: number): string {
  if (!Number.isFinite(score)) return "stroke-muted-foreground";
  if (score >= 80) return "stroke-emerald-500";
  if (score >= 55) return "stroke-amber-500";
  return "stroke-rose-500";
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export function scrollPageToTop(): void {
  if (typeof window === "undefined") return;
  try {
    window.scrollTo({ top: 0, left: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  } catch {
    window.scrollTo(0, 0);
  }
}

export function formatStudioDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return typeof iso === "string" ? iso.slice(0, 10) : "";
  try {
    return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return iso.slice(0, 10);
  }
}

export function formatStudioDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return typeof iso === "string" ? iso.slice(0, 10) : "";
  try {
    return date.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso.slice(0, 16).replace("T", " ");
  }
}

export function countNoteWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function createStudioSeed(): number {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const buffer = new Uint32Array(1);
    crypto.getRandomValues(buffer);
    const value = buffer[0] ?? 0;
    if (value !== 0) return value;
  }
  return (
    ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0xffffffff)) >>> 0 || 1
  );
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the legacy selection-based copy.
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.setAttribute("aria-hidden", "true");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.left = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    return copied;
  } catch {
    return false;
  }
}

export function downloadTextFile(filename: string, content: string, mimeType: string): boolean {
  if (typeof document === "undefined" || typeof URL === "undefined") return false;
  try {
    const blob = new Blob([content], { type: mimeType });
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

export function buildReportMarkdownFilename(
  report: Pick<StudioReport, "trackId" | "createdAt">,
): string {
  const date = /^\d{4}-\d{2}-\d{2}/.test(report.createdAt)
    ? report.createdAt.slice(0, 10)
    : "report";
  return `cscosmos-mock-interview-${report.trackId}-${date}.md`;
}
