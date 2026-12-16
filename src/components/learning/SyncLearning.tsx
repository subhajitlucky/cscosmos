"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import {
  readLearningState,
  readNotes,
  readSyncAt,
  readSyncVersion,
  writeLearningState,
  writeNotes,
  writeSyncAt,
  writeSyncVersion,
  type LearningState,
} from "@/lib/local-learning";
import {
  formatSyncDiffRow,
  formatSyncStatus,
  summarizeSyncDiff,
} from "@/lib/learning-export";

type ServerLearning = LearningState & { notes?: Record<string, string> };

interface ConflictState {
  learning: ServerLearning;
  version: number;
  updatedAt: string | null;
  local: LearningState & { notes: Record<string, string> };
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try {
    const payload: unknown = await response.json();
    return payload && typeof payload === "object" && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function normalizeLearning(value: unknown): ServerLearning {
  const learning =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  return {
    bookmarks: Array.isArray(learning.bookmarks)
      ? learning.bookmarks.filter((item): item is string => typeof item === "string")
      : [],
    completed: Array.isArray(learning.completed)
      ? learning.completed.filter((item): item is string => typeof item === "string")
      : [],
    visited:
      learning.visited && typeof learning.visited === "object" && !Array.isArray(learning.visited)
        ? (learning.visited as Record<string, number>)
        : {},
    notes:
      learning.notes && typeof learning.notes === "object" && !Array.isArray(learning.notes)
        ? (learning.notes as Record<string, string>)
        : {},
  };
}

function isValidVersion(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function formatUpdatedAt(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString();
}

function normalizeSyncedAt(value: unknown): string {
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return new Date(parsed).toISOString();
  }
  return new Date().toISOString();
}

export function SyncLearning({ loggedIn }: { loggedIn: boolean }) {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [knownVersion, setKnownVersion] = useState<number | null>(null);
  const [knownSyncedAt, setKnownSyncedAt] = useState<string | null>(null);
  const [syncedStatusReady, setSyncedStatusReady] = useState(false);
  const [conflict, setConflict] = useState<ConflictState | null>(null);

  useEffect(() => {
    setKnownVersion(readSyncVersion());
    setKnownSyncedAt(readSyncAt());
    setSyncedStatusReady(true);
  }, []);

  const persistSyncMeta = (version?: unknown, updatedAt?: unknown) => {
    if (isValidVersion(version)) {
      writeSyncVersion(version);
      setKnownVersion(version);
    }
    const syncedAt = normalizeSyncedAt(updatedAt);
    writeSyncAt(syncedAt);
    setKnownSyncedAt(syncedAt);
  };

  const applyServerState = (
    learning: ServerLearning,
    version?: unknown,
    updatedAt?: unknown
  ) => {
    writeLearningState({
      bookmarks: learning.bookmarks,
      completed: learning.completed,
      visited: learning.visited,
    });
    writeNotes(learning.notes ?? {});
    persistSyncMeta(version, updatedAt);
  };

  const push = async (force = false) => {
    setStatus("loading");
    setMessage("");
    setConflict(null);
    try {
      const localState = readLearningState();
      const localNotes = readNotes();
      const baseVersion = force ? null : readSyncVersion();
      const response = await fetch("/api/user/learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...localState,
          notes: localNotes,
          ...(baseVersion !== null ? { baseVersion } : {}),
        }),
      });
      const payload = await readJson(response);

      if (response.status === 409 && payload.conflict) {
        setConflict({
          learning: normalizeLearning(payload.learning),
          version: isValidVersion(payload.version) ? payload.version : 0,
          updatedAt: typeof payload.updatedAt === "string" ? payload.updatedAt : null,
          local: { ...localState, notes: localNotes },
        });
        setStatus("idle");
        setMessage(
          typeof payload.error === "string"
            ? payload.error
            : "Your account changed on another device. Choose which version to keep."
        );
        return;
      }

      if (!response.ok || !payload.ok) {
        throw new Error(typeof payload.error === "string" ? payload.error : "Sync failed.");
      }

      persistSyncMeta(payload.version, payload.updatedAt);
      setStatus("success");
      setMessage(
        force
          ? "Kept this device's state and saved it to your account."
          : "Progress, bookmarks, and notes pushed to your account."
      );
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Sync failed.");
    }
  };

  const pull = async () => {
    setStatus("loading");
    setMessage("");
    setConflict(null);
    try {
      const response = await fetch("/api/user/learning", { cache: "no-store" });
      const payload = await readJson(response);
      if (!response.ok || !payload.ok) {
        throw new Error(typeof payload.error === "string" ? payload.error : "Sync failed.");
      }

      applyServerState(normalizeLearning(payload.learning), payload.version, payload.updatedAt);
      setStatus("success");
      setMessage("Pulled your account state to this device.");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Sync failed.");
    }
  };

  const useServerVersion = () => {
    if (!conflict) return;
    applyServerState(conflict.learning, conflict.version, conflict.updatedAt);
    setConflict(null);
    setStatus("success");
    setMessage("Applied the account version to this device.");
  };

  const keepLocalVersion = () => {
    void push(true);
  };

  if (!loggedIn) {
    return (
      <div className="rounded-xl border border-border bg-card/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
              Account sync
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Sign in to sync progress, bookmarks, and notes across devices and keep an account
              backup.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-foreground px-3.5 text-xs font-semibold text-background"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const syncStatusLabel = syncedStatusReady
    ? formatSyncStatus({ version: knownVersion, lastSyncedAt: knownSyncedAt })
    : "Checking sync status…";
  const conflictUpdatedLabel = conflict ? formatUpdatedAt(conflict.updatedAt) : null;
  const conflictDiff = conflict
    ? summarizeSyncDiff(
        { ...conflict.local, notes: conflict.local.notes },
        { ...conflict.learning, notes: conflict.learning.notes ?? {} }
      )
    : [];

  return (
    <div className="rounded-xl border border-border bg-card/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
            Account sync
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Keep this device and your account in step.
          </p>
          <p className="mt-1 text-[11px] font-mono text-muted-foreground">
            {syncStatusLabel}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void push()}
            disabled={status === "loading"}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-secondary/40 disabled:opacity-50"
          >
            <ArrowUpFromLine className="h-3.5 w-3.5" aria-hidden="true" />
            Push local
          </button>
          <button
            type="button"
            onClick={() => void pull()}
            disabled={status === "loading"}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-secondary/40 disabled:opacity-50"
          >
            <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
            Pull account
          </button>
        </div>
      </div>

      {conflict && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground">Sync conflict</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Your account is at version v{conflict.version}
                {conflictUpdatedLabel ? ` (${conflictUpdatedLabel})` : ""}, which differs from
                the version this device last synced. Choose which copy to keep:
              </p>
              <div className="mt-2 rounded-lg border border-border bg-background/60 p-2.5">
                <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
                  Local → account counts
                </p>
                <ul className="mt-1.5 grid gap-1 text-[11px] font-mono sm:grid-cols-2">
                  {conflictDiff.map((entry) => (
                    <li
                      key={entry.key}
                      className={entry.changed ? "text-foreground" : "text-muted-foreground"}
                    >
                      {formatSyncDiffRow(entry)}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={useServerVersion}
                  disabled={status === "loading"}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-[11px] font-semibold text-foreground hover:bg-secondary/40 disabled:opacity-50"
                >
                  <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
                  Use server version (Pull)
                </button>
                <button
                  type="button"
                  onClick={keepLocalVersion}
                  disabled={status === "loading"}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-[11px] font-semibold text-foreground hover:bg-secondary/40 disabled:opacity-50"
                >
                  <ArrowUpFromLine className="h-3.5 w-3.5" aria-hidden="true" />
                  Keep local (force push)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {message && (
        <p
          role="status"
          aria-live="polite"
          className={`mt-2 text-xs ${
            conflict
              ? "text-amber-500"
              : status === "success"
                ? "text-emerald-500"
                : "text-red-500"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
