import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck } from "lucide-react";
import AssessmentRunner from "@/components/learning/assessments/AssessmentRunner";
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

  return (
    <div className="py-10 md:py-12">
      <div className="page-container max-w-4xl space-y-6">
        <div className="space-y-4">
          <Link
            href="/assessments"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All assessments
          </Link>
          <header className="space-y-3">
            <p className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified assessment
            </p>
            <h1 className="text-3xl font-black tracking-tight text-foreground sm:text-4xl">
              {track.title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {track.description}
            </p>
          </header>
        </div>

        <AssessmentRunner track={publicTrack} />
      </div>
    </div>
  );
}
