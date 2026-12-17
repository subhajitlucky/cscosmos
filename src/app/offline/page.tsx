import type { Metadata } from "next";
import Link from "next/link";
import { Compass, NotebookPen, RefreshCw, WifiOff } from "lucide-react";

export const metadata: Metadata = {
  title: "You're offline - CSCosmos",
  description: "CSCosmos is temporarily unavailable offline. Reconnect to continue exploring.",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <div className="page-container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <div className="w-full max-w-xl rounded-2xl border border-border bg-card/70 p-8 shadow-sm sm:p-10">
        <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-lime-500/30 bg-lime-500/10 text-lime-700 dark:text-lime-300">
          <WifiOff className="h-7 w-7" aria-hidden="true" />
        </span>

        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          No connection
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          You&apos;re offline
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
          CSCosmos can&apos;t reach the network right now. Pages you&apos;ve already visited stay
          available, and your notes and bookmarks are still saved on this device.
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Link>
          <Link
            href="/topics"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border px-5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            Browse topics
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <Link
            href="/notes"
            className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-4 transition-colors hover:text-foreground"
          >
            <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
            Open your notes
          </Link>
          <Link
            href="/bookmarks"
            className="font-semibold underline underline-offset-4 transition-colors hover:text-foreground"
          >
            Bookmarks
          </Link>
        </div>
      </div>

      <p className="mt-6 max-w-md text-xs leading-relaxed text-muted-foreground">
        Tip: install CSCosmos from your browser menu to launch it like an app. Visited pages and
        immutable assets are cached locally for offline reading.
      </p>
    </div>
  );
}
