import { NextResponse } from 'next/server';
import { answerGuidedTutor } from '@/lib/guided-tutor';

export const dynamic = 'force-dynamic';

const MAX_MESSAGE_CHARS = 1200;
const MAX_PATH_CHARS = 400;
const MAX_SLUG_CHARS = 120;

function readString(value: unknown, maxChars: number): string | undefined {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim().slice(0, maxChars)
    : undefined;
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a JSON body with a message.' }, { status: 400 });
  }

  if (!payload || typeof payload !== 'object') {
    return NextResponse.json({ error: 'Send a JSON body with a message.' }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const message = readString(body.message, MAX_MESSAGE_CHARS);
  if (!message) {
    return NextResponse.json({ error: 'Type a question first.' }, { status: 400 });
  }

  try {
    const reply = answerGuidedTutor({
      message,
      pathname: readString(body.pathname, MAX_PATH_CHARS),
      topicSlug: readString(body.topicSlug, MAX_SLUG_CHARS),
    });
    return NextResponse.json(reply);
  } catch {
    return NextResponse.json(
      { error: 'Guided Tutor could not answer that right now. Try again.' },
      { status: 500 },
    );
  }
}
