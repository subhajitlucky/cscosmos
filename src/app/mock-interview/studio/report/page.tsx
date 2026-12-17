import type { Metadata } from "next";
import { SharedReportClient } from "@/components/interview/studio/SharedReportClient";

export const metadata: Metadata = {
  title: "Shared Mock Interview Report - CSCosmos",
  description:
    "A read-only, self-assessed mock interview report shared through CSCosmos Mock Interview Studio. Decoded entirely in your browser.",
  robots: { index: false, follow: false },
};

export default function SharedMockInterviewReportPage() {
  return <SharedReportClient />;
}
