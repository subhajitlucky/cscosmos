import { NextRequest } from "next/server";
import { getPool } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/rate-limit";
import {
  canManageAssignments,
  isUuidString,
  parseDueAt,
  validateAssignmentDescription,
  validateAssignmentTitle,
  validateAssignmentTopicSlugs,
} from "@/lib/workspaces";
import {
  ASSIGNMENT_COLUMNS,
  authenticateWorkspaceUser,
  enforceWorkspaceRateLimit,
  getWorkspaceMembership,
  logWorkspaceDbError,
  readJsonObject,
  serializeAssignmentRecord,
  toIso,
  workspaceError,
  workspaceJson,
  workspaceUnavailable,
  type AssignmentRow,
} from "../../../_helpers";

export const dynamic = "force-dynamic";

const ASSIGNMENT_WRITE_RATE_LIMIT = 90;
const ASSIGNMENT_WRITE_RATE_WINDOW_SECONDS = 10 * 60;

type RouteParams = { params: Promise<{ id: string; assignmentId: string }> };

async function loadManageableContext(id: string, assignmentId: string, userId: string) {
  if (!isUuidString(id)) {
    return { ok: false as const, response: workspaceError("Workspace not found.", 404) };
  }

  let context;
  try {
    context = await getWorkspaceMembership(id, userId);
  } catch (error) {
    logWorkspaceDbError("assignment lookup", error);
    return { ok: false as const, response: workspaceUnavailable() };
  }
  if (!context) {
    return { ok: false as const, response: workspaceError("Workspace not found.", 404) };
  }
  if (!canManageAssignments(context.role)) {
    return {
      ok: false as const,
      response: workspaceError("Only workspace owners and admins can manage assignments.", 403),
    };
  }
  if (!isUuidString(assignmentId)) {
    return { ok: false as const, response: workspaceError("Assignment not found.", 404) };
  }
  return { ok: true as const };
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  if (!isSameOriginRequest(request)) {
    return workspaceError("Cross-origin requests are not allowed.", 403);
  }

  const auth = await authenticateWorkspaceUser();
  if (!auth.ok) return auth.response;
  const user = auth.user;

  const limited = await enforceWorkspaceRateLimit(
    `workspaces:assignments:${user.id}`,
    ASSIGNMENT_WRITE_RATE_LIMIT,
    ASSIGNMENT_WRITE_RATE_WINDOW_SECONDS,
    "assignment"
  );
  if (!limited.ok) return limited.response;

  const { id, assignmentId } = await params;
  const access = await loadManageableContext(id, assignmentId, user.id);
  if (!access.ok) return access.response;

  let existing: AssignmentRow | undefined;
  try {
    const result = await getPool().query<AssignmentRow>(
      `SELECT ${ASSIGNMENT_COLUMNS}
       FROM cscosmos_workspace_assignments
       WHERE id = $1 AND workspace_id = $2`,
      [assignmentId, id]
    );
    existing = result.rows[0];
  } catch (error) {
    logWorkspaceDbError("assignment load", error);
    return workspaceUnavailable();
  }
  if (!existing) return workspaceError("Assignment not found.", 404);

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return parsed.response;
  const payload = parsed.value;

  const hasTitle = Object.prototype.hasOwnProperty.call(payload, "title");
  const hasDescription = Object.prototype.hasOwnProperty.call(payload, "description");
  const hasTopics = Object.prototype.hasOwnProperty.call(payload, "topicSlugs");
  const hasDueAt = Object.prototype.hasOwnProperty.call(payload, "dueAt");
  if (!hasTitle && !hasDescription && !hasTopics && !hasDueAt) {
    return workspaceError("No changes provided.", 400);
  }

  let nextTitle = existing.title;
  if (hasTitle) {
    const titleResult = validateAssignmentTitle(payload.title);
    if (!titleResult.ok) return workspaceError(titleResult.error, 400);
    nextTitle = titleResult.value;
  }

  let nextDescription = existing.description;
  if (hasDescription) {
    const descriptionResult = validateAssignmentDescription(payload.description);
    if (!descriptionResult.ok) return workspaceError(descriptionResult.error, 400);
    nextDescription = descriptionResult.value;
  }

  let nextTopicSlugs = Array.isArray(existing.topic_slugs)
    ? existing.topic_slugs.filter((slug): slug is string => typeof slug === "string")
    : [];
  if (hasTopics) {
    const topicsResult = validateAssignmentTopicSlugs(payload.topicSlugs);
    if (!topicsResult.ok) return workspaceError(topicsResult.error, 400);
    nextTopicSlugs = topicsResult.value;
  }

  const existingDueIso = toIso(existing.due_at);
  let nextDue = existing.due_at;
  if (hasDueAt) {
    const now = new Date();
    const dueResult = parseDueAt(payload.dueAt, { now, allowPast: true });
    if (!dueResult.ok) return workspaceError(dueResult.error, 400);
    if (
      dueResult.value !== null &&
      Date.parse(dueResult.value) <= now.getTime() &&
      dueResult.value !== existingDueIso
    ) {
      return workspaceError("Due date must be in the future.", 400);
    }
    nextDue = dueResult.value;
  }

  try {
    const updated = await getPool().query<AssignmentRow>(
      `UPDATE cscosmos_workspace_assignments
       SET title = $3, description = $4, topic_slugs = $5, due_at = $6
       WHERE id = $1 AND workspace_id = $2
       RETURNING ${ASSIGNMENT_COLUMNS}`,
      [assignmentId, id, nextTitle, nextDescription, nextTopicSlugs, nextDue]
    );
    const row = updated.rows[0];
    if (!row) return workspaceError("Assignment not found.", 404);
    return workspaceJson({ ok: true, assignment: serializeAssignmentRecord(row) });
  } catch (error) {
    logWorkspaceDbError("assignment update", error);
    return workspaceUnavailable();
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  if (!isSameOriginRequest(request)) {
    return workspaceError("Cross-origin requests are not allowed.", 403);
  }

  const auth = await authenticateWorkspaceUser();
  if (!auth.ok) return auth.response;
  const user = auth.user;

  const limited = await enforceWorkspaceRateLimit(
    `workspaces:assignments:${user.id}`,
    ASSIGNMENT_WRITE_RATE_LIMIT,
    ASSIGNMENT_WRITE_RATE_WINDOW_SECONDS,
    "assignment"
  );
  if (!limited.ok) return limited.response;

  const { id, assignmentId } = await params;
  const access = await loadManageableContext(id, assignmentId, user.id);
  if (!access.ok) return access.response;

  try {
    const deleted = await getPool().query<{ id: string }>(
      `DELETE FROM cscosmos_workspace_assignments
       WHERE id = $1 AND workspace_id = $2
       RETURNING id`,
      [assignmentId, id]
    );
    if (!deleted.rows[0]) return workspaceError("Assignment not found.", 404);
    return workspaceJson({ ok: true, deleted: true });
  } catch (error) {
    logWorkspaceDbError("assignment delete", error);
    return workspaceUnavailable();
  }
}
