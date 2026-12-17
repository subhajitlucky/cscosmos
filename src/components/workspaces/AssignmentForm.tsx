"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import { Loader2, Plus, Search, X } from "lucide-react";
import type { TopicCatalogEntry, WorkspaceAssignmentRecord } from "@/lib/workspaces";

// Keep in sync with src/lib/workspaces.ts (not imported as a value so the
// active topic registry stays out of the client bundle).
const MAX_TOPICS = 20;
const MAX_TITLE_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 1000;

function toDateTimeLocal(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AssignmentForm({
  workspaceId,
  mode,
  assignment,
  topicCatalog,
  onSaved,
  onCancel,
}: {
  workspaceId: string;
  mode: "create" | "edit";
  assignment?: WorkspaceAssignmentRecord;
  topicCatalog: ReadonlyArray<TopicCatalogEntry>;
  onSaved: (message: string) => void;
  onCancel?: () => void;
}) {
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const descriptionId = `${baseId}-description`;
  const dueId = `${baseId}-due`;
  const searchId = `${baseId}-topic-search`;
  const headingId = `${baseId}-heading`;

  const [title, setTitle] = useState(assignment?.title ?? "");
  const [description, setDescription] = useState(assignment?.description ?? "");
  const [initialDueLocal] = useState(() =>
    assignment?.dueAt ? toDateTimeLocal(assignment.dueAt) : ""
  );
  const [dueLocal, setDueLocal] = useState(initialDueLocal);
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(
    assignment?.topicSlugs ?? []
  );
  const [search, setSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const catalogBySlug = useMemo(
    () => new Map(topicCatalog.map((topic) => [topic.slug, topic])),
    [topicCatalog]
  );
  const selectedSet = useMemo(() => new Set(selectedSlugs), [selectedSlugs]);
  const selectedTopics = useMemo(
    () =>
      selectedSlugs.map((slug) => ({
        slug,
        name: catalogBySlug.get(slug)?.name ?? slug,
      })),
    [selectedSlugs, catalogBySlug]
  );
  const query = search.trim().toLowerCase();
  const filteredTopics = useMemo(() => {
    const available = topicCatalog.filter((topic) => !selectedSet.has(topic.slug));
    if (!query) return available;
    return available.filter(
      (topic) =>
        topic.name.toLowerCase().includes(query) ||
        topic.slug.toLowerCase().includes(query) ||
        topic.domain.toLowerCase().includes(query)
    );
  }, [topicCatalog, selectedSet, query]);

  const addTopic = (slug: string) => {
    if (selectedSlugs.includes(slug) || selectedSlugs.length >= MAX_TOPICS) return;
    setSelectedSlugs((previous) => [...previous, slug]);
  };

  const removeTopic = (slug: string) => {
    setSelectedSlugs((previous) => previous.filter((item) => item !== slug));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError("");

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setError("Assignment title must be at least 2 characters.");
      return;
    }
    if (selectedSlugs.length === 0) {
      setError("Select at least one topic.");
      return;
    }
    if (selectedSlugs.length > MAX_TOPICS) {
      setError(`Select at most ${MAX_TOPICS} topics.`);
      return;
    }

    let dueAt: string | null;
    if (mode === "edit" && dueLocal === initialDueLocal) {
      dueAt = assignment?.dueAt ?? null;
    } else if (dueLocal.trim()) {
      const parsed = new Date(dueLocal);
      if (Number.isNaN(parsed.getTime())) {
        setError("Enter a valid due date and time, or leave it blank.");
        return;
      }
      dueAt = parsed.toISOString();
    } else {
      dueAt = null;
    }

    const trimmedDescription = description.trim();
    setSubmitting(true);
    try {
      const endpoint =
        mode === "create"
          ? `/api/workspaces/${encodeURIComponent(workspaceId)}/assignments`
          : `/api/workspaces/${encodeURIComponent(workspaceId)}/assignments/${encodeURIComponent(assignment?.id ?? "")}`;
      const response = await fetch(endpoint, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          description: trimmedDescription.length > 0 ? trimmedDescription : null,
          topicSlugs: selectedSlugs,
          dueAt,
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (!response.ok || !payload?.ok) {
        setError(payload?.error || "Could not save the assignment. Try again.");
        return;
      }

      if (mode === "create") {
        setTitle("");
        setDescription("");
        setDueLocal("");
        setSelectedSlugs([]);
        setSearch("");
      }
      onSaved(mode === "create" ? "Assignment created." : "Assignment updated.");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-2 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
  const labelClass =
    "text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby={headingId}
      className="glass-card min-w-0 space-y-4 rounded-2xl border border-border p-5"
    >
      <div>
        <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
          {mode === "create" ? "New assignment" : "Edit assignment"}
        </p>
        <h2
          id={headingId}
          className="mt-1 break-words text-lg font-bold tracking-tight text-foreground"
        >
          {mode === "create" ? "Create an assignment" : "Update assignment details"}
        </h2>
      </div>

      <div>
        <label htmlFor={titleId} className={labelClass}>
          Title
        </label>
        <input
          id={titleId}
          name="title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={MAX_TITLE_LENGTH}
          placeholder="e.g. Practice React hooks"
          autoComplete="off"
          className={`${inputClass} h-10`}
        />
      </div>

      <div>
        <label htmlFor={descriptionId} className={labelClass}>
          Description{" "}
          <span className="normal-case tracking-normal">(optional)</span>
        </label>
        <textarea
          id={descriptionId}
          name="description"
          rows={2}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={MAX_DESCRIPTION_LENGTH}
          placeholder="What should members do?"
          className={`${inputClass} resize-y py-2`}
        />
      </div>

      <div className="max-w-sm">
        <label htmlFor={dueId} className={labelClass}>
          Due date &amp; time{" "}
          <span className="normal-case tracking-normal">(optional)</span>
        </label>
        <input
          id={dueId}
          name="dueAt"
          type="datetime-local"
          value={dueLocal}
          onChange={(event) => setDueLocal(event.target.value)}
          className={`${inputClass} h-10`}
        />
        <p className="mt-1.5 text-xs text-muted-foreground">
          Leave blank for no deadline. New due dates must be in the future.
        </p>
      </div>

      <fieldset className="min-w-0 space-y-2.5">
        <legend className={labelClass}>
          Topics{" "}
          <span className="normal-case tracking-normal">
            ({selectedSlugs.length}/{MAX_TOPICS})
          </span>
        </legend>

        {selectedTopics.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Selected topics">
            {selectedTopics.map((topic) => (
              <li key={topic.slug} className="max-w-full">
                <button
                  type="button"
                  onClick={() => removeTopic(topic.slug)}
                  aria-label={`Remove ${topic.name}`}
                  className="focus-ring inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <span className="max-w-[220px] truncate">{topic.name}</span>
                  <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id={searchId}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search active topics by name, slug, or domain"
            aria-label="Search topics"
            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          />
        </div>

        <div
          className="max-h-52 overflow-y-auto rounded-lg border border-border bg-background/50 p-1"
          role="group"
          aria-label="Available topics"
        >
          {filteredTopics.length === 0 ? (
            <p className="px-2 py-3 text-xs text-muted-foreground">
              {query ? "No matching topics." : "All active topics are selected."}
            </p>
          ) : (
            <ul className="space-y-0.5">
              {filteredTopics.map((topic) => (
                <li
                  key={topic.slug}
                  className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-foreground">
                      {topic.name}
                    </span>
                    <span className="block truncate font-mono text-[10px] text-muted-foreground">
                      {topic.slug} · {topic.domain}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => addTopic(topic.slug)}
                    disabled={selectedSlugs.length >= MAX_TOPICS}
                    aria-label={`Add ${topic.name}`}
                    className="focus-ring inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-semibold text-foreground transition-colors hover:bg-secondary/60 disabled:pointer-events-none disabled:opacity-40"
                  >
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    Add
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Choose 1–{MAX_TOPICS} active topics. Members complete the assignment when they finish
          every topic.
        </p>
      </fieldset>

      {error ? (
        <p
          role="alert"
          className="break-words rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
        >
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {submitting ? (
            <Loader2
              className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          ) : null}
          {submitting
            ? "Saving…"
            : mode === "create"
              ? "Create assignment"
              : "Save changes"}
        </button>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="focus-ring inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50 disabled:opacity-50"
          >
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}
