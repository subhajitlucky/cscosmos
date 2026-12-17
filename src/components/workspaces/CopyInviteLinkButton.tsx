"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

function fallbackCopy(text: string): boolean {
  if (typeof document === "undefined") return false;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  let succeeded = false;
  try {
    succeeded = document.execCommand("copy");
  } catch {
    succeeded = false;
  }
  document.body.removeChild(textarea);
  return succeeded;
}

export function CopyInviteLinkButton({
  inviteCode,
  label = "Copy invite link",
  className = "",
}: {
  inviteCode: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    []
  );

  const copy = async () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setFailed(false);
    const url = `${window.location.origin}/workspaces/join/${encodeURIComponent(inviteCode)}`;
    let succeeded = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(url);
        succeeded = true;
      }
    } catch {
      succeeded = false;
    }
    if (!succeeded) succeeded = fallbackCopy(url);

    if (succeeded) {
      setCopied(true);
      timerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } else {
      setFailed(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void copy()}
        className={`focus-ring inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 ${className}`}
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {copied ? "Copied!" : failed ? "Copy failed" : label}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {copied
          ? "Invite link copied to clipboard."
          : failed
            ? "Could not copy invite link. Select the link and copy it manually."
            : ""}
      </span>
    </>
  );
}
