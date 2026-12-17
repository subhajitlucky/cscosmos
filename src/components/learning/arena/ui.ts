import type { ArenaDifficulty, ArenaMode } from "@/lib/arena";

export const PRIMARY_BUTTON =
  "csc-btn csc-btn-primary focus-ring disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none";

export const SECONDARY_BUTTON =
  "csc-btn csc-btn-ghost focus-ring disabled:pointer-events-none disabled:opacity-50";

export const SMALL_BUTTON =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--csc-line-strong)] px-4 text-xs font-semibold text-[var(--csc-ink)] transition-colors duration-200 hover:border-[var(--csc-ink)] hover:bg-[var(--csc-surface)] focus-ring disabled:pointer-events-none disabled:opacity-50";

export const CARD =
  "rounded-3xl border border-[var(--csc-line)] bg-[var(--csc-surface)] text-[var(--csc-ink)]";

export const MODE_LABELS: Record<ArenaMode, string> = {
  adaptive: "Adaptive",
  mixed: "Mixed",
  weak: "Weak areas",
};

export const DIFFICULTY_LABELS: Record<ArenaDifficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

export function difficultyDotClass(difficulty: ArenaDifficulty): string {
  if (difficulty === "easy") return "bg-emerald-500";
  if (difficulty === "medium") return "bg-amber-500";
  return "bg-rose-500";
}

export function difficultyTextClass(difficulty: ArenaDifficulty): string {
  if (difficulty === "easy") return "text-emerald-700 dark:text-emerald-300";
  if (difficulty === "medium") return "text-amber-800 dark:text-amber-300";
  return "text-rose-700 dark:text-rose-300";
}

export function formatCount(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function optionLetter(index: number): string {
  return String.fromCharCode(65 + Math.max(0, Math.min(25, index)));
}

export function percent(part: number, total: number): number {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.round((part / total) * 100);
}

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
