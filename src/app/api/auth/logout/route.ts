import { NextRequest, NextResponse } from "next/server";
import { destroySession } from "@/lib/auth-server";
import { isSameOriginRequest } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Cross-origin requests are not allowed." },
      { status: 403 }
    );
  }

  await destroySession();
  return NextResponse.redirect(new URL("/", request.url), 303);
}
