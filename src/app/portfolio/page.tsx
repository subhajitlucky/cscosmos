import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  History,
  LogIn,
  ServerOff,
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
    index: "01",
    icon: Award,
    title: "Verified credentials",
    description: "Up to six certificates with verify links and Open Badge JSON.",
  },
  {
    index: "02",
    icon: BarChart3,
    title: "Learning snapshot",
    description: "Completed topics, domain coverage, and top topics from synced progress.",
  },
  {
    index: "03",
    icon: History,
    title: "Reports & notes",
    description: "Self-reported interview reports and an optional notes excerpt.",
  },
];

export default async function PortfolioPage() {
  const configured = isDatabaseConfigured();
  const user = configured ? await getSessionUser() : null;

  return (
    <div className="csc-page">
      <div className="mx-auto w-full max-w-5xl space-y-10 md:space-y-14">
        <header className="min-w-0 max-w-3xl">
          <p className="csc-kicker csc-rise">Public skill portfolio · Free, no paywall</p>
          <h1 className="csc-display csc-rise csc-rise-1 mt-5 text-[clamp(2.75rem,6.5vw,4.75rem)] leading-[0.9]">
            Your public <span className="text-primary">skill portfolio.</span>
          </h1>
          <p className="csc-lede csc-rise csc-rise-2 mt-5">
            One shareable page at{" "}
            <span className="font-mono text-sm text-foreground">/u/your-handle</span>. You
            choose what&apos;s public.
          </p>
        </header>

        {!configured ? (
          <section className="csc-rise csc-rise-2 min-w-0 rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] p-6 md:p-10">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--csc-line)] text-primary">
              <ServerOff className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-5 break-words text-3xl font-extrabold tracking-[-0.04em] md:text-4xl">
              Portfolios are unavailable right now
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
              The portfolio service isn&apos;t configured on this deployment. Your learning
              progress and notes are still saved locally on this device.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/progress" className="csc-btn csc-btn-primary">
                Open progress
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/" className="csc-btn csc-btn-ghost">
                Back to CSCosmos
              </Link>
            </div>
          </section>
        ) : !user ? (
          <section className="csc-rise csc-rise-2 min-w-0 rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] p-6 md:p-10">
            <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
              <div className="min-w-0">
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--csc-line)] text-primary">
                  <LogIn className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-5 break-words text-3xl font-extrabold tracking-[-0.04em] md:text-4xl">
                  Sign in to build your skill portfolio
                </h2>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground md:text-base">
                  Publishing is free. Sign in with a magic link to claim your handle and choose
                  which credentials and progress to share.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link href="/login" className="csc-btn csc-btn-primary">
                    Sign in — it&apos;s free
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link href="/progress" className="csc-btn csc-btn-ghost">
                    View local progress
                  </Link>
                </div>
                <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
                  Signed in already?{" "}
                  <Link
                    href="/portfolio"
                    className="font-semibold text-foreground underline decoration-[var(--csc-line-strong)] underline-offset-4 transition-colors hover:text-primary"
                  >
                    Reload the editor
                  </Link>
                  .
                </p>
              </div>

              <ul className="min-w-0 divide-y divide-[var(--csc-line)] border-y border-[var(--csc-line)]">
                {SIGN_IN_FEATURES.map((feature) => {
                  const Icon = feature.icon;
                  return (
                    <li key={feature.title} className="flex min-w-0 gap-4 py-5 first:pt-0 last:pb-0">
                      <span className="shrink-0 pt-0.5 font-mono text-[11px] text-muted-foreground">
                        {feature.index}
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                          <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                          {feature.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {feature.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        ) : (
          <PortfolioEditor />
        )}
      </div>
    </div>
  );
}
