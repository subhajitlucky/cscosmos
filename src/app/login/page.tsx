import type { Metadata } from "next";
import Link from "next/link";
import { LogIn } from "lucide-react";
import { getSessionUser } from "@/lib/auth-server";
import { isDatabaseConfigured } from "@/lib/db";
import { googleAuthConfigured } from "@/lib/google-auth";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign in - CSCosmos",
  description: "Sign in with Google or an email link to sync your CSCosmos learning progress.",
};

export const dynamic = "force-dynamic";

function errorMessage(code: string | undefined): string | null {
  if (!code) return null;
  switch (code) {
    case "expired":
      return "That sign-in link expired or was already used.";
    case "google_unavailable":
      return "Google sign-in isn't configured yet.";
    case "google_cancelled":
      return "Google sign-in was cancelled.";
    case "google_email_unverified":
      return "Google did not return a verified email address.";
    case "google_failed":
      return "Could not complete Google sign-in. Try again.";
    default:
      return "That sign-in link is invalid.";
  }
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [user, params] = await Promise.all([getSessionUser(), searchParams]);
  const error = errorMessage(params.error);
  const googleEnabled = isDatabaseConfigured() && googleAuthConfigured();
  const magicLinkEnabled = Boolean(process.env.RESEND_API_KEY && process.env.ALERT_FROM_EMAIL);

  return (
    <div className="py-16 md:py-24">
      <div className="page-container max-w-lg space-y-8">
        <header className="space-y-3">
          <p className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-muted-foreground">
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            Account
          </p>
          <h1 className="text-4xl font-black tracking-tight text-foreground">
            Sync your learning.
          </h1>
          <p className="text-muted-foreground">
            Use Google or a one-time email link. Progress, bookmarks, and notes follow you
            across devices.
          </p>
        </header>

        <div className="glass-card rounded-2xl border p-6">
          {user ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Signed in as</p>
              <p className="text-lg font-semibold text-foreground">{user.email}</p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/progress"
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background"
                >
                  Open progress
                </Link>
                <form action="/api/auth/logout" method="post">
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground hover:bg-secondary/40"
                  >
                    Sign out
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <>
              {error && (
                <p
                  role="alert"
                  className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-500"
                >
                  {error}
                </p>
              )}
              {googleEnabled || magicLinkEnabled ? (
                <LoginForm
                  googleEnabled={googleEnabled}
                  magicLinkEnabled={magicLinkEnabled}
                />
              ) : (
                <div className="space-y-3">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Account sign-in is not configured on this deployment yet. Your progress
                    still saves locally in this browser.
                  </p>
                  <Link
                    href="/progress"
                    className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground hover:bg-secondary/40"
                  >
                    Back to progress
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
