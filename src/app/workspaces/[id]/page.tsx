import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { WorkspaceDashboard } from "@/components/workspaces/WorkspaceDashboard";
import { WorkspaceStatusCard } from "@/components/workspaces/WorkspaceStatusCard";
import { getSessionUser } from "@/lib/auth-server";
import { isDatabaseConfigured } from "@/lib/db";
import { getActiveTopicCatalog, isUuidString } from "@/lib/workspaces";

export const metadata: Metadata = {
  title: "Workspace - CSCosmos",
  description: "Workspace assignments, members, and progress analytics.",
};

export const dynamic = "force-dynamic";

function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <div className="py-10 md:py-12">
      <div className="page-container max-w-3xl space-y-6">
        <header className="min-w-0 space-y-2">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-primary/70">
            Workspace
          </p>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            Workspace dashboard
          </h1>
        </header>
        {children}
      </div>
    </div>
  );
}

export default async function WorkspaceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isDatabaseConfigured()) {
    return (
      <DashboardShell>
        <WorkspaceStatusCard
          variant="unavailable"
          title="Workspaces are unavailable right now"
          description="The workspace service isn't configured on this deployment. Try again later, or keep learning locally."
        >
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/progress"
              className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
            >
              Open progress
            </Link>
            <Link
              href="/"
              className="focus-ring inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50"
            >
              Back to CSCosmos
            </Link>
          </div>
        </WorkspaceStatusCard>
      </DashboardShell>
    );
  }

  const user = await getSessionUser();
  if (!user) {
    return (
      <DashboardShell>
        <WorkspaceStatusCard
          variant="signin"
          title="Sign in to open this workspace"
          description="Workspace dashboards are free and available to signed-in members. Sign in, then reopen this workspace from your workspaces hub."
        >
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/login"
              className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
            >
              Sign in — it&apos;s free
            </Link>
            <Link
              href="/"
              className="focus-ring inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50"
            >
              Back to CSCosmos
            </Link>
          </div>
        </WorkspaceStatusCard>
      </DashboardShell>
    );
  }

  if (!isUuidString(id)) {
    return (
      <DashboardShell>
        <WorkspaceStatusCard
          variant="not-found"
          title="Workspace not found"
          description="That workspace link doesn't look right. Ask the workspace leader for a fresh invite link, or check your workspaces hub."
        >
          <Link
            href="/workspaces"
            className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
          >
            Back to workspaces
          </Link>
        </WorkspaceStatusCard>
      </DashboardShell>
    );
  }

  return (
    <div className="py-10 md:py-12">
      <div className="page-container">
        <WorkspaceDashboard
          workspaceId={id}
          topicCatalog={getActiveTopicCatalog()}
        />
      </div>
    </div>
  );
}
