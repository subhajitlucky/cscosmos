import { randomBytes } from "crypto";
import { NextRequest } from "next/server";
import { getPool } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/rate-limit";
import {
  canDeleteWorkspace,
  canEditWorkspace,
  canLeaveWorkspace,
  computeWorkspaceAnalytics,
  generateInviteCode,
  getDueStatus,
  getWorkspacePermissions,
  isUuidString,
  memberAlias,
  normalizeCompletedSlugs,
  validateWorkspaceDescription,
  validateWorkspaceName,
  workspaceMemberId,
  type WorkspaceAssignmentDto,
  type WorkspaceDetailResponse,
  type WorkspaceMemberDto,
  type WorkspaceViewer,
} from "@/lib/workspaces";
import {
  WORKSPACE_COLUMNS,
  authenticateWorkspaceUser,
  enforceWorkspaceRateLimit,
  fetchWorkspaceAssignments,
  fetchWorkspaceMembers,
  getWorkspaceMembership,
  isUniqueViolation,
  logWorkspaceDbError,
  readJsonObject,
  serializeAssignmentRecord,
  serializeWorkspaceBasic,
  toAnalyticsAssignments,
  toAnalyticsMembers,
  workspaceError,
  workspaceJson,
  workspaceUnavailable,
  type WorkspaceRow,
} from "../_helpers";

export const dynamic = "force-dynamic";

const DETAIL_RATE_LIMIT = 180;
const DETAIL_RATE_WINDOW_SECONDS = 60;
const MUTATE_RATE_LIMIT = 90;
const MUTATE_RATE_WINDOW_SECONDS = 10 * 60;
const DELETE_RATE_LIMIT = 30;
const DELETE_RATE_WINDOW_SECONDS = 10 * 60;

async function regenerateWorkspaceInvite(
  workspaceId: string,
  currentCode: string
): Promise<WorkspaceRow | null> {
  const pool = getPool();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const inviteCode = generateInviteCode((size) => randomBytes(size));
    if (inviteCode === currentCode) continue;
    try {
      const updated = await pool.query<WorkspaceRow>(
        `UPDATE cscosmos_workspaces SET invite_code = $2 WHERE id = $1
         RETURNING ${WORKSPACE_COLUMNS}`,
        [workspaceId, inviteCode]
      );
      return updated.rows[0] ?? null;
    } catch (error) {
      if (isUniqueViolation(error)) continue;
      throw error;
    }
  }
  throw new Error("Invite code retry exhausted");
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateWorkspaceUser();
  if (!auth.ok) return auth.response;

  const limited = await enforceWorkspaceRateLimit(
    `workspaces:detail:${auth.user.id}`,
    DETAIL_RATE_LIMIT,
    DETAIL_RATE_WINDOW_SECONDS,
    "detail"
  );
  if (!limited.ok) return limited.response;

  const { id } = await params;
  if (!isUuidString(id)) return workspaceError("Workspace not found.", 404);

  try {
    const context = await getWorkspaceMembership(id, auth.user.id);
    if (!context) return workspaceError("Workspace not found.", 404);

    const [memberRows, assignmentRows] = await Promise.all([
      fetchWorkspaceMembers(id),
      fetchWorkspaceAssignments(id),
    ]);

    const analyticsInput = {
      members: toAnalyticsMembers(id, memberRows, auth.user.id),
      assignments: toAnalyticsAssignments(assignmentRows),
    };
    const analytics = computeWorkspaceAnalytics(analyticsInput);
    const permissions = getWorkspacePermissions(context.role);

    const members: WorkspaceMemberDto[] = analytics.members.map((member) => ({
      memberId: member.memberId,
      alias: member.alias,
      isSelf: member.isSelf,
      role: member.role,
      joinedAt: member.joinedAt,
      completedTopicsCount: member.completedTopicsCount,
      assignmentsCompletedCount: member.assignmentsCompletedCount,
      completionPercent: member.completionPercent,
    }));

    const assignments: WorkspaceAssignmentDto[] = assignmentRows.map((row, index) => {
      const record = serializeAssignmentRecord(row);
      const entry = analytics.assignments[index];
      return {
        ...record,
        completedCount: entry?.completedCount ?? 0,
        percent: entry?.percent ?? 0,
        dueStatus: entry?.dueStatus ?? getDueStatus(record.dueAt),
      };
    });

    const viewerProgress = analytics.members.find((member) => member.isSelf);
    const selfRow = memberRows.find((row) => row.user_id === auth.user.id);
    const viewer: WorkspaceViewer = {
      userId: auth.user.id,
      memberId: workspaceMemberId(id, auth.user.id),
      alias: memberAlias(auth.user.id),
      role: context.role,
      permissions,
      completedTopicSlugs: normalizeCompletedSlugs(selfRow?.completed ?? []),
      completedAssignmentIds:
        viewerProgress?.assignmentResults
          .filter((result) => result.completed)
          .map((result) => result.assignmentId) ?? [],
    };

    const payload: WorkspaceDetailResponse = {
      ok: true,
      workspace: serializeWorkspaceBasic(context.workspace),
      viewerRole: context.role,
      permissions,
      viewer,
      members,
      assignments,
      leaderboard: analytics.leaderboard,
      dueCounts: {
        upcoming: analytics.dueSummary.upcomingCount,
        dueSoon: analytics.dueSummary.dueSoonCount,
        overdue: analytics.dueSummary.overdueCount,
        nextDueAt: analytics.dueSummary.nextDueAt,
      },
      analytics: {
        memberCount: analytics.memberCount,
        assignmentCount: analytics.assignmentCount,
        overallCompletionPercent: analytics.overallCompletionPercent,
        totalCompletions: analytics.totalCompletions,
        totalPossibleCompletions: analytics.totalPossibleCompletions,
      },
    };
    return workspaceJson(payload);
  } catch (error) {
    logWorkspaceDbError("detail", error);
    return workspaceUnavailable();
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginRequest(request)) {
    return workspaceError("Cross-origin requests are not allowed.", 403);
  }

  const auth = await authenticateWorkspaceUser();
  if (!auth.ok) return auth.response;

  const limited = await enforceWorkspaceRateLimit(
    `workspaces:mutate:${auth.user.id}`,
    MUTATE_RATE_LIMIT,
    MUTATE_RATE_WINDOW_SECONDS,
    "update"
  );
  if (!limited.ok) return limited.response;

  const { id } = await params;
  if (!isUuidString(id)) return workspaceError("Workspace not found.", 404);

  let context;
  try {
    context = await getWorkspaceMembership(id, auth.user.id);
  } catch (error) {
    logWorkspaceDbError("update lookup", error);
    return workspaceUnavailable();
  }
  if (!context) return workspaceError("Workspace not found.", 404);
  if (!canEditWorkspace(context.role)) {
    return workspaceError("Only workspace owners and admins can update this workspace.", 403);
  }

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return parsed.response;
  const payload = parsed.value;
  const rawAction = payload.action;
  if (rawAction !== undefined && rawAction !== null && rawAction !== "") {
    if (rawAction !== "regenerate") return workspaceError("Unsupported action.", 400);
  }

  try {
    if (rawAction === "regenerate") {
      const updated = await regenerateWorkspaceInvite(id, context.workspace.invite_code);
      if (!updated) return workspaceError("Workspace not found.", 404);
      return workspaceJson({ ok: true, workspace: serializeWorkspaceBasic(updated) });
    }

    const hasName = Object.prototype.hasOwnProperty.call(payload, "name");
    const hasDescription = Object.prototype.hasOwnProperty.call(payload, "description");
    if (!hasName && !hasDescription) {
      return workspaceError("No changes provided.", 400);
    }

    let nextName = context.workspace.name;
    if (hasName) {
      const nameResult = validateWorkspaceName(payload.name);
      if (!nameResult.ok) return workspaceError(nameResult.error, 400);
      nextName = nameResult.value;
    }

    let nextDescription = context.workspace.description;
    if (hasDescription) {
      const descriptionResult = validateWorkspaceDescription(payload.description);
      if (!descriptionResult.ok) return workspaceError(descriptionResult.error, 400);
      nextDescription = descriptionResult.value;
    }

    const updated = await getPool().query<WorkspaceRow>(
      `UPDATE cscosmos_workspaces SET name = $2, description = $3 WHERE id = $1
       RETURNING ${WORKSPACE_COLUMNS}`,
      [id, nextName, nextDescription]
    );
    const row = updated.rows[0];
    if (!row) return workspaceError("Workspace not found.", 404);
    return workspaceJson({ ok: true, workspace: serializeWorkspaceBasic(row) });
  } catch (error) {
    logWorkspaceDbError("update", error);
    return workspaceUnavailable();
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isSameOriginRequest(request)) {
    return workspaceError("Cross-origin requests are not allowed.", 403);
  }

  const auth = await authenticateWorkspaceUser();
  if (!auth.ok) return auth.response;

  const limited = await enforceWorkspaceRateLimit(
    `workspaces:delete:${auth.user.id}`,
    DELETE_RATE_LIMIT,
    DELETE_RATE_WINDOW_SECONDS,
    "delete"
  );
  if (!limited.ok) return limited.response;

  const { id } = await params;
  if (!isUuidString(id)) return workspaceError("Workspace not found.", 404);

  let context;
  try {
    context = await getWorkspaceMembership(id, auth.user.id);
  } catch (error) {
    logWorkspaceDbError("delete lookup", error);
    return workspaceUnavailable();
  }
  if (!context) return workspaceError("Workspace not found.", 404);

  let action = request.nextUrl.searchParams.get("action")?.trim().toLowerCase() ?? "";
  if (!action) {
    let rawText = "";
    try {
      rawText = await request.text();
    } catch {
      rawText = "";
    }
    if (rawText.trim().length > 0) {
      let body: unknown;
      try {
        body = JSON.parse(rawText);
      } catch {
        return workspaceError("Invalid request body.", 400);
      }
      if (body && typeof body === "object" && !Array.isArray(body) && "action" in body) {
        const bodyAction = (body as { action?: unknown }).action;
        if (typeof bodyAction === "string") {
          action = bodyAction.trim().toLowerCase();
        } else if (bodyAction !== undefined && bodyAction !== null) {
          return workspaceError("Unsupported action.", 400);
        }
      }
    }
  }

  if (action !== "" && action !== "leave") {
    return workspaceError("Unsupported action.", 400);
  }

  try {
    if (action === "leave") {
      if (context.role === "owner") {
        return workspaceError(
          "The workspace owner cannot leave. Delete the workspace instead.",
          409
        );
      }
      if (!canLeaveWorkspace(context.role)) {
        return workspaceError("You cannot leave this workspace.", 403);
      }
      await getPool().query(
        "DELETE FROM cscosmos_workspace_members WHERE workspace_id = $1 AND user_id = $2",
        [id, auth.user.id]
      );
      return workspaceJson({ ok: true, left: true, workspaceId: id });
    }

    if (!canDeleteWorkspace(context.role)) {
      return workspaceError("Only the workspace owner can delete this workspace.", 403);
    }
    const deleted = await getPool().query<{ id: string }>(
      "DELETE FROM cscosmos_workspaces WHERE id = $1 AND owner_user_id = $2 RETURNING id",
      [id, auth.user.id]
    );
    if (!deleted.rows[0]) return workspaceError("Workspace not found.", 404);
    return workspaceJson({ ok: true, deleted: true });
  } catch (error) {
    logWorkspaceDbError("delete", error);
    return workspaceUnavailable();
  }
}
