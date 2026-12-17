"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

export function ConfirmButton({
  label,
  confirmLabel,
  cancelLabel = "Cancel",
  onConfirm,
  variant = "secondary",
  disabled = false,
  className = "",
}: {
  label: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void | Promise<void>;
  variant?: "secondary" | "danger";
  disabled?: boolean;
  className?: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const confirmRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  const base =
    "focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50";
  const triggerStyle =
    variant === "danger"
      ? "border border-red-500/40 bg-red-500/10 text-red-700 hover:bg-red-500/15 dark:text-red-300"
      : "border border-border bg-background text-foreground hover:bg-secondary/60";
  const confirmStyle =
    variant === "danger"
      ? "bg-red-600 text-white hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-400"
      : "bg-foreground text-background hover:opacity-90";

  if (!confirming) {
    return (
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setConfirming(true)}
        className={`${base} ${triggerStyle} ${className}`}
      >
        {label}
      </button>
    );
  }

  const cancel = () => {
    setConfirming(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const runConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } catch {
      // Parent surfaces the error message.
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <span
      className="inline-flex min-w-0 flex-wrap items-center gap-2"
      role="group"
      aria-label={`${label} confirmation`}
    >
      <button
        ref={confirmRef}
        type="button"
        disabled={busy || disabled}
        aria-busy={busy}
        onClick={() => void runConfirm()}
        className={`${base} ${confirmStyle}`}
      >
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        ) : null}
        {busy ? "Working…" : confirmLabel}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={cancel}
        className={`${base} border border-border bg-background text-foreground hover:bg-secondary/60`}
      >
        {cancelLabel}
      </button>
    </span>
  );
}
