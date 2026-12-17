"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock,
  Download,
  Pencil,
  RefreshCw,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  ApiErrorResponse,
  TopicCatalogEntry,
  WorkspaceAssignmentDto,
  WorkspaceDetailResponse,
} from "@/lib/workspaces";
import { RoleBadge } from "./RoleBadge";
import { CopyInviteLinkButton } from "./CopyInviteLinkButton";
import { ConfirmButton } from "./ConfirmButton";
import { AssignmentForm } from "./AssignmentForm";
import { WorkspaceStatusCard } from "./WorkspaceStatusCard";

type ApiPayload<T> = Partial<T> & Partial<ApiErrorResponse>;
type LoadErrorKind = "unauthorized" | "not-found" | "unavailable" | "generic";
type FetchDetailResult =
  | { ok: true; data: WorkspaceDetailResponse }
  | { ok: false; kind: LoadErrorKind; message: string };

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatJoinedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function formatDueCountdown(iso: string, nowMs: number): string {
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time) || nowMs <= 0) return "";
  const diff = time - nowMs;
  const abs = Math.abs(diff);
  const minutes = Math.round(abs / 60_000);
  if (minutes < 1) return diff >= 0 ? "due now" : "just past due";
  if (minutes < 60) return diff >= 0 ? `in ${minutes} min` : `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return diff >= 0 ? `in ${hours} h` : `${hours} h ago`;
  const days = Math.round(hours / 24);
  return diff >= 0 ? `in ${days} d` : `${days} d ago`;
}

function BackLink() {
  return (
    <Link
      href="/workspaces"
      className="focus-ring inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
      All workspaces
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <div className="space-y-3">
        <div className="h-4 w-28 animate-pulse rounded bg-secondary motion-reduce:animate-none" />
        <div className="h-10 w-2/3 max-w-md animate-pulse rounded bg-secondary motion-reduce:animate-none" />
        <div className="h-4 w-1/2 max-w-sm animate-pulse rounded bg-secondary motion-reduce:animate-none" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className="h-24 animate-pulse rounded-2xl border border-border bg-card/60 motion-reduce:animate-none"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl border border-border bg-card/60 motion-reduce:animate-none" />
      <span className="sr-only">Loading workspace…</span>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  note,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-card/60 p-4">
      <p className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className="mt-2 text-2xl font-black leading-none tracking-tight text-foreground tabular-nums md:text-3xl">
        {value}
      </p>
      <p className="mt-1.5 break-words text-[11px] text-muted-foreground">{note}</p>
    </div>
  );
}

function ProgressBar({ percent, label }: { percent: number; label: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      aria-valuetext={`${clamped}%`}
      className="h-2 w-full overflow-hidden rounded-full bg-secondary"
    >
      <div
        className="h-full rounded-full bg-emerald-500 transition-[width] duration-500 motion-reduce:transition-none dark:bg-emerald-400"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

function DueBadge({ status }: { status: WorkspaceAssignmentDto["dueStatus"] }) {
  if (status === "none") return null;
  const styles = {
    overdue: {
      label: "Past due",
      className: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
    },
    "due-soon": {
      label: "Due soon",
      className: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200",
    },
    upcoming: {
      label: "Upcoming",
      className: "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-200",
    },
  } as const;
  const style = styles[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${style.className}`}
    >
      {style.label}
    </span>
  );
}

export function WorkspaceDashboard({
  workspaceId,
  topicCatalog,
}: {
  workspaceId: string;
  topicCatalog: ReadonlyArray<TopicCatalogEntry>;
}) {
  const router = useRouter();
  const [detail, setDetail] = useState<WorkspaceDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{
    kind: LoadErrorKind;
    message: string;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);
  const [origin, setOrigin] = useState("");
  const [nowMs, setNowMs] = useState(0);

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editingAssignmentId, setEditingAssignmentId] = useState<string | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    setNowMs(Date.now());
    const interval = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const fetchDetail = useCallback(async (): Promise<FetchDetailResult> => {
    try {
      const response = await fetch(`/api/workspaces/${encodeURIComponent(workspaceId)}`, {
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as ApiPayload<WorkspaceDetailResponse> | null;
      if (!response.ok || !payload?.ok) {
        if (response.status === 401) {
          return {
            ok: false,
            kind: "unauthorized",
            message: payload?.error || "Sign in to open this workspace.",
          };
        }
        if (response.status === 404) {
          return {
            ok: false,
            kind: "not-found",
            message: "This workspace was not found, or you are not a member.",
          };
        }
        if (response.status === 503) {
          return {
            ok: false,
            kind: "unavailable",
            message:
              payload?.error || "Workspaces are temporarily unavailable. Try again later.",
          };
        }
        return {
          ok: false,
          kind: "generic",
          message: payload?.error || "Could not load this workspace. Try again.",
        };
      }
      return { ok: true, data: payload as WorkspaceDetailResponse };
    } catch {
      return {
        ok: false,
        kind: "generic",
        message: "Network error. Could not load this workspace.",
      };
    }
  }, [workspaceId]);

  useEffect(() => {
    let active = true;
    setDetail(null);
    setLoadError(null);
    setLoading(true);
    void fetchDetail().then((result) => {
      if (!active) return;
      if (result.ok) {
        setDetail(result.data);
        setLoadError(null);
      } else {
        setDetail(null);
        setLoadError({ kind: result.kind, message: result.message });
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchDetail]);

  const retryLoad = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const result = await fetchDetail();
    if (result.ok) {
      setDetail(result.data);
      setLoadError(null);
    } else {
      setDetail(null);
      setLoadError({ kind: result.kind, message: result.message });
    }
    setLoading(false);
  }, [fetchDetail]);

  const reload = useCallback(async () => {
    setRefreshing(true);
    const result = await fetchDetail();
    if (result.ok) {
      setDetail(result.data);
      setLoadError(null);
    } else {
      setNotice({ tone: "error", message: result.message });
    }
    setRefreshing(false);
  }, [fetchDetail]);

  async function mutate(
    path: string,
    method: "POST" | "PATCH" | "DELETE",
    body?: unknown
  ): Promise<{ ok: true } | { ok: false; message: string }> {
    try {
      const response = await fetch(path, {
        method,
        ...(body !== undefined
          ? {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          : {}),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (!response.ok || !payload?.ok) {
        return { ok: false, message: payload?.error || "Request failed. Try again." };
      }
      return { ok: true };
    } catch {
      return { ok: false, message: "Network error. Try again." };
    }
  }

  const openEdit = () => {
    if (!detail) return;
    setEditName(detail.workspace.name);
    setEditDescription(detail.workspace.description ?? "");
    setEditError("");
    setEditing(true);
  };

  const handleEditSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingEdit) return;
    setEditError("");
    const trimmedName = editName.trim();
    if (trimmedName.length < 2) {
      setEditError("Workspace name must be at least 2 characters.");
      return;
    }
    setSavingEdit(true);
    const result = await mutate(
      `/api/workspaces/${encodeURIComponent(workspaceId)}`,
      "PATCH",
      {
        name: trimmedName,
        description: editDescription.trim().length > 0 ? editDescription.trim() : null,
      }
    );
    setSavingEdit(false);
    if (!result.ok) {
      setEditError(result.message);
      return;
    }
    setEditing(false);
    setNotice({ tone: "success", message: "Workspace details updated." });
    void reload();
  };

  const handleRegenerate = async () => {
    const result = await mutate(
      `/api/workspaces/${encodeURIComponent(workspaceId)}`,
      "PATCH",
      { action: "regenerate" }
    );
    if (!result.ok) {
      setNotice({ tone: "error", message: result.message });
      return;
    }
    setNotice({
      tone: "success",
      message: "Invite link regenerated. The previous invite link no longer works.",
    });
    void reload();
  };

  const handleDeleteWorkspace = async () => {
    const result = await mutate(
      `/api/workspaces/${encodeURIComponent(workspaceId)}`,
      "DELETE"
    );
    if (!result.ok) {
      setNotice({ tone: "error", message: result.message });
      return;
    }
    router.push("/workspaces");
    router.refresh();
  };

  const handleLeaveWorkspace = async () => {
    const result = await mutate(
      `/api/workspaces/${encodeURIComponent(workspaceId)}?action=leave`,
      "DELETE"
    );
    if (!result.ok) {
      setNotice({ tone: "error", message: result.message });
      return;
    }
    router.push("/workspaces");
    router.refresh();
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    const result = await mutate(
      `/api/workspaces/${encodeURIComponent(workspaceId)}/assignments/${encodeURIComponent(assignmentId)}`,
      "DELETE"
    );
    if (!result.ok) {
      setNotice({ tone: "error", message: result.message });
      return;
    }
    setNotice({ tone: "success", message: "Assignment deleted." });
    void reload();
  };

  const handleAssignmentSaved = (message: string) => {
    setEditingAssignmentId(null);
    setNotice({ tone: "success", message });
    void reload();
  };

  const viewerCompletedTopicSet = useMemo(
    () => new Set(detail?.viewer.completedTopicSlugs ?? []),
    [detail?.viewer.completedTopicSlugs]
  );
  const viewerCompletedAssignmentSet = useMemo(
    () => new Set(detail?.viewer.completedAssignmentIds ?? []),
    [detail?.viewer.completedAssignmentIds]
  );

  if (loading && !detail) return <DashboardSkeleton />;

  if (loadError) {
    if (loadError.kind === "not-found") {
      return (
        <div className="space-y-4">
          <BackLink />
          <WorkspaceStatusCard
            variant="not-found"
            title="Workspace not found"
            description="This workspace does not exist, or your account is not a member. Ask the workspace leader for a fresh invite link."
          >
            <Link
              href="/workspaces"
              className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
            >
              Back to workspaces
            </Link>
          </WorkspaceStatusCard>
        </div>
      );
    }
    if (loadError.kind === "unauthorized") {
      return (
        <div className="space-y-4">
          <BackLink />
          <WorkspaceStatusCard
            variant="signin"
            title="Sign in to open this workspace"
            description="Your session may have expired. Sign in again, then reopen this workspace from your workspaces hub."
          >
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/login"
                className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
              >
                Sign in
              </Link>
              <Link
                href="/workspaces"
                className="focus-ring inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50"
              >
                Back to workspaces
              </Link>
            </div>
          </WorkspaceStatusCard>
        </div>
      );
    }
    return (
      <div className="space-y-4">
        <BackLink />
        <WorkspaceStatusCard
          variant={loadError.kind === "unavailable" ? "unavailable" : "error"}
          title={
            loadError.kind === "unavailable"
              ? "Workspaces are temporarily unavailable"
              : "Could not load this workspace"
          }
          description={loadError.message}
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void retryLoad()}
              className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </button>
            <Link
              href="/workspaces"
              className="focus-ring inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50"
            >
              Back to workspaces
            </Link>
          </div>
        </WorkspaceStatusCard>
      </div>
    );
  }

  if (!detail) return <DashboardSkeleton />;

  const { workspace, permissions, assignments, leaderboard, dueCounts, analytics } =
    detail;
  const viewerRole = detail.viewerRole;
  const memberCount = analytics.memberCount;
  const inviteUrl = `${origin}/workspaces/join/${encodeURIComponent(workspace.inviteCode)}`;

  return (
    <div className="space-y-6 md:space-y-8">
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BackLink />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void reload()}
              disabled={refreshing}
              aria-busy={refreshing}
              className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin motion-reduce:animate-none" : ""}`}
                aria-hidden="true"
              />
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
            {permissions.canEditWorkspace ? (
              <button
                type="button"
                onClick={() => {
                  if (editing) {
                    setEditing(false);
                    setEditError("");
                  } else {
                    openEdit();
                  }
                }}
                aria-expanded={editing}
                className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                {editing ? "Close editor" : "Edit details"}
              </button>
            ) : null}
          </div>
        </div>

        <div className="min-w-0 max-w-3xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-primary/70">
              Workspace
            </p>
            <RoleBadge role={viewerRole} showLeader />
          </div>
          <h1 className="break-words text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            {workspace.name}
          </h1>
          {workspace.description ? (
            <p className="whitespace-pre-line break-words text-muted-foreground">
              {workspace.description}
            </p>
          ) : (
            <p className="text-sm italic text-muted-foreground">No description yet.</p>
          )}
        </div>

        <div className="glass-card min-w-0 rounded-2xl p-4 sm:p-5">
          <label
            htmlFor="workspace-invite-link"
            className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground"
          >
            Invite link
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              id="workspace-invite-link"
              type="text"
              readOnly
              value={inviteUrl}
              onFocus={(event) => event.currentTarget.select()}
              aria-describedby="workspace-invite-note"
              className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 font-mono text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
            <CopyInviteLinkButton inviteCode={workspace.inviteCode} />
          </div>
          <p
            id="workspace-invite-note"
            className="mt-2 break-words text-xs text-muted-foreground"
          >
            Code: <span className="font-mono text-foreground">{workspace.inviteCode}</span> ·
            Share this link with classmates or teammates. They&apos;ll sign in (free) to join.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {permissions.canRegenerateInvite ? (
            <ConfirmButton
              label="Regenerate invite"
              confirmLabel="Confirm regenerate"
              onConfirm={handleRegenerate}
              disabled={refreshing}
            />
          ) : null}
          {permissions.canDeleteWorkspace ? (
            <ConfirmButton
              label="Delete workspace"
              confirmLabel="Confirm delete"
              variant="danger"
              onConfirm={handleDeleteWorkspace}
              disabled={refreshing}
            />
          ) : null}
          {permissions.canLeaveWorkspace ? (
            <ConfirmButton
              label="Leave workspace"
              confirmLabel="Confirm leave"
              variant="danger"
              onConfirm={handleLeaveWorkspace}
              disabled={refreshing}
            />
          ) : null}
        </div>

        {editing && permissions.canEditWorkspace ? (
          <form
            onSubmit={handleEditSubmit}
            noValidate
            className="glass-card min-w-0 space-y-4 rounded-2xl border border-border p-5"
          >
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                Settings
              </p>
              <h2 className="mt-1 text-lg font-bold tracking-tight text-foreground">
                Edit workspace details
              </h2>
            </div>
            <div>
              <label
                htmlFor="workspace-edit-name"
                className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground"
              >
                Workspace name
              </label>
              <input
                id="workspace-edit-name"
                type="text"
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
                maxLength={80}
                autoComplete="off"
                className="mt-2 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              />
            </div>
            <div>
              <label
                htmlFor="workspace-edit-description"
                className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground"
              >
                Description{" "}
                <span className="normal-case tracking-normal">(optional)</span>
              </label>
              <textarea
                id="workspace-edit-description"
                rows={3}
                value={editDescription}
                onChange={(event) => setEditDescription(event.target.value)}
                maxLength={500}
                className="mt-2 w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              />
            </div>
            {editError ? (
              <p
                role="alert"
                className="break-words rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
              >
                {editError}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={savingEdit}
                aria-busy={savingEdit}
                className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {savingEdit ? "Saving…" : "Save changes"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setEditError("");
                }}
                disabled={savingEdit}
                className="focus-ring inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}
      </header>

      {notice ? (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm ${
            notice.tone === "error"
              ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
          }`}
        >
          <p className="min-w-0 break-words">{notice.message}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="focus-ring shrink-0 rounded p-0.5 hover:bg-foreground/5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <section
        aria-label="Workspace overview"
        className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4"
      >
        <StatCard
          icon={<Users className="h-3.5 w-3.5" aria-hidden="true" />}
          label="Members"
          value={String(analytics.memberCount)}
          note={memberCount === 1 ? "1 learner" : `${memberCount} learners`}
        />
        <StatCard
          icon={<ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />}
          label="Assignments"
          value={String(analytics.assignmentCount)}
          note={
            analytics.assignmentCount === 1
              ? "1 assignment"
              : `${analytics.assignmentCount} assignments`
          }
        />
        <StatCard
          icon={<TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />}
          label="Completion"
          value={`${analytics.overallCompletionPercent}%`}
          note={`${analytics.totalCompletions} of ${analytics.totalPossibleCompletions} completed`}
        />
        <StatCard
          icon={<Clock className="h-3.5 w-3.5" aria-hidden="true" />}
          label="Due soon"
          value={String(dueCounts.dueSoon)}
          note={
            dueCounts.overdue > 0
              ? `Next 7 days · ${dueCounts.overdue} past due`
              : "Next 7 days"
          }
        />
      </section>

      <Tabs defaultValue="assignments" className="space-y-4">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl border border-border bg-card/60 p-1 text-muted-foreground">
          <TabsTrigger
            value="assignments"
            className="focus-ring h-9 gap-1.5 rounded-lg px-3.5 text-xs font-semibold data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm sm:text-sm"
          >
            Assignments
            <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] tabular-nums">
              {analytics.assignmentCount}
            </span>
          </TabsTrigger>
          <TabsTrigger
            value="members"
            className="focus-ring h-9 gap-1.5 rounded-lg px-3.5 text-xs font-semibold data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm sm:text-sm"
          >
            Members
            <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] tabular-nums">
              {analytics.memberCount}
            </span>
          </TabsTrigger>
          <TabsTrigger
            value="analytics"
            className="focus-ring h-9 gap-1.5 rounded-lg px-3.5 text-xs font-semibold data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm sm:text-sm"
          >
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="assignments" className="space-y-4 focus-visible:outline-none">
          {permissions.canManageAssignments ? (
            <AssignmentForm
              workspaceId={workspaceId}
              mode="create"
              topicCatalog={topicCatalog}
              onSaved={handleAssignmentSaved}
            />
          ) : null}

          {assignments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/40 p-6 text-center md:p-8">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-secondary/40 text-muted-foreground">
                <ClipboardList className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-bold tracking-tight text-foreground">
                No assignments yet
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                {permissions.canManageAssignments
                  ? "Create the first assignment above to point members at topics and track completion together."
                  : "The workspace leader or an admin hasn't added any assignments yet. Check back soon."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {assignments.map((assignment) => {
                if (
                  editingAssignmentId === assignment.id &&
                  permissions.canManageAssignments
                ) {
                  return (
                    <AssignmentForm
                      key={`edit-${assignment.id}`}
                      workspaceId={workspaceId}
                      mode="edit"
                      assignment={assignment}
                      topicCatalog={topicCatalog}
                      onSaved={handleAssignmentSaved}
                      onCancel={() => setEditingAssignmentId(null)}
                    />
                  );
                }

                const selfCompleted = viewerCompletedAssignmentSet.has(assignment.id);
                const selfCompletedTopics = assignment.topicSlugs.filter((slug) =>
                  viewerCompletedTopicSet.has(slug)
                ).length;
                const practiceTarget =
                  assignment.topics.find(
                    (topic) =>
                      topic.canonicalPath && !viewerCompletedTopicSet.has(topic.slug)
                  ) ?? assignment.topics.find((topic) => topic.canonicalPath);

                return (
                  <article
                    key={assignment.id}
                    className="glass-card min-w-0 space-y-4 rounded-2xl p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-words text-lg font-bold leading-snug tracking-tight text-foreground">
                            {assignment.title}
                          </h3>
                          <DueBadge status={assignment.dueStatus} />
                        </div>
                        {assignment.description ? (
                          <p className="whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">
                            {assignment.description}
                          </p>
                        ) : null}
                        <p className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                          <CalendarClock
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          {assignment.dueAt ? (
                            <>
                              <time dateTime={assignment.dueAt}>
                                {formatDateTime(assignment.dueAt)}
                              </time>
                              {nowMs > 0 ? (
                                <span>· {formatDueCountdown(assignment.dueAt, nowMs)}</span>
                              ) : null}
                            </>
                          ) : (
                            "No due date"
                          )}
                        </p>
                      </div>
                      {permissions.canManageAssignments ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingAssignmentId(assignment.id)}
                            className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <ConfirmButton
                            label="Delete"
                            confirmLabel="Confirm delete"
                            variant="danger"
                            onConfirm={() => handleDeleteAssignment(assignment.id)}
                          />
                        </div>
                      ) : null}
                    </div>

                    <ul className="flex flex-wrap gap-2" aria-label="Assignment topics">
                      {assignment.topics.map((topic) => {
                        const done = viewerCompletedTopicSet.has(topic.slug);
                        const chipClass = `inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                          done
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
                            : "border-border bg-background text-foreground"
                        }`;
                        const inner = (
                          <>
                            {done ? (
                              <CheckCircle2
                                className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400"
                                aria-hidden="true"
                              />
                            ) : (
                              <Circle
                                className="h-3 w-3 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                              />
                            )}
                            <span className="max-w-[220px] truncate">{topic.name}</span>
                            {topic.canonicalPath ? (
                              <ArrowUpRight
                                className="h-3 w-3 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                              />
                            ) : null}
                          </>
                        );
                        return (
                          <li key={topic.slug} className="max-w-full">
                            {topic.canonicalPath ? (
                              <Link
                                href={topic.canonicalPath}
                                className={`${chipClass} focus-ring hover:bg-secondary/60`}
                              >
                                {inner}
                              </Link>
                            ) : (
                              <span className={chipClass}>{inner}</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>

                    <div className="space-y-2 border-t border-border/70 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-foreground">
                          Workspace progress
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          {assignment.completedCount} of {memberCount}{" "}
                          {memberCount === 1 ? "member" : "members"} · {assignment.percent}%
                        </span>
                      </div>
                      <ProgressBar
                        percent={assignment.percent}
                        label={`${assignment.title} workspace completion`}
                      />
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold ${
                            selfCompleted
                              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
                              : "border-border bg-secondary/50 text-muted-foreground"
                          }`}
                        >
                          {selfCompleted ? (
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Circle className="h-3 w-3" aria-hidden="true" />
                          )}
                          {selfCompleted
                            ? "You completed this"
                            : `Your progress: ${selfCompletedTopics}/${assignment.topicSlugs.length} topics`}
                        </span>
                        {practiceTarget?.canonicalPath ? (
                          <Link
                            href={practiceTarget.canonicalPath}
                            aria-label={`Practice topic: ${practiceTarget.name}`}
                            className="focus-ring inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold text-foreground underline-offset-4 transition-colors hover:underline"
                          >
                            Practice topic
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="members" className="space-y-4 focus-visible:outline-none">
          <section className="glass-card min-w-0 space-y-4 rounded-2xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold tracking-tight text-foreground">
                  Private leaderboard
                </h2>
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                  Only members of this workspace can see this table. Emails are never shown —
                  each member appears as a deterministic alias derived from their account ID.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-secondary/40 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                <Users className="h-3 w-3" aria-hidden="true" />
                {leaderboard.length} {leaderboard.length === 1 ? "member" : "members"}
              </span>
            </div>

            <div
              className="-mx-1 overflow-x-auto px-1 pb-1"
              tabIndex={0}
              role="region"
              aria-label="Workspace members leaderboard table, scroll horizontally if needed"
            >
              <div className="min-w-[640px] overflow-hidden rounded-xl border border-border">
                <table className="w-full border-collapse text-left text-sm">
                  <caption className="sr-only">
                    Workspace members sorted by completed assignments, then join date, then
                    alias.
                  </caption>
                  <thead className="bg-secondary/40">
                    <tr className="border-b border-border text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
                      <th scope="col" className="px-3 py-3 font-medium sm:px-4">
                        #
                      </th>
                      <th scope="col" className="px-3 py-3 font-medium sm:px-4">
                        Member
                      </th>
                      <th scope="col" className="px-3 py-3 font-medium sm:px-4">
                        Role
                      </th>
                      <th
                        scope="col"
                        className="px-3 py-3 text-right font-medium sm:px-4"
                      >
                        Topics done
                      </th>
                      <th
                        scope="col"
                        className="px-3 py-3 text-right font-medium sm:px-4"
                      >
                        Assignments
                      </th>
                      <th
                        scope="col"
                        className="px-3 py-3 text-right font-medium sm:px-4"
                      >
                        Overall
                      </th>
                      <th scope="col" className="px-3 py-3 font-medium sm:px-4">
                        Joined
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((entry) => (
                      <tr
                        key={entry.memberId}
                        className={`border-b border-border/70 last:border-0 ${
                          entry.isSelf ? "bg-secondary/30" : ""
                        }`}
                      >
                        <td className="px-3 py-3 font-mono text-xs tabular-nums text-muted-foreground sm:px-4">
                          {entry.rank}
                        </td>
                        <td className="px-3 py-3 sm:px-4">
                          <span className="inline-flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-xs font-semibold text-foreground sm:text-sm">
                              {entry.alias}
                            </span>
                            {entry.isSelf ? (
                              <span className="rounded-full border border-border bg-background px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                                You
                              </span>
                            ) : null}
                            {entry.role === "owner" ? (
                              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-800 dark:text-amber-200">
                                Leader
                              </span>
                            ) : null}
                          </span>
                        </td>
                        <td className="px-3 py-3 sm:px-4">
                          <RoleBadge role={entry.role} />
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-foreground sm:px-4">
                          {entry.completedTopicsCount}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-foreground sm:px-4">
                          {entry.assignmentsCompletedCount} / {analytics.assignmentCount}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold tabular-nums text-foreground sm:px-4">
                          {entry.completionPercent}%
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground sm:px-4">
                          {formatJoinedDate(entry.joinedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              “Topics done” counts all CSCosmos topics each member has completed, including
              topics beyond workspace assignments. Members update their progress from their own
              learning pages, then anyone can refresh this dashboard.
            </p>
          </section>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4 focus-visible:outline-none">
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="glass-card min-w-0 space-y-4 rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold tracking-tight text-foreground">
                    Workspace completion
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Across every member and assignment, {analytics.totalCompletions} of{" "}
                    {analytics.totalPossibleCompletions} member-assignment pairs are complete.
                  </p>
                </div>
                <span className="text-3xl font-black tabular-nums tracking-tight text-foreground">
                  {analytics.overallCompletionPercent}%
                </span>
              </div>
              <ProgressBar
                percent={analytics.overallCompletionPercent}
                label="Overall workspace completion"
              />
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-background/40 p-3">
                  <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    Upcoming
                  </dt>
                  <dd className="mt-1 text-xl font-black tabular-nums text-foreground">
                    {dueCounts.upcoming}
                  </dd>
                </div>
                <div className="rounded-xl border border-border bg-background/40 p-3">
                  <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    Due soon
                  </dt>
                  <dd className="mt-1 text-xl font-black tabular-nums text-foreground">
                    {dueCounts.dueSoon}
                  </dd>
                </div>
                <div className="rounded-xl border border-border bg-background/40 p-3">
                  <dt className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    Past due
                  </dt>
                  <dd className="mt-1 text-xl font-black tabular-nums text-foreground">
                    {dueCounts.overdue}
                  </dd>
                </div>
              </dl>
              {dueCounts.nextDueAt ? (
                <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                  Next deadline:{" "}
                  <time dateTime={dueCounts.nextDueAt} className="font-medium text-foreground">
                    {formatDateTime(dueCounts.nextDueAt)}
                  </time>
                </p>
              ) : null}
            </section>

            <section className="glass-card min-w-0 space-y-4 rounded-2xl p-5">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-foreground">
                  Export analytics
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Download a CSV with member aliases, completion counts, and per-assignment
                  status for your records.
                </p>
              </div>
              {permissions.canExport ? (
                <>
                  <a
                    href={`/api/workspaces/${encodeURIComponent(workspaceId)}/export`}
                    download
                    className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Export CSV
                  </a>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    CSV includes member aliases only — never emails. Export is available to
                    workspace owners and admins.
                  </p>
                </>
              ) : (
                <p className="rounded-lg border border-border bg-background/50 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                  Only workspace owners and admins can export analytics. You can still view the
                  completion summaries here.
                </p>
              )}
            </section>
          </div>

          <section className="glass-card min-w-0 space-y-4 rounded-2xl p-5">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                Per-assignment completion
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                How many members have completed every topic in each assignment.
              </p>
            </div>
            {assignments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No assignments yet — completion will appear here once assignments are added.
              </p>
            ) : (
              <ul className="space-y-4">
                {assignments.map((assignment) => (
                  <li key={assignment.id} className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="min-w-0 break-words font-semibold text-foreground">
                        {assignment.title}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {assignment.completedCount} / {memberCount}{" "}
                        {memberCount === 1 ? "member" : "members"} · {assignment.percent}%
                      </span>
                    </div>
                    <ProgressBar
                      percent={assignment.percent}
                      label={`${assignment.title} completion`}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </TabsContent>
      </Tabs>
    </div>
  );
}
