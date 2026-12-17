import Link from "next/link";
import { ArrowRight, SearchX } from "lucide-react";

export default function PortfolioNotFound() {
  return (
    <div className="csc-page">
      <div className="mx-auto w-full max-w-2xl">
        <section className="min-w-0 rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] px-6 py-12 text-center md:px-10 md:py-16">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--csc-line)] text-muted-foreground">
            <SearchX className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="csc-kicker mt-5 justify-center">404 · Portfolio not found</p>
          <h1 className="csc-display mx-auto mt-4 max-w-lg break-words text-[clamp(2.4rem,6vw,3.75rem)] leading-[0.92] text-foreground">
            This portfolio link isn&apos;t active
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground">
            The handle may have changed, the portfolio may have been unpublished, or the link has a
            typo.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link href="/portfolio" className="csc-btn csc-btn-primary">
              Create your free portfolio
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/" className="csc-btn csc-btn-ghost">
              Back to CSCosmos
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
