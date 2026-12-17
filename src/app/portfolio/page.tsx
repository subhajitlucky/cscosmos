import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  Globe,
  History,
  LogIn,
  ServerOff,
  Sparkles,
} from "lucide-react";
import { PortfolioEditor } from "@/components/portfolio/PortfolioEditor";
import { getSessionUser } from "@/lib/auth-server";
import { isDatabaseConfigured } from "@/lib/db";

export const metadata: Metadata = {
  title: "Public Skill Portfolio - CSCosmos",
  description:
    "Publish a free public skill portfolio with verified certificates, a learning snapshot, mock interview reports, and an optional notes excerpt.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const SIGN_IN_FEATURES = [
  {
    icon: Award,
    title: "Verified credentials",
    description:
      "Feature up to six completion or assessment certificates with verify links and hosted Open Badge JSON.",
  },
  {
    icon: BarChart3,
    title: "Learning snapshot",
    description:
      "Show completed topics, domain coverage, and top topics directly from your synced progress.",
  },
  {
    icon: History,
    title: "Reports & notes",
    description:
      "Attach self-reported Mock Interview Studio reports, then optionally share a plain-text notes excerpt.",
  },
];

export default async function PortfolioPage() {
  const configured = isDatabaseConfigured();
  const user = configured ? await getSessionUser() : null;

  return (
    <div className="py-10 md:py-12">
      <div className="page-container space-y-6 md:space-y-8">
        <header className="min-w-0 max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-primary/70">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              Public Skill Portfolio
            </p>
            <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-emerald-800 dark:text-emerald-200">
              Free · no paywall
            </span>
          </div>
          <h1 className="break-words text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            Your public skill portfolio
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
            Turn your CSCosmos progress into one clean, shareable page at{" "}
            <span className="font-mono text-xs text-foreground">/u/your-handle</span>. Choose
            exactly what is public — verified credentials, a learning snapshot, self-reported mock
            interview reports, and an optional notes excerpt.
          </p>
        </header>

        {!configured ? (
          <section className="glass-card relative min-w-0 overflow-hidden rounded-2xl border p-6 md:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
            />
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300">
              <ServerOff className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 break-words text-2xl font-black tracking-tight text-foreground md:text-3xl">
              Portfolios are unavailable right now
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              The portfolio service isn&apos;t configured on this deployment. Your learning
              progress and notes are still saved locally on this device.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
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
          </section>
        ) : !user ? (
          <section className="glass-card relative min-w-0 overflow-hidden rounded-2xl border p-6 md:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
            />
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/5 text-foreground">
              <LogIn className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 break-words text-2xl font-black tracking-tight text-foreground md:text-3xl">
              Sign in to build your skill portfolio
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Publishing a public portfolio is completely free — no billing, no paywall. Sign in
              with a passwordless magic link to claim your handle, pick which verified credentials
              and progress to share, and get a public page at{" "}
              <span className="font-mono text-xs text-foreground">/u/your-handle</span>.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {SIGN_IN_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="min-w-0 rounded-xl border border-border bg-background/50 p-3.5"
                  >
                    <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <p className="mt-2 text-sm font-semibold text-foreground">{feature.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2">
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
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-border bg-background/50 p-3 text-xs leading-relaxed text-muted-foreground">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <p>
                Signed in already? Head to{" "}
                <Link
                  href="/portfolio"
                  className="font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                >
                  /portfolio
                </Link>{" "}
                or sign in above to load the editor.
              </p>
            </div>
          </section>
        ) : (
          <PortfolioEditor />
        )}
      </div>
    </div>
  );
}
