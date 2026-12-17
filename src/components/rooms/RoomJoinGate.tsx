"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Hash, Loader2 } from "lucide-react";
import { validateDisplayName } from "@/lib/study-rooms";

export function RoomJoinGate({
  code,
  initialDisplayName,
  notice,
  busy,
  error,
  onJoin,
}: {
  code: string;
  initialDisplayName: string;
  notice?: string;
  busy: boolean;
  error: string;
  onJoin: (displayName: string) => void | Promise<void>;
}) {
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [localError, setLocalError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const result = validateDisplayName(displayName);
    if (!result.ok) {
      setLocalError(result.error);
      return;
    }
    setLocalError("");
    await onJoin(result.value);
  };

  const shownError = localError || error;

  return (
    <div className="csc-page">
      <div className="mx-auto w-full max-w-xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/rooms"
            className="focus-ring inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All study rooms
          </Link>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs tracking-[0.14em] text-muted-foreground">
            <Hash className="h-3 w-3" aria-hidden="true" />
            {code}
          </span>
        </div>

        <section aria-labelledby="join-gate-heading" className="min-w-0">
          <p className="csc-kicker">You&apos;re invited</p>
          <h1
            id="join-gate-heading"
            className="csc-display mt-4 break-words text-[clamp(2.6rem,8vw,3.75rem)] leading-[0.9] text-foreground"
          >
            Join study room
          </h1>
          <p className="mt-4 max-w-md break-words text-sm leading-relaxed text-muted-foreground">
            Enter a display name for room{" "}
            <span className="font-mono font-semibold tracking-[0.12em] text-foreground">{code}</span>.
            No account or email is needed.
          </p>

          {notice ? (
            <div
              role="status"
              className="mt-5 rounded-2xl border border-[var(--csc-line)] bg-[var(--csc-surface)] px-4 py-3 text-xs leading-relaxed text-muted-foreground"
            >
              {notice}
            </div>
          ) : null}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-7 space-y-5 rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] p-5 sm:p-7"
          >
            <div>
              <label
                htmlFor="room-join-display-name"
                className="block text-xs font-semibold text-muted-foreground"
              >
                Display name
              </label>
              <input
                id="room-join-display-name"
                name="displayName"
                type="text"
                value={displayName}
                onChange={(event) => {
                  setDisplayName(event.target.value);
                  if (localError) setLocalError("");
                }}
                maxLength={24}
                placeholder="e.g. Ada"
                autoComplete="off"
                required
                disabled={busy}
                aria-invalid={shownError ? true : undefined}
                aria-describedby="room-join-name-hint"
                className="mt-2 h-12 w-full rounded-xl border border-[var(--csc-line-strong)] bg-[var(--csc-bg)] px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus:border-[var(--csc-line-strong)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60 aria-[invalid=true]:border-red-500/70"
              />
              <p id="room-join-name-hint" className="mt-2 text-xs text-muted-foreground">
                1–24 characters, shown to others in the room. Use a nickname, not an email
                address.
              </p>
            </div>

            {shownError ? (
              <p
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/[0.06] px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
              >
                {shownError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy}
              aria-busy={busy}
              className="focus-ring inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--csc-accent)] px-5 text-sm font-bold text-[var(--csc-accent-ink)] transition-[filter,transform] hover:-translate-y-px hover:brightness-95 disabled:pointer-events-none disabled:opacity-60"
            >
              {busy ? (
                <Loader2
                  className="h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : null}
              {busy ? "Joining room…" : "Join room"}
              {!busy ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
