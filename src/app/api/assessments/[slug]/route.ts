import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  buildAssessmentSession,
  getAssessmentTrack,
  toPublicSession,
} from "@/lib/assessments";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  if (!getAssessmentTrack(slug)) {
    return NextResponse.json(
      { ok: false, error: "Assessment not found" },
      { status: 404, headers: NO_STORE_HEADERS }
    );
  }

  const seed = randomBytes(8).toString("hex");
  const instance = buildAssessmentSession(slug, seed);
  if (!instance) {
    return NextResponse.json(
      { ok: false, error: "Assessment could not be prepared." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    { ok: true, assessment: toPublicSession(instance) },
    { headers: NO_STORE_HEADERS }
  );
}
