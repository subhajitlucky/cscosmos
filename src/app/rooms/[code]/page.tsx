import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RoomStatusCard } from "@/components/rooms/RoomStatusCard";
import { StudyRoomClient } from "@/components/rooms/StudyRoomClient";
import { isDatabaseConfigured } from "@/lib/db";
import { normalizeRoomCode } from "@/lib/study-rooms";

export const metadata: Metadata = {
  title: "Study Room - CSCosmos",
  description:
    "Join a free live study room with shared steps, a synchronized focus timer, and room chat. No account needed.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function StudyRoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code: rawCode } = await params;
  const code = normalizeRoomCode(rawCode);

  if (!isDatabaseConfigured()) {
    return (
      <div className="py-10 md:py-12">
        <div className="page-container max-w-2xl space-y-4">
          <Link
            href="/rooms"
            className="focus-ring inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All study rooms
          </Link>
          <RoomStatusCard
            variant="unavailable"
            title="Study rooms are unavailable right now"
            description="The live room service isn't configured on this deployment, so this room can't be opened. You can still explore the topic catalog and keep learning locally."
          >
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/topics"
                className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
              >
                Browse topics
              </Link>
              <Link
                href="/"
                className="focus-ring inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50"
              >
                Back to CSCosmos
              </Link>
            </div>
          </RoomStatusCard>
        </div>
      </div>
    );
  }

  if (!code) {
    return (
      <div className="py-10 md:py-12">
        <div className="page-container max-w-2xl space-y-4">
          <Link
            href="/rooms"
            className="focus-ring inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All study rooms
          </Link>
          <RoomStatusCard
            variant="not-found"
            title="That room code doesn't look right"
            description="Room codes are 8–10 characters using uppercase letters and digits, without the confusing characters I, O, 0, or 1. Check the code or paste the full invite link into the lobby."
          >
            <Link
              href="/rooms"
              className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
            >
              Back to study rooms
            </Link>
          </RoomStatusCard>
        </div>
      </div>
    );
  }

  return <StudyRoomClient key={code} code={code} />;
}
