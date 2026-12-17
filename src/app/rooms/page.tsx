import type { Metadata } from "next";
import { RoomsLobby } from "@/components/rooms/RoomsLobby";
import { isDatabaseConfigured } from "@/lib/db";
import { getStudyRoomTopicCatalog } from "@/lib/study-rooms";

export const metadata: Metadata = {
  title: "Study Rooms - CSCosmos",
  description:
    "Free live study rooms with shared steps, a synchronized focus timer, and room chat. No account needed — share a guest-friendly room code with friends.",
};

export const dynamic = "force-dynamic";

export default function RoomsPage() {
  const configured = isDatabaseConfigured();
  const topics = getStudyRoomTopicCatalog();
  return <RoomsLobby configured={configured} topics={topics} />;
}
