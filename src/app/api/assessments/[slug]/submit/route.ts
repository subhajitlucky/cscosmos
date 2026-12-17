import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import { getSessionUser, type SessionUser } from "@/lib/auth-server";
import { checkRateLimit, getClientIp, isSameOriginRequest } from "@/lib/rate-limit";
import {
  assessmentCertificateTitle,
  getAssessmentTrack,
  parseSubmissionBody,
  scoreAssessment,
} from "@/lib/assessments";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };
const SUBMIT_RATE_LIMIT = 20;
const SUBMIT_RATE_WINDOW_SECONDS = 300;

function errorResponse(status: number, error: string, headers: Record<string, string> = {}) {
  return NextResponse.json(
    { ok: false, error },
    { status, headers: { ...NO_STORE_HEADERS, ...headers } }
  );
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  if (!isSameOriginRequest(request)) {
    return errorResponse(403, "Cross-origin requests are not allowed.");
  }

  const track = getAssessmentTrack(slug);
  if (!track) {
    return errorResponse(404, "Assessment not found");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "Invalid JSON body.");
  }

  const parsed = parseSubmissionBody(body);
  if (!parsed.ok) {
    return errorResponse(400, parsed.error);
  }

  if (parsed.answers.length > track.questionCount) {
    return errorResponse(
      400,
      `This assessment has ${track.questionCount} questions; received ${parsed.answers.length} answers.`
    );
  }

  const databaseConfigured = isDatabaseConfigured();

  if (databaseConfigured) {
    try {
      const rateLimit = await checkRateLimit(
        `assessments:submit:${track.slug}:${getClientIp(request)}`,
        SUBMIT_RATE_LIMIT,
        SUBMIT_RATE_WINDOW_SECONDS
      );
      if (!rateLimit.allowed) {
        return errorResponse(
          429,
          "Too many assessment submissions. Please wait a moment and try again.",
          { "Retry-After": String(rateLimit.retryAfterSeconds) }
        );
      }
    } catch (error) {
      // Rate limiting is best-effort when the database or schema is temporarily unavailable.
      console.error("[assessments] rate limit unavailable; continuing:", error);
    }
  }

  const result = scoreAssessment(slug, parsed.seed, parsed.answers);
  if (!result) {
    return errorResponse(404, "Assessment not found");
  }

  const validQuestionIds = new Set(result.review.map((item) => item.questionId));
  if (parsed.answers.some((answer) => !validQuestionIds.has(answer.questionId))) {
    return errorResponse(400, "One or more answers reference an unknown question.");
  }

  let user: SessionUser | null = null;
  if (databaseConfigured) {
    try {
      user = await getSessionUser();
    } catch (error) {
      console.error("[assessments] session lookup unavailable:", error);
      user = null;
    }
  }

  let certificateId: string | null = null;

  if (result.passed && user && databaseConfigured) {
    const id = randomUUID();
    try {
      await getPool().query(
        `INSERT INTO cscosmos_certificates
           (id, user_id, title, completed_count, certificate_type, score, max_score, assessment_slug)
         VALUES ($1, $2, $3, 0, 'assessment', $4, $5, $6)`,
        [
          id,
          user.id,
          assessmentCertificateTitle(track),
          result.score,
          result.total,
          track.slug,
        ]
      );
      certificateId = id;
    } catch (error) {
      console.error("[assessments] certificate insert failed:", error);
    }
  }

  return NextResponse.json(
    {
      ok: true,
      score: result.score,
      total: result.total,
      percent: result.percent,
      passed: result.passed,
      passPercent: result.passPercent,
      review: result.review,
      certificateIssued: certificateId !== null,
      certificateId,
      needsSignIn: user === null,
    },
    { headers: NO_STORE_HEADERS }
  );
}
