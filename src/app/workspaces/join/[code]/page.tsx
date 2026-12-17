import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Ticket } from "lucide-react";
import { JoinWorkspacePanel } from "@/components/workspaces/JoinWorkspacePanel";
import { WorkspaceStatusCard } from "@/components/workspaces/WorkspaceStatusCard";
import { getSessionUser } from "@/lib/auth-server";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import { normalizeInviteCode } from "@/lib/workspaces";

export const metadata: Metadata = {
  title: "Join a workspace - CSCosmos",
  description: "Accept a free CSCosmos classroom or team workspace invite.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function JoinShell({ children }: { children: ReactNode }) {
  return (
    <div className="py-10 md:py-12">
      <div className="page-container max-w-2xl space-y-6 md:space-y-8">
        <header className="min-w-0 space-y-3">
          <p className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-primary/70">
            <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
            Workspace invite
          </p>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            Join a workspace
          </h1>
          <p className="text-muted-foreground">
            Classroom and team workspaces are free — join to see shared assignments and track
            progress together.
          </p>
        </header>
        {children}
      </div>
    </div>
  );
}

export default async function JoinWorkspacePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  if (!isDatabaseConfigured()) {
    return (
      <JoinShell>
        <WorkspaceStatusCard
          variant="unavailable"
          title="Workspaces are unavailable right now"
          description="The workspace service isn't configured on this deployment. Try again later."
        >
          <Link
            href="/"
            className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
          >
            Back to CSCosmos
          </Link>
        </WorkspaceStatusCard>
      </JoinShell>
    );
  }

  const normalized = normalizeInviteCode(code);
  if (!normalized) {
    return (
      <JoinShell>
        <WorkspaceStatusCard
          variant="invalid-invite"
          title="Invalid invite link"
          description="This invite link is incomplete or invalid. Ask the workspace leader to share a fresh invite link."
        >
          <Link
            href="/"
            className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
          >
            Back to CSCosmos
          </Link>
        </WorkspaceStatusCard>
      </JoinShell>
    );
  }

  const user = await getSessionUser();
  let workspace: { name: string; description: string | null } | null = null;
  let unavailable = false;

  try {
    const result = await getPool().query<{ name: string; description: string | null }>(
      "SELECT name, description FROM cscosmos_workspaces WHERE invite_code = $1",
      [normalized]
    );
    workspace = result.rows[0] ?? null;
  } catch (error) {
    console.error("[workspaces] invite lookup failed:", error);
    unavailable = true;
  }

  if (unavailable) {
    return (
      <JoinShell>
        <WorkspaceStatusCard
          variant="unavailable"
          title="Workspaces are unavailable right now"
          description="We couldn't check this invite link. Please try again in a moment."
        >
          <Link
            href="/"
            className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
          >
            Back to CSCosmos
          </Link>
        </WorkspaceStatusCard>
      </JoinShell>
    );
  }

  if (!workspace) {
    return (
      <JoinShell>
        <WorkspaceStatusCard
          variant="invalid-invite"
          title="Invite not found"
          description="This invite link is invalid or no longer active. Ask the workspace leader for a new link."
        >
          <Link
            href="/"
            className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
          >
            Back to CSCosmos
          </Link>
        </WorkspaceStatusCard>
      </JoinShell>
    );
  }

  return (
    <JoinShell>
      <section className="glass-card relative min-w-0 overflow-hidden rounded-2xl border p-6 md:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
        />
        <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
          Workspace
        </p>
        <h2 className="mt-2 break-words text-2xl font-black tracking-tight text-foreground md:text-3xl">
          {workspace.name}
        </h2>
        {workspace.description ? (
          <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">
            {workspace.description}
          </p>
        ) : (
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Join this workspace to see shared assignments and track progress together.
          </p>
        )}
        <div className="mt-6 border-t border-border/70 pt-5">
          {user ? (
            <JoinWorkspacePanel inviteCode={normalized} />
          ) : (
            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Sign in to join this workspace. It&apos;s free — no billing or paywall. After
                signing in, reopen this invite link to accept.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/login"
                  className="focus-ring inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
                >
                  Sign in to join
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/"
                  className="focus-ring inline-flex h-11 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50"
                >
                  Back to CSCosmos
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </JoinShell>
  );
}
