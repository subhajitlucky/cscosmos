"use client";

import { Award } from "lucide-react";
import { calculateCertificateMilestone } from "@/lib/progress-dashboard";

export function MilestoneCard({
  completedCount,
  loggedIn,
}: {
  completedCount: number;
  loggedIn: boolean;
}) {
  const milestone = calculateCertificateMilestone(completedCount);
  const filledSegments = Math.min(milestone.completed, milestone.threshold);
  const topicWord = milestone.remaining === 1 ? "topic" : "topics";

  const headline = milestone.reached
    ? "Certificate ready to claim"
    : `${milestone.remaining} more ${topicWord} to unlock a certificate`;

  const supportingCopy = milestone.reached
    ? loggedIn
      ? "Open Certificates below to claim or view it."
      : "Sign in to claim your certificate and back up progress."
    : `Complete ${milestone.threshold} active topics to earn a verifiable certificate.`;

  return (
    <section
      aria-labelledby="milestone-heading"
      className="csc-surface flex h-full flex-col p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[var(--csc-muted)]">Next milestone</p>
          <h3
            id="milestone-heading"
            className="display mt-1 text-[1.35rem] font-bold leading-tight text-foreground"
          >
            Certificate
          </h3>
        </div>
        <span
          aria-hidden="true"
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
            milestone.reached
              ? "border-transparent bg-primary text-primary-foreground"
              : "border-[var(--csc-line)] text-[var(--csc-muted)]"
          }`}
        >
          <Award className="h-4 w-4" />
        </span>
      </div>

      <div className="mt-6 flex flex-1 flex-col justify-center">
        <p className="display text-[clamp(1.5rem,2.2vw,1.9rem)] font-bold leading-[1.04] text-foreground">
          {headline}
        </p>

        <div className="mt-5 flex items-center justify-between gap-2 text-xs text-[var(--csc-muted)]">
          <span>{milestone.reached ? "Milestone reached" : "Certificate progress"}</span>
          <span className="tabular-nums">
            <span className="font-semibold text-foreground">{milestone.completed}</span> /{" "}
            {milestone.threshold} topics
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Certificate progress"
          aria-valuemin={0}
          aria-valuemax={milestone.threshold}
          aria-valuenow={filledSegments}
          aria-valuetext={`${milestone.completed} of ${milestone.threshold} completed topics toward a certificate`}
          className="mt-2.5 grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${milestone.threshold}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: milestone.threshold }).map((_, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={`h-1.5 rounded-full ${
                index < filledSegments
                  ? "bg-primary"
                  : "bg-[var(--csc-surface-2)]"
              }`}
            />
          ))}
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[var(--csc-muted)]">
          {supportingCopy}
        </p>
      </div>
    </section>
  );
}
