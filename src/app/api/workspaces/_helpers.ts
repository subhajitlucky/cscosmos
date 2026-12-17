import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "@/lib/auth-server";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import { checkRateLimit, type RateLimitResult } from "@/lib/rate-limit";
import {
  getTopicMetadata,
  isWorkspaceRole,
  memberAlias,
  normalizeCompletedSlugs,
  workspaceMemberId,
  type WorkspaceAnalyticsAssignmentInput,
  type WorkspaceAnalyticsMemberInput,
  type WorkspaceAssignmentRecord,
  type WorkspaceBasic,
  type WorkspaceRole,
  type WorkspaceTopicRef,
} from "@/lib/workspaces";

export interface WorkspaceRow {
  id: string;
  name: string;
  description: string | null;
  invite_code: string;
  owner_user_id: string;
  created_at: Date | string;
}

export interface MembershipContext {
  workspace: WorkspaceRow;
  role: WorkspaceRole;
  joined_at: Date | string;
}

export interface MemberRow {
  user_id: string;
  role: WorkspaceRole;
  joined_at: Date | string;
  completed: string[] | null;
}

export interface AssignmentRow {
  id: string;
  title: string;
  description: string | null;
  topic_slugs: string[] | null;
  due_at: Date | string | null;
  created_at: Date | string;
}

export const WORKSPACE_COLUMNS =
  "id, name, description, invite_code, owner_user_id, created_at";

export const ASSIGNMENT_COLUMNS =
  "id, title, description, topic_slugs, due_at, created_at";

export function workspaceJson<T>(
  payload: T,
  status = 200,
  extraHeaders?: Record<string, string>
): NextResponse {
  return NextResponse.json(payload, {
    status,
    headers: { "Cache-Control": "no-store", ...extraHeaders },
  });
}

export function workspaceError(
  error: string,
  status: number,
  extraHeaders?: Record<string, string>
): NextResponse {
  return workspaceJson({ ok: false, error }, status, extraHeaders);
}

export function workspaceUnavailable(): NextResponse {
  return workspaceError("Workspaces are temporarily unavailable. Try again later.", 503);
}

export function logWorkspaceDbError(scope: string, error: unknown): void {
  console.error(`[workspaces] ${scope} failed:`, error);
}

export function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function toIsoRequired(value: Date | string): string {
  return toIso(value) ?? new Date(0).toISOString();
}

export function serializeWorkspaceBasic(row: WorkspaceRow): WorkspaceBasic {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? null,
    inviteCode: row.invite_code,
    ownerUserId: row.owner_user_id,
    createdAt: toIsoRequired(row.created_at),
  };
}

export function resolveTopicRefs(topicSlugs: readonly string[]): WorkspaceTopicRef[] {
  return topicSlugs.map((slug) => {
    const meta = getTopicMetadata(slug);
    return meta ?? { slug, name: slug, canonicalPath: null, domain: null };
  });
}

export function serializeAssignmentRecord(row: AssignmentRow): WorkspaceAssignmentRecord {
  const topicSlugs = Array.isArray(row.topic_slugs)
    ? row.topic_slugs.filter((slug): slug is string => typeof slug === "string")
    : [];
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? null,
    topicSlugs,
    topics: resolveTopicRefs(topicSlugs),
    dueAt: toIso(row.due_at),
    createdAt: toIsoRequired(row.created_at),
  };
}

export type AuthResult =
  | { ok: true; user: SessionUser }
  | { ok: false; response: NextResponse };

export async function authenticateWorkspaceUser(): Promise<AuthResult> {
  if (!isDatabaseConfigured()) {
    return { ok: false, response: workspaceError("Workspaces are not configured.", 503) };
  }
  const user = await getSessionUser();
  if (!user) {
    return { ok: false, response: workspaceError("Sign in to use workspaces.", 401) };
  }
  return { ok: true, user };
}

export type RateLimitCheck =
  | { ok: true }
  | { ok: false; response: NextResponse };

export async function enforceWorkspaceRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
  scope: string
): Promise<RateLimitCheck> {
  let result: RateLimitResult;
  try {
    result = await checkRateLimit(key, limit, windowSeconds);
  } catch (error) {
    console.error(`[workspaces] ${scope} rate limit check failed:`, error);
    return { ok: false, response: workspaceUnavailable() };
  }
  if (!result.allowed) {
    return {
      ok: false,
      response: workspaceError("Too many requests. Try again shortly.", 429, {
        "Retry-After": String(Math.max(1, result.retryAfterSeconds)),
      }),
    };
  }
  return { ok: true };
}

export type JsonObjectResult =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; response: NextResponse };

export async function readJsonObject(request: Request): Promise<JsonObjectResult> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: workspaceError("Invalid request body.", 400) };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, response: workspaceError("Invalid request body.", 400) };
  }
  return { ok: true, value: raw as Record<string, unknown> };
}

export function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "23505";
}

export function isForeignKeyViolation(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "23503";
}

export async function getWorkspaceMembership(
  workspaceId: string,
  userId: string
): Promise<MembershipContext | null> {
  const result = await getPool().query<
    WorkspaceRow & { role: string; joined_at: Date | string }
  >(
    `SELECT w.id, w.name, w.description, w.invite_code, w.owner_user_id, w.created_at,
            m.role, m.joined_at
     FROM cscosmos_workspace_members m
     JOIN cscosmos_workspaces w ON w.id = m.workspace_id
     WHERE m.workspace_id = $1 AND m.user_id = $2`,
    [workspaceId, userId]
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    workspace: {
      id: row.id,
      name: row.name,
      description: row.description,
      invite_code: row.invite_code,
      owner_user_id: row.owner_user_id,
      created_at: row.created_at,
    },
    role: isWorkspaceRole(row.role) ? row.role : "member",
    joined_at: row.joined_at,
  };
}

export async function fetchWorkspaceMembers(workspaceId: string): Promise<MemberRow[]> {
  const result = await getPool().query<MemberRow>(
    `SELECT m.user_id, m.role, m.joined_at,
            COALESCE(l.completed, '{}'::text[]) AS completed
     FROM cscosmos_workspace_members m
     LEFT JOIN cscosmos_learning l ON l.user_id = m.user_id
     WHERE m.workspace_id = $1
     ORDER BY m.joined_at ASC, m.user_id ASC`,
    [workspaceId]
  );
  return result.rows;
}

export async function fetchWorkspaceAssignments(workspaceId: string): Promise<AssignmentRow[]> {
  const result = await getPool().query<AssignmentRow>(
    `SELECT id, title, description, topic_slugs, due_at, created_at
     FROM cscosmos_workspace_assignments
     WHERE workspace_id = $1
     ORDER BY created_at ASC, id ASC`,
    [workspaceId]
  );
  return result.rows;
}

export function toAnalyticsMembers(
  workspaceId: string,
  rows: readonly MemberRow[],
  viewerUserId?: string
): WorkspaceAnalyticsMemberInput[] {
  return rows.map((row) => ({
    memberId: workspaceMemberId(workspaceId, row.user_id),
    alias: memberAlias(row.user_id),
    role: isWorkspaceRole(row.role) ? row.role : "member",
    joinedAt: toIsoRequired(row.joined_at),
    completedSlugs: normalizeCompletedSlugs(row.completed ?? []),
    isSelf: viewerUserId !== undefined && row.user_id === viewerUserId,
  }));
}

export function toAnalyticsAssignments(
  rows: readonly AssignmentRow[]
): WorkspaceAnalyticsAssignmentInput[] {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description ?? null,
    topicSlugs: Array.isArray(row.topic_slugs)
      ? row.topic_slugs.filter((slug): slug is string => typeof slug === "string")
      : [],
    dueAt: toIso(row.due_at),
    createdAt: toIsoRequired(row.created_at),
  }));
}
