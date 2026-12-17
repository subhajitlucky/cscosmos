import type { Metadata } from "next";
import Link from "next/link";
import { Award, FileText, Target } from "lucide-react";
import { ProgressDashboard } from "@/components/learning/ProgressDashboard";
import {
  ProgressOverview,
  ProgressSettingsPanel,
} from "@/components/learning/ProgressOverview";
import CertificatePanel from "@/components/learning/CertificatePanel";
import { getSessionUser } from "@/lib/auth-server";
import { getPool, isDatabaseConfigured } from "@/lib/db";

export const metadata: Metadata = {
  title: "Progress - CSCosmos",
  description: "Your CSCosmos learning progress, streaks, and completed topics.",
};

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const user = await getSessionUser();
  let leaderboardOptIn = false;
  let completed = 0;
  let certificates: Array<{
    id: string;
    title: string;
    issued_at: string;
    certificate_type?: string | null;
    score?: number | null;
    max_score?: number | null;
    assessment_slug?: string | null;
  }> = [];

  if (user && isDatabaseConfigured()) {
    const [userResult, learningResult, certificateResult] = await Promise.all([
      getPool().query<{ leaderboard_opt_in: boolean }>(
        "SELECT leaderboard_opt_in FROM cscosmos_users WHERE id = $1",
        [user.id]
      ),
      getPool().query<{ completed: string[] }>(
        "SELECT completed FROM cscosmos_learning WHERE user_id = $1",
        [user.id]
      ),
      getPool().query<{
        id: string;
        title: string;
        issued_at: string;
        certificate_type: string | null;
        score: number | null;
        max_score: number | null;
        assessment_slug: string | null;
      }>(
        `SELECT id, title, issued_at, certificate_type, score, max_score, assessment_slug
         FROM cscosmos_certificates
         WHERE user_id = $1 ORDER BY issued_at DESC`,
        [user.id]
      ),
    ]);
    leaderboardOptIn = userResult.rows[0]?.leaderboard_opt_in ?? false;
    completed = learningResult.rows[0]?.completed?.length ?? 0;
    certificates = certificateResult.rows;
  }

  return (
    <div className="py-10 md:py-12">
      <div className="page-container space-y-6 md:space-y-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-2xl space-y-3">
            <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-primary/70">
              My Learning
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Progress
            </h1>
            <p className="text-muted-foreground">
              Completed topics, domain mastery, and streaks. Local-first by default; sign in
              to sync across devices.
            </p>
          </div>
          {user && (
            <div className="flex max-w-full flex-wrap items-center gap-3 rounded-xl border border-border bg-card/60 px-4 py-3">
              <p className="min-w-0 break-words text-sm text-muted-foreground">
                Signed in as{" "}
                <span className="font-medium text-foreground">{user.email}</span>
              </p>
              <form action="/api/auth/logout" method="post">
                <button
                  type="submit"
                  className="inline-flex h-9 items-center rounded-lg border border-border px-3.5 text-xs font-semibold text-foreground hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  Sign out
                </button>
              </form>
            </div>
          )}
        </header>

        <nav
          aria-label="Learning tools"
          className="flex flex-wrap items-center gap-2"
        >
          <Link
            href="/mastery"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card/60 px-4 text-xs font-semibold text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/50 focus-ring"
          >
            <Target className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
            Mastery &amp; daily plan
          </Link>
          <Link
            href="/arena"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card/60 px-4 text-xs font-semibold text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/50 focus-ring"
          >
            <Target className="h-3.5 w-3.5 text-sky-700 dark:text-sky-300" aria-hidden="true" />
            Adaptive Arena
          </Link>
          <Link
            href="/assessments"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card/60 px-4 text-xs font-semibold text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/50 focus-ring"
          >
            <Award className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
            Verified assessments
          </Link>
          <Link
            href="/revision"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card/60 px-4 text-xs font-semibold text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/50 focus-ring"
          >
            <FileText className="h-3.5 w-3.5 text-violet-700 dark:text-violet-300" aria-hidden="true" />
            Revision sheets
          </Link>
          <Link
            href="/rooms"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card/60 px-4 text-xs font-semibold text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/50 focus-ring"
          >
            <Target className="h-3.5 w-3.5 text-orange-700 dark:text-orange-300" aria-hidden="true" />
            Live study rooms
          </Link>
          <Link
            href="/portfolio"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card/60 px-4 text-xs font-semibold text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/50 focus-ring"
          >
            <Award className="h-3.5 w-3.5 text-rose-700 dark:text-rose-300" aria-hidden="true" />
            Skill portfolio
          </Link>
          <Link
            href="/notes"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card/60 px-4 text-xs font-semibold text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/50 focus-ring"
          >
            <FileText className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            Notes knowledge base
          </Link>
        </nav>

        <ProgressOverview loggedIn={Boolean(user)} />

        {!user && (
          <section
            aria-label="Sign in to sync"
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card/60 p-4 md:p-5"
          >
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-foreground">
                Learning locally on this device
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Sign in to back up progress, bookmarks, and notes, sync across devices, appear
                on the optional leaderboard, and claim certificates when eligible.
              </p>
            </div>
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Sign in
            </Link>
          </section>
        )}

        <section aria-labelledby="progress-breakdown-heading" className="space-y-4">
          <div>
            <h2
              id="progress-breakdown-heading"
              className="text-xl font-bold text-foreground"
            >
              Progress breakdown
            </h2>
            <p className="text-sm text-muted-foreground">
              Visual summary of your local learning state.
            </p>
          </div>
          <ProgressDashboard loggedIn={Boolean(user)} />
        </section>

        {user && (
          <section aria-labelledby="certificates-heading" className="space-y-4">
            <div>
              <h2 id="certificates-heading" className="text-xl font-bold text-foreground">
                Certificates
              </h2>
              <p className="text-sm text-muted-foreground">
                Claim and manage certificates for completed learning.
              </p>
            </div>
            <CertificatePanel completed={completed} certificates={certificates} />
          </section>
        )}

        <ProgressSettingsPanel
          loggedIn={Boolean(user)}
          leaderboardOptIn={leaderboardOptIn}
        />
      </div>
    </div>
  );
}
