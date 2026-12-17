import type {
  ArenaAnswerResult,
  ArenaSettings,
  ArenaWeakHints,
  PublicArenaQuestion,
} from "@/lib/arena";

export interface ArenaStartSession {
  seed: string;
  count: number;
  settings: ArenaSettings;
  hints: ArenaWeakHints;
  question: PublicArenaQuestion;
  step: number;
  total: number;
}

export type ArenaStartResponse =
  | { ok: true; session: ArenaStartSession }
  | { ok: false; error: string; code?: string };

export type ArenaAnswerResponse =
  | { ok: true; result: ArenaAnswerResult }
  | { ok: false; error: string; code?: string };
