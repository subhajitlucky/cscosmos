import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  ShieldCheck,
  Users,
} from "lucide-react";
import { WorkspacesHub } from "@/components/workspaces/WorkspacesHub";
import { WorkspaceStatusCard } from "@/components/workspaces/WorkspaceStatusCard";
import { getSessionUser } from "@/lib/auth-server";
import { isDatabaseConfigured } from "@/lib/db";

export const metadata: Metadata = {
  title: "Workspaces - CSCosmos",
  description:
    "Free classroom and team workspaces for shared assignments, private progress tracking, and CSV analytics.",
};

export const dynamic = "force-dynamic";

const SIGN_IN_FEATURES = [
  {
    icon: ClipboardList,
    title: "Shared assignments",
    description: "Pick 1–20 active topics per assignment and set optional due dates.",
  },
  {
    icon: BarChart3,
    title: "Private progress",
    description: "Members see alias-only leaderboards, never each other's emails.",
  },
  {
    icon: ShieldCheck,
    title: "Owner controls",
    description: "Owners and admins manage assignments, invite links, and CSV export.",
  },
];

export default async function WorkspacesPage() {
  const configured = isDatabaseConfigured();
  const user = configured ? await getSessionUser() : null;

  return (
    <div className="py-10 md:py-12">
      <div className="page-container space-y-6 md:space-y-8">
        <header className="min-w-0 max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-primary/70">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Classroom &amp; Teams
            </p>
            <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-emerald-800 dark:text-emerald-200">
              Free · no billing
            </span>
          </div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            Workspaces
          </h1>
          <p className="text-muted-foreground">
            Create a free classroom or team space, share assignments from the CSCosmos topic
            catalog, and track progress together with private, alias-only analytics.
          </p>
        </header>

        {!configured ? (
          <WorkspaceStatusCard
            variant="unavailable"
            title="Workspaces are unavailable right now"
            description="The workspace service isn't configured on this deployment. Your learning progress is still saved locally on this device."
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
        ) : !user ? (
          <WorkspaceStatusCard
            variant="signin"
            title="Sign in to open workspaces"
            description="Classroom and team workspaces are free — no billing or paywall. Use a passwordless magic link to create a workspace, join with an invite code, and track shared assignments."
          >
            <div className="grid gap-3 sm:grid-cols-3">
              {SIGN_IN_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="min-w-0 rounded-xl border border-border bg-background/50 p-3.5"
                  >
                    <Icon
                      className="h-4 w-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <p className="mt-2 text-sm font-semibold text-foreground">
                      {feature.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/login"
                className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
              >
                Sign in — it&apos;s free
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/progress"
                className="focus-ring inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50"
              >
                View local progress
              </Link>
            </div>
          </WorkspaceStatusCard>
        ) : (
          <WorkspacesHub />
        )}
      </div>
    </div>
  );
}
