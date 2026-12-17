"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Hash, Loader2, Users } from "lucide-react";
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
    <div className="py-10 md:py-12">
      <div className="page-container max-w-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/rooms"
            className="focus-ring inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All study rooms
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 font-mono text-[11px] tracking-[0.14em] text-foreground">
            <Hash className="h-3 w-3" aria-hidden="true" />
            {code}
          </span>
        </div>

        <section
          aria-labelledby="join-gate-heading"
          className="glass-card relative min-w-0 overflow-hidden rounded-2xl p-6 md:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
          />
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-secondary/40 text-foreground">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1
            id="join-gate-heading"
            className="mt-4 break-words text-3xl font-black tracking-tight text-foreground md:text-4xl"
          >
            Join study room
          </h1>
          <p className="mt-2 break-words text-sm leading-relaxed text-muted-foreground">
            Enter a display name to join room{" "}
            <span className="font-mono font-semibold tracking-[0.12em] text-foreground">{code}</span>.
            No account or email is needed — anyone with this room&apos;s code can join.
          </p>

          {notice ? (
            <div
              role="status"
              className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-800 dark:text-amber-200"
            >
              {notice}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <label
                htmlFor="room-join-display-name"
                className="block text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground"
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
                className="mt-2 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60"
              />
              <p id="room-join-name-hint" className="mt-1.5 text-xs text-muted-foreground">
                1–24 characters, shown to others in the room. Use a nickname, not an email
                address.
              </p>
            </div>

            {shownError ? (
              <p
                role="alert"
                className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
              >
                {shownError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy}
              aria-busy={busy}
              className="focus-ring inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-60"
            >
              {busy ? (
                <Loader2
                  className="h-4 w-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Users className="h-4 w-4" aria-hidden="true" />
              )}
              {busy ? "Joining room…" : "Join room"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
