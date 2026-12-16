"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Download, Upload } from "lucide-react";
import {
  buildExport,
  parseImport,
  LEARNING_EXPORT_MAX_BYTES,
} from "@/lib/learning-export";
import {
  readLearningState,
  readNotes,
  writeLearningState,
  writeNotes,
} from "@/lib/local-learning";

export function DataPortability() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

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

      writeLearningState({
        bookmarks: result.data.bookmarks,
        completed: result.data.completed,
        visited: result.data.visited,
      });
      writeNotes(result.data.notes);
      setStatus("success");
      setMessage(
        `Imported ${result.data.completed.length} completed topics, ${result.data.bookmarks.length} bookmarks, and ${Object.keys(result.data.notes).length} notes.`
      );
    } catch {
      setStatus("error");
      setMessage("Could not read that file. Try again.");
    } finally {
      input.value = "";
    }
  };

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
      {message && (
        <p
          role="status"
          aria-live="polite"
          className={`mt-2 text-xs ${
            status === "success" ? "text-emerald-500" : "text-red-500"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
