import Link from "next/link";
import { ArrowRight, SearchX } from "lucide-react";

export default function PortfolioNotFound() {
  return (
    <div className="py-12 md:py-16">
      <div className="page-container max-w-2xl">
        <section className="glass-card relative min-w-0 overflow-hidden rounded-2xl p-6 text-center md:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
          />
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-secondary/40 text-muted-foreground">
            <SearchX className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            404 · Portfolio not found
          </p>
          <h1 className="mt-2 break-words text-3xl font-black tracking-tight text-foreground md:text-4xl">
            This portfolio link isn&apos;t active
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
            The handle may have changed, the portfolio may have been unpublished, or the link
            might have a typo. Every CSCosmos skill portfolio is free to create and share.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/portfolio"
              className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
            >
              Create your free portfolio
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/"
              className="focus-ring inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50"
            >
              Back to CSCosmos
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
