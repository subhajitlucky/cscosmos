import type { Metadata } from "next";
import { Bot } from "lucide-react";
import { TutorClient } from "@/components/learning/TutorClient";

export const metadata: Metadata = {
  title: "Guided AI Tutor - CSCosmos",
  description:
    "Ask a grounded computer science tutor for mental models, hints, pitfalls, and mini quizzes. Guided mode works instantly with no account or API key; optionally connect your own model.",
  alternates: { canonical: "/tutor" },
};

export default async function TutorPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="csc-page">
      <header className="pb-8 sm:pb-10">
        <p className="csc-kicker csc-rise">
          <Bot className="h-3.5 w-3.5" aria-hidden="true" />
          Guided AI tutor
        </p>
        <h1 className="csc-page-title csc-rise csc-rise-1 mt-5 max-w-4xl">
          A tutor grounded in the{' '}
          <span className="font-serif-accent font-medium italic text-[var(--csc-accent-2)]">
            catalog.
          </span>
        </h1>
        <p className="csc-lede csc-rise csc-rise-2 mt-5">
          Ask for a mental model, a hint, common pitfalls, or a mini quiz. Guided mode works
          instantly with no account or API key; connect your own model any time for open-ended
          questions.
        </p>
      </header>
      <div className="csc-rise csc-rise-2">
        <TutorClient initialTopic={typeof params.topic === "string" ? params.topic : undefined} />
      </div>
    </div>
  );
}
