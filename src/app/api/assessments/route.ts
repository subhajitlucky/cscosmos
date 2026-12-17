import { NextResponse } from "next/server";
import { getPublicAssessmentTracks } from "@/lib/assessments";

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
};

export async function GET() {
  return NextResponse.json(
    { ok: true, tracks: getPublicAssessmentTracks() },
    { headers: CACHE_HEADERS }
  );
}
