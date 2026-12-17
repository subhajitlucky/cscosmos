import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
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

const LEARNING_TOOLS = [
  { href: "/mastery", label: "Mastery" },
  { href: "/arena", label: "Arena" },
  { href: "/assessments", label: "Assessments" },
  { href: "/revision", label: "Revision" },
  { href: "/rooms", label: "Rooms" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/notes", label: "Notes" },
] as const;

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
    <div className="csc-page">
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <p className="csc-kicker csc-rise">My learning</p>
          <h1 className="csc-page-title csc-rise csc-rise-1 mt-5">Progress</h1>
          <p className="csc-lede csc-rise csc-rise-2 mt-5 text-base">
            Streaks, completed topics, and domain mastery — saved locally, synced when you
            sign in.
          </p>
        </div>
        {user && (
          <div className="flex max-w-full flex-wrap items-center gap-x-3 gap-y-2 text-sm text-[var(--csc-muted)] lg:justify-end">
            <span className="min-w-0 break-words">
              Signed in as{" "}
              <span className="font-medium text-foreground">{user.email}</span>
            </span>
            <form action="/api/auth/logout" method="post" className="shrink-0">
              <button
                type="submit"
                className="focus-ring inline-flex h-10 items-center rounded-full border border-[var(--csc-line-strong)] px-4 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface)]"
              >
                Sign out
              </button>
            </form>
          </div>
        )}
      </header>

      <nav aria-label="Learning tools" className="mt-8 border-y border-[var(--csc-line)]">
        <ul className="flex flex-wrap items-center gap-x-6">
          {LEARNING_TOOLS.map((tool) => (
            <li key={tool.href}>
              <Link
                href={tool.href}
                className="focus-ring group inline-flex min-h-[48px] items-center gap-1.5 rounded-sm text-sm font-medium text-[var(--csc-muted)] transition-colors hover:text-foreground"
              >
                {tool.label}
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-[var(--csc-muted)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-10 space-y-12 md:mt-12 md:space-y-16">
        <ProgressOverview loggedIn={Boolean(user)} />

        {!user && (
          <section
            aria-label="Sign in to sync"
            className="flex flex-col gap-5 border-y border-[var(--csc-line)] py-7 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="max-w-xl">
              <p className="text-base font-semibold text-foreground">
                Learning locally on this device
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--csc-muted)]">
                Sign in to sync progress, bookmarks, and notes across devices, appear on the
                optional leaderboard, and claim certificates.
              </p>
            </div>
            <Link
              href="/login"
              className="csc-btn csc-btn-primary focus-ring h-11 min-h-0 shrink-0 px-5 text-xs"
            >
              Sign in
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </section>
        )}

        <section aria-labelledby="progress-breakdown-heading" className="space-y-5">
          <div>
            <p className="text-xs font-medium text-[var(--csc-muted)]">Breakdown</p>
            <h2
              id="progress-breakdown-heading"
              className="display mt-1.5 text-[clamp(1.9rem,3vw,2.5rem)] font-extrabold leading-[0.98] text-foreground"
            >
              Progress breakdown
            </h2>
          </div>
          <ProgressDashboard loggedIn={Boolean(user)} />
        </section>

        {user && (
          <section aria-labelledby="certificates-heading" className="space-y-5">
            <div>
              <p className="text-xs font-medium text-[var(--csc-muted)]">Credentials</p>
              <h2
                id="certificates-heading"
                className="display mt-1.5 text-[clamp(1.9rem,3vw,2.5rem)] font-extrabold leading-[0.98] text-foreground"
              >
                Certificates
              </h2>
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
