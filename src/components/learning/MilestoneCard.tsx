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
      ? "Open the Certificates section below to claim or view it."
      : "Sign in to claim your certificate and keep your progress backed up."
    : `Certificates are issued once ${milestone.threshold} active topics are complete and can be verified publicly.`;

  return (
    <section
      aria-labelledby="milestone-heading"
      className="glass-card flex h-full flex-col rounded-2xl border border-border p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
            Next milestone
          </p>
          <h3 id="milestone-heading" className="mt-1 text-base font-bold text-foreground">
            Certificate
          </h3>
        </div>
        <span
          aria-hidden="true"
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
            milestone.reached
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background/50 text-muted-foreground"
          }`}
        >
          <Award className="h-4 w-4" />
        </span>
      </div>

      <div className="mt-5 flex flex-1 flex-col justify-center">
        <p className="text-lg font-black leading-snug tracking-tight text-foreground">
          {headline}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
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
          className="mt-2 grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${milestone.threshold}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: milestone.threshold }).map((_, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={`h-1.5 rounded-full ${
                index < filledSegments ? "bg-primary" : "bg-secondary"
              }`}
            />
          ))}
        </div>

        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {supportingCopy}
        </p>
      </div>
    </section>
  );
}
