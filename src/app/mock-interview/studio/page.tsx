import type { Metadata } from "next";
import { StudioApp } from "@/components/interview/studio/StudioApp";

export const metadata: Metadata = {
  alternates: { canonical: "/mock-interview/studio" },
  title: "Mock Interview Studio - CSCosmos",
  description:
    "Free, local-first mock interviews: role-based tracks, timed coding, system design and behavioral rounds, anchored rubrics and shareable self-assessment reports. No account required.",
};

export default function MockInterviewStudioPage() {
  return <StudioApp />;
}
