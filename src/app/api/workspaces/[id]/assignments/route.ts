import { randomUUID } from "crypto";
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
  isForeignKeyViolation,
  logWorkspaceDbError,
  readJsonObject,
  serializeAssignmentRecord,
  workspaceError,
  workspaceJson,
  workspaceUnavailable,
  type AssignmentRow,
} from "../../_helpers";

export const dynamic = "force-dynamic";

const ASSIGNMENT_WRITE_RATE_LIMIT = 90;
const ASSIGNMENT_WRITE_RATE_WINDOW_SECONDS = 10 * 60;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const { id } = await params;
  if (!isUuidString(id)) return workspaceError("Workspace not found.", 404);

  let context;
  try {
    context = await getWorkspaceMembership(id, user.id);
  } catch (error) {
    logWorkspaceDbError("assignment lookup", error);
    return workspaceUnavailable();
  }
  if (!context) return workspaceError("Workspace not found.", 404);
  if (!canManageAssignments(context.role)) {
    return workspaceError("Only workspace owners and admins can manage assignments.", 403);
  }

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return parsed.response;

  const titleResult = validateAssignmentTitle(parsed.value.title);
  if (!titleResult.ok) return workspaceError(titleResult.error, 400);

  const descriptionResult = validateAssignmentDescription(parsed.value.description);
  if (!descriptionResult.ok) return workspaceError(descriptionResult.error, 400);

  const topicsResult = validateAssignmentTopicSlugs(parsed.value.topicSlugs);
  if (!topicsResult.ok) return workspaceError(topicsResult.error, 400);

  const dueResult = parseDueAt(parsed.value.dueAt, { now: new Date() });
  if (!dueResult.ok) return workspaceError(dueResult.error, 400);

  try {
    const result = await getPool().query<AssignmentRow>(
      `INSERT INTO cscosmos_workspace_assignments
         (id, workspace_id, title, description, topic_slugs, due_at, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING ${ASSIGNMENT_COLUMNS}`,
      [
        randomUUID(),
        id,
        titleResult.value,
        descriptionResult.value,
        topicsResult.value,
        dueResult.value,
        user.id,
      ]
    );
    const row = result.rows[0];
    if (!row) return workspaceUnavailable();
    return workspaceJson({ ok: true, assignment: serializeAssignmentRecord(row) }, 201);
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      return workspaceError("Workspace not found.", 404);
    }
    logWorkspaceDbError("assignment create", error);
    return workspaceUnavailable();
  }
}
