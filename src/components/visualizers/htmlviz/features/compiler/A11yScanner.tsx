'use client';

import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { auditHtml } from '../../lib/a11yAudit';

export default function A11yScanner({ code }: { code: string }) {
  const audit = useMemo(() => auditHtml(code), [code]);

  return (
    <section
      aria-labelledby="a11y-scanner-heading"
      className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="a11y-scanner-heading" className="text-base font-bold text-foreground">
              Starter accessibility checks
            </h2>
            <p className="mt-0.5 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
              Six quick checks for common HTML mistakes. Passing them is a good start, not a full WCAG audit.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">
            {audit.checksPassed} of {audit.checksTotal} checks passing
          </span>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-mono font-bold border ${
              audit.issues.length === 0
                ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-600/30'
                : audit.score >= 70
                  ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-600/30'
                  : 'bg-red-500/10 text-red-800 dark:text-red-300 border-red-600/30'
            }`}
          >
            Score {audit.score}/100
          </span>
        </div>
      </div>

      {audit.issues.length === 0 ? (
        <div className="flex items-start gap-2.5 text-sm text-emerald-800 dark:text-emerald-300 font-medium p-4 rounded-xl bg-emerald-500/10 border border-emerald-600/30">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            All six starter checks passed: doctype, page language, title, image alt attributes, form labels, and an h1 heading.
            Next, test the page with a keyboard and read through each interaction.
          </span>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {audit.issues.map((issue) => (
            <li
              key={issue.id}
              className={`p-4 rounded-xl border space-y-1 ${
                issue.severity === 'error'
                  ? 'bg-red-500/[0.06] border-red-600/30'
                  : 'bg-amber-500/[0.08] border-amber-600/30'
              }`}
            >
              <div className="flex items-start gap-2 text-sm font-bold text-foreground">
                {issue.severity === 'error' ? (
                  <XCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{issue.title}</span>
              </div>
              <p className="pl-6 text-sm leading-relaxed text-muted-foreground">{issue.desc}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
