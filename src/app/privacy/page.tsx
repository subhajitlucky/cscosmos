import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" },
  title: "Privacy - CSCosmos",
  description:
    "How CSCosmos handles local learning progress, optional account data, and Google sign-in.",
};

export default function PrivacyPage() {
  return (
    <div className="py-16 md:py-24">
      <div className="page-container max-w-3xl space-y-8">
        <header className="space-y-3 border-b border-[var(--csc-line)] pb-8">
          <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-muted-foreground">
            Legal
          </p>
          <h1 className="text-4xl font-black tracking-tight text-foreground sm:text-5xl">
            Privacy
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            CSCosmos is free and local-first. You can use every topic without an account;
            progress, bookmarks, notes, and streaks stay in your browser until you choose to
            sign in for cross-device sync.
          </p>
        </header>

        <section className="space-y-6 text-sm leading-relaxed text-muted-foreground">
          <div className="glass-card rounded-2xl border border-border/80 p-6">
            <h2 className="text-base font-semibold text-foreground">Without an account</h2>
            <p className="mt-2">
              Learning progress, bookmarks, notes, streaks, and preferences are stored in your
              browser&apos;s local storage. They are not sent to our servers unless you sign in
              and choose to sync.
            </p>
          </div>

          <div className="glass-card rounded-2xl border border-border/80 p-6">
            <h2 className="text-base font-semibold text-foreground">With an account</h2>
            <p className="mt-2">
              If you sign in with Google, we receive your verified email address and Google
              account identifier, and store them with your synced learning data: completed
              topics, bookmarks, notes, visits, certificates, workspace membership, comments,
              and optional leaderboard settings. We do not receive your Google password.
            </p>
            <p className="mt-3">
              If email sign-in links are enabled, we store the email address you enter while
              the one-time link is valid. Session cookies are HTTP-only and are used only to
              keep you signed in.
            </p>
          </div>

          <div className="glass-card rounded-2xl border border-border/80 p-6">
            <h2 className="text-base font-semibold text-foreground">What we never do</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>Sell or rent your personal data.</li>
              <li>Show ads or sponsored rankings.</li>
              <li>Paywall topics, progress sync, or certificates.</li>
              <li>Use your account data to train AI models.</li>
            </ul>
          </div>

          <div className="glass-card rounded-2xl border border-border/80 p-6">
            <h2 className="text-base font-semibold text-foreground">Deleting your data</h2>
            <p className="mt-2">
              You can clear local progress by clearing this site&apos;s browser storage. To
              remove synced account data or disconnect Google sign-in, contact the maintainer
              through the project repository linked in the footer.
            </p>
          </div>

          <p>
            Questions about this policy? Open an issue in the{" "}
            <a
              href="https://github.com/subhajitlucky/cscosmos"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline underline-offset-4"
            >
              CSCosmos repository
            </a>
            .{" "}
            <Link
              href="/about"
              className="font-medium text-foreground underline underline-offset-4"
            >
              Learn more about CSCosmos
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
