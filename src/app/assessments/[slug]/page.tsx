import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import AssessmentRunner from "@/components/learning/assessments/AssessmentRunner";
import { getTrackSummary } from "@/components/learning/assessments/track-copy";
import {
  ASSESSMENT_TRACKS,
  getAssessmentTrack,
  toPublicTrack,
} from "@/lib/assessments";

export function generateStaticParams() {
  return ASSESSMENT_TRACKS.map((track) => ({ slug: track.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const track = getAssessmentTrack(slug);
  if (!track) {
    return { title: "Assessment not found - CSCosmos" };
  }
  const minutes = Math.round(track.timeLimitSeconds / 60);
  return {
    alternates: { canonical: `/assessments/${track.slug}` },
    title: `${track.title} Assessment - CSCosmos`,
    description: `Free timed ${track.title} assessment: ${track.questionCount} questions, ${minutes} minutes, ${track.passPercent}% pass mark, instant answer review and optional verified certificate.`,
  };
}

export default async function AssessmentTrackPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const track = getAssessmentTrack(slug);
  if (!track) {
    notFound();
  }

  const publicTrack = toPublicTrack(track);
  const trackNumber = ASSESSMENT_TRACKS.findIndex((item) => item.slug === track.slug) + 1;

  return (
    <div className="csc-page">
      <div className="mx-auto w-full max-w-5xl space-y-8">
        <div className="space-y-5">
          <Link
            href="/assessments"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--csc-muted)] transition-colors hover:text-[var(--csc-ink)] focus-ring"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All assessments
          </Link>
          <header className="space-y-4">
            <p className="csc-kicker">
              Track {String(trackNumber).padStart(2, "0")} · Verified assessment
            </p>
            <h1 className="csc-display max-w-3xl text-[clamp(2.4rem,5.2vw,4.2rem)]">
              {track.title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--csc-muted)] sm:text-base">
              {getTrackSummary(track.slug, track.description)}
            </p>
          </header>
        </div>

        <AssessmentRunner track={publicTrack} />
      </div>
    </div>
  );
}
