"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Download, Upload } from "lucide-react";
import {
  buildExport,
  mergeImportedLearning,
  parseImport,
  summarizeImport,
  LEARNING_EXPORT_MAX_BYTES,
  type ImportedLearning,
  type ImportSummary,
} from "@/lib/learning-export";
import {
  readLearningState,
  readNotes,
  writeLearningState,
  writeNotes,
} from "@/lib/local-learning";

interface PendingImport {
  fileName: string;
  data: ImportedLearning;
  exportedAt?: string;
  summary: ImportSummary;
}

function formatExportedAt(value: string | undefined): string {
  if (!value) return "Unknown export date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export function DataPortability() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<"idle" | "success" | "error" | "info">("idle");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<PendingImport | null>(null);

  const handleExport = () => {
    try {
      const payload = buildExport(readLearningState(), readNotes());
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `cscosmos-learning-${payload.exportedAt.slice(0, 10)}.json`;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setStatus("success");
      setMessage("Exported local progress, bookmarks, visited history, and notes.");
    } catch {
      setStatus("error");
      setMessage("Could not export your data in this browser.");
    }
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setPending(null);
    setStatus("idle");
    setMessage("");
    try {
      if (file.size > LEARNING_EXPORT_MAX_BYTES) {
        setStatus("error");
        setMessage("Import file is too large (maximum 2 MB).");
        return;
      }
      const text = await file.text();
      const result = parseImport(text);
      if (!result.ok) {
        setStatus("error");
        setMessage(result.error);
        return;
      }

      setPending({
        fileName: file.name,
        data: result.data,
        ...(result.exportedAt ? { exportedAt: result.exportedAt } : {}),
        summary: summarizeImport(result.data, result.exportedAt),
      });
      setStatus("info");
      setMessage("Review the import preview and choose how to apply it.");
    } catch {
      setStatus("error");
      setMessage("Could not read that file. Try again.");
    } finally {
      input.value = "";
    }
  };

  const handleMerge = () => {
    if (!pending) return;
    try {
      const local = readLearningState();
      const localNotes = readNotes();
      const { data, summary } = mergeImportedLearning(
        { ...local, notes: localNotes },
        pending.data
      );
      writeLearningState({
        bookmarks: data.bookmarks,
        completed: data.completed,
        visited: data.visited,
      });
      writeNotes(data.notes);

      const parts = [
        `${summary.bookmarksAdded} bookmarks added`,
        `${summary.completedAdded} completed topics added`,
        `${summary.visitedAdded} visited topics added`,
        ...(summary.visitedUpdated > 0
          ? [`${summary.visitedUpdated} visited timestamps updated`]
          : []),
        `${summary.notesAdded} notes added`,
        ...(summary.notesOverwritten > 0
          ? [`${summary.notesOverwritten} notes overwritten`]
          : []),
      ];
      setPending(null);
      setStatus("success");
      setMessage(`Merged backup with local data: ${parts.join(", ")}.`);
    } catch {
      setStatus("error");
      setMessage("Could not merge that backup into local data.");
    }
  };

  const handleReplace = () => {
    if (!pending) return;
    try {
      const { data } = pending;
      writeLearningState({
        bookmarks: data.bookmarks,
        completed: data.completed,
        visited: data.visited,
      });
      writeNotes(data.notes);
      setPending(null);
      setStatus("success");
      setMessage(
        `Replaced local data. Imported ${data.completed.length} completed topics, ${data.bookmarks.length} bookmarks, and ${Object.keys(data.notes).length} notes.`
      );
    } catch {
      setStatus("error");
      setMessage("Could not import that backup.");
    }
  };

  const handleCancel = () => {
    setPending(null);
    setStatus("info");
    setMessage("Import cancelled. Local data was not changed.");
  };

  const statusClass =
    status === "success"
      ? "text-emerald-500"
      : status === "error"
        ? "text-red-500"
        : "text-muted-foreground";

  return (
    <div className="rounded-xl border border-border bg-card/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
            Data portability
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Export your local progress as JSON or import a saved backup on this device.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-secondary/40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-secondary/40"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            tabIndex={-1}
            aria-label="Import CSCosmos learning JSON"
            onChange={handleImport}
          />
        </div>
      </div>

      {pending && (
        <div
          role="region"
          aria-label="Import preview"
          className="mt-3 rounded-lg border border-border bg-background/50 p-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-xs font-semibold text-foreground">
              Import preview: {pending.fileName}
            </p>
            <p className="text-[11px] font-mono text-muted-foreground">
              Exported {formatExportedAt(pending.exportedAt)}
            </p>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <PreviewStat label="Bookmarks" value={pending.summary.bookmarks} />
            <PreviewStat label="Completed" value={pending.summary.completed} />
            <PreviewStat label="Visited" value={pending.summary.visited} />
            <PreviewStat label="Notes" value={pending.summary.notes} />
          </dl>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Merge keeps your local items and adds imported ones, using the newest visited
            timestamps and letting imported notes overwrite matching notes. Replace discards
            local data before importing.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleMerge}
              className="inline-flex h-8 items-center rounded-lg bg-foreground px-3 text-[11px] font-semibold text-background hover:opacity-90"
            >
              Merge with local
            </button>
            <button
              type="button"
              onClick={handleReplace}
              className="inline-flex h-8 items-center rounded-lg border border-border bg-background px-3 text-[11px] font-semibold text-foreground hover:bg-secondary/40"
            >
              Replace local
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex h-8 items-center rounded-lg border border-border bg-background px-3 text-[11px] font-semibold text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {message && (
        <p role="status" aria-live="polite" className={`mt-2 text-xs ${statusClass}`}>
          {message}
        </p>
      )}
    </div>
  );
}

function PreviewStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-card/60 px-2.5 py-2">
      <dt className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 text-lg font-black text-foreground">{value}</dd>
    </div>
  );
}
