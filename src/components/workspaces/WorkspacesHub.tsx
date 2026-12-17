"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ClipboardList,
  Loader2,
  Plus,
  PlusCircle,
  RefreshCw,
  Ticket,
  Users,
  X,
} from "lucide-react";
import type {
  ApiErrorResponse,
  CreateWorkspaceResponse,
  JoinWorkspaceResponse,
  WorkspaceListResponse,
  WorkspaceSummary,
} from "@/lib/workspaces";
import { RoleBadge } from "./RoleBadge";
import { CopyInviteLinkButton } from "./CopyInviteLinkButton";
import { WorkspaceStatusCard } from "./WorkspaceStatusCard";

type ApiPayload<T> = Partial<T> & Partial<ApiErrorResponse>;

function extractInviteCode(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  const urlMatch = trimmed.match(/\/workspaces\/join\/([^/?#\s]+)/i);
  const candidate = urlMatch ? (urlMatch[1] ?? "") : trimmed;
  return (candidate.split(/[?#\s]/)[0] ?? "").replace(/\/+$/g, "").toUpperCase();
}

export function WorkspacesHub() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{
    message: string;
    unavailable: boolean;
  } | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const [joinInput, setJoinInput] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState("");

  const [statusMessage, setStatusMessage] = useState("");

  const loadWorkspaces = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch("/api/workspaces", { cache: "no-store" });
      const payload = (await response.json().catch(() => null)) as ApiPayload<WorkspaceListResponse> | null;
      if (!response.ok || !payload?.ok) {
        setLoadError({
          message:
            payload?.error || "Could not load workspaces. Try again.",
          unavailable: response.status === 503,
        });
        return;
      }
      setWorkspaces(payload.workspaces ?? []);
    } catch {
      setLoadError({
        message: "Network error. Could not load workspaces.",
        unavailable: false,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaces();
  }, [loadWorkspaces]);

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (creating) return;
    setCreateError("");
    setStatusMessage("");
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setCreateError("Workspace name must be at least 2 characters.");
      return;
    }
    setCreating(true);
    try {
      const response = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          description: description.trim().length > 0 ? description.trim() : null,
        }),
      });
      const payload = (await response.json().catch(() => null)) as ApiPayload<CreateWorkspaceResponse> | null;
      if (!response.ok || !payload?.ok || !payload.workspace) {
        setCreateError(payload?.error || "Could not create the workspace. Try again.");
        return;
      }
      const created = payload.workspace;
      setWorkspaces((previous) => [...previous, created]);
      setName("");
      setDescription("");
      setStatusMessage(
        `Workspace “${created.name}” created. Open its dashboard to share the invite link and add assignments.`
      );
    } catch {
      setCreateError("Network error. Try again.");
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (joining) return;
    setJoinError("");
    setStatusMessage("");
    const code = extractInviteCode(joinInput);
    if (!code) {
      setJoinError("Enter an invite code or paste an invite link.");
      return;
    }
    setJoining(true);
    try {
      const response = await fetch("/api/workspaces/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: code }),
      });
      const payload = (await response.json().catch(() => null)) as ApiPayload<JoinWorkspaceResponse> | null;
      if (!response.ok || !payload?.ok || !payload.workspace) {
        setJoinError(
          payload?.error || "Could not join that workspace. Check the invite code and try again."
        );
        return;
      }
      router.push(`/workspaces/${payload.workspace.id}`);
    } catch {
      setJoinError("Network error. Try again.");
    } finally {
      setJoining(false);
    }
  };

  const labelClass =
    "text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground";
  const inputClass =
    "mt-2 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

  return (
    <div className="space-y-6 md:space-y-8">
      {statusMessage ? (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-800 dark:text-emerald-200"
        >
          <p className="min-w-0 break-words">{statusMessage}</p>
          <button
            type="button"
            onClick={() => setStatusMessage("")}
            aria-label="Dismiss message"
            className="focus-ring shrink-0 rounded p-0.5 hover:bg-emerald-500/10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section
          aria-labelledby="create-workspace-heading"
          className="glass-card min-w-0 rounded-2xl p-5 sm:p-6"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/40 text-foreground">
              <PlusCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="create-workspace-heading"
                className="text-lg font-bold tracking-tight text-foreground"
              >
                Create a workspace
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Start a classroom or team space. You&apos;ll be the workspace leader and can
                invite others with a link.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreate} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="workspace-name" className={labelClass}>
                Workspace name
              </label>
              <input
                id="workspace-name"
                name="name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                placeholder="e.g. CS 101 — Section A"
                autoComplete="off"
                className={`${inputClass} h-10`}
              />
              <p className="mt-1.5 text-xs text-muted-foreground">
                2–80 characters. Shown to everyone you invite.
              </p>
            </div>
            <div>
              <label htmlFor="workspace-description" className={labelClass}>
                Description{" "}
                <span className="normal-case tracking-normal">(optional)</span>
              </label>
              <textarea
                id="workspace-description"
                name="description"
                rows={2}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={500}
                placeholder="What is this workspace for?"
                className={`${inputClass} resize-y py-2`}
              />
            </div>
            {createError ? (
              <p
                role="alert"
                className="break-words rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
              >
                {createError}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={creating}
              aria-busy={creating}
              className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {creating ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {creating ? "Creating…" : "Create workspace"}
            </button>
          </form>
        </section>

        <section
          aria-labelledby="join-workspace-heading"
          className="glass-card min-w-0 rounded-2xl p-5 sm:p-6"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/40 text-foreground">
              <Ticket className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="join-workspace-heading"
                className="text-lg font-bold tracking-tight text-foreground"
              >
                Join with an invite
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Have an invite code or link from a class or team? Join their workspace here.
              </p>
            </div>
          </div>

          <form onSubmit={handleJoin} className="mt-5 space-y-4" noValidate>
            <div>
              <label htmlFor="join-invite-code" className={labelClass}>
                Invite code or invite link
              </label>
              <input
                id="join-invite-code"
                name="inviteCode"
                type="text"
                value={joinInput}
                onChange={(event) => setJoinInput(event.target.value)}
                placeholder="ABCD2345 or https://…/workspaces/join/ABCD2345"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                className={`${inputClass} h-10 font-mono`}
              />
              <p className="mt-1.5 text-xs text-muted-foreground">
                Invite links open a preview page where you can join in one click.
              </p>
            </div>
            {joinError ? (
              <p
                role="alert"
                className="break-words rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
              >
                {joinError}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={joining}
              aria-busy={joining}
              className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 disabled:opacity-50"
            >
              {joining ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {joining ? "Joining…" : "Join workspace"}
            </button>
          </form>
        </section>
      </div>

      <section aria-labelledby="your-workspaces-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
              Memberships
            </p>
            <h2
              id="your-workspaces-heading"
              className="mt-1 text-xl font-bold tracking-tight text-foreground"
            >
              Your workspaces
            </h2>
          </div>
          {!loading && !loadError ? (
            <span className="text-xs tabular-nums text-muted-foreground">
              {workspaces.length} {workspaces.length === 1 ? "workspace" : "workspaces"}
            </span>
          ) : null}
        </div>

        {loading ? (
          <div
            className="grid gap-4 md:grid-cols-2"
            role="status"
            aria-live="polite"
          >
            {[0, 1].map((index) => (
              <div
                key={index}
                className="h-44 animate-pulse rounded-2xl border border-border bg-card/60 motion-reduce:animate-none"
              />
            ))}
            <span className="sr-only">Loading workspaces…</span>
          </div>
        ) : loadError ? (
          <WorkspaceStatusCard
            variant={loadError.unavailable ? "unavailable" : "error"}
            title={
              loadError.unavailable
                ? "Workspaces are temporarily unavailable"
                : "Could not load your workspaces"
            }
            description={loadError.message}
          >
            <button
              type="button"
              onClick={() => void loadWorkspaces()}
              className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </button>
          </WorkspaceStatusCard>
        ) : workspaces.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/40 p-6 text-center md:p-8">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-secondary/40 text-muted-foreground">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-lg font-bold tracking-tight text-foreground">
              No workspaces yet
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Create a classroom or team workspace above, or join one with an invite code or
              invite link. Workspaces are free — no billing.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {workspaces.map((workspace) => (
              <li key={workspace.id} className="min-w-0">
                <article className="glass-card flex h-full min-w-0 flex-col gap-4 rounded-2xl p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="min-w-0 break-words text-lg font-bold leading-snug tracking-tight text-foreground">
                      {workspace.name}
                    </h3>
                    <RoleBadge role={workspace.role} showLeader />
                  </div>
                  {workspace.description ? (
                    <p className="whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">
                      {workspace.description}
                    </p>
                  ) : (
                    <p className="text-sm italic text-muted-foreground">No description yet.</p>
                  )}
                  <dl className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                    <div className="inline-flex items-center gap-1.5">
                      <dt className="sr-only">Members</dt>
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      <dd className="tabular-nums">
                        {workspace.memberCount}{" "}
                        {workspace.memberCount === 1 ? "member" : "members"}
                      </dd>
                    </div>
                    <div className="inline-flex items-center gap-1.5">
                      <dt className="sr-only">Assignments</dt>
                      <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                      <dd className="tabular-nums">
                        {workspace.assignmentCount}{" "}
                        {workspace.assignmentCount === 1 ? "assignment" : "assignments"}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                    <Link
                      href={`/workspaces/${workspace.id}`}
                      className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
                    >
                      Open dashboard
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <CopyInviteLinkButton inviteCode={workspace.inviteCode} />
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
