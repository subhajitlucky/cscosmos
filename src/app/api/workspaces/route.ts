import { randomBytes, randomUUID } from "crypto";
import type { PoolClient } from "pg";
import { NextRequest } from "next/server";
import { getPool } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/rate-limit";
import {
  OWNED_WORKSPACE_LIMIT,
  WORKSPACE_MEMBERSHIP_LIMIT,
  generateInviteCode,
  isWorkspaceRole,
  validateWorkspaceDescription,
  validateWorkspaceName,
  type WorkspaceSummary,
} from "@/lib/workspaces";
import {
  WORKSPACE_COLUMNS,
  authenticateWorkspaceUser,
  enforceWorkspaceRateLimit,
  logWorkspaceDbError,
  readJsonObject,
  serializeWorkspaceBasic,
  workspaceError,
  workspaceJson,
  workspaceUnavailable,
  type WorkspaceRow,
} from "./_helpers";

export const dynamic = "force-dynamic";

const LIST_RATE_LIMIT = 120;
const LIST_RATE_WINDOW_SECONDS = 60;
const CREATE_RATE_LIMIT = 10;
const CREATE_RATE_WINDOW_SECONDS = 60 * 60;

export async function GET() {
  const auth = await authenticateWorkspaceUser();
  if (!auth.ok) return auth.response;

  const limited = await enforceWorkspaceRateLimit(
    `workspaces:list:${auth.user.id}`,
    LIST_RATE_LIMIT,
    LIST_RATE_WINDOW_SECONDS,
    "list"
  );
  if (!limited.ok) return limited.response;

  try {
    const result = await getPool().query<
      WorkspaceRow & { role: string; member_count: number; assignment_count: number }
    >(
      `SELECT w.id, w.name, w.description, w.invite_code, w.owner_user_id, w.created_at,
              m.role,
              (SELECT COUNT(*)::int FROM cscosmos_workspace_members wm WHERE wm.workspace_id = w.id) AS member_count,
              (SELECT COUNT(*)::int FROM cscosmos_workspace_assignments wa WHERE wa.workspace_id = w.id) AS assignment_count
       FROM cscosmos_workspace_members m
       JOIN cscosmos_workspaces w ON w.id = m.workspace_id
       WHERE m.user_id = $1
       ORDER BY m.joined_at ASC, w.created_at ASC`,
      [auth.user.id]
    );

    const workspaces: WorkspaceSummary[] = result.rows.map((row) => ({
      ...serializeWorkspaceBasic(row),
      role: isWorkspaceRole(row.role) ? row.role : "member",
      memberCount: Number(row.member_count ?? 0),
      assignmentCount: Number(row.assignment_count ?? 0),
    }));

    return workspaceJson({ ok: true, workspaces });
  } catch (error) {
    logWorkspaceDbError("list", error);
    return workspaceUnavailable();
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return workspaceError("Cross-origin requests are not allowed.", 403);
  }

  const auth = await authenticateWorkspaceUser();
  if (!auth.ok) return auth.response;
  const user = auth.user;

  const limited = await enforceWorkspaceRateLimit(
    `workspaces:create:${user.id}`,
    CREATE_RATE_LIMIT,
    CREATE_RATE_WINDOW_SECONDS,
    "create"
  );
  if (!limited.ok) return limited.response;

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return parsed.response;

  const nameResult = validateWorkspaceName(parsed.value.name);
  if (!nameResult.ok) return workspaceError(nameResult.error, 400);

  const descriptionResult = validateWorkspaceDescription(parsed.value.description);
  if (!descriptionResult.ok) return workspaceError(descriptionResult.error, 400);

  let client: PoolClient | null = null;
  try {
    client = await getPool().connect();
    await client.query("BEGIN");

    // Serialize workspace creation/join limits per user to avoid race limits.
    const lockedUser = await client.query(
      "SELECT id FROM cscosmos_users WHERE id = $1 FOR UPDATE",
      [user.id]
    );
    if (lockedUser.rowCount === 0) {
      await client.query("ROLLBACK");
      return workspaceError("Sign in to use workspaces.", 401);
    }

    const owned = await client.query<{ count: number }>(
      "SELECT COUNT(*)::int AS count FROM cscosmos_workspaces WHERE owner_user_id = $1",
      [user.id]
    );
    if ((owned.rows[0]?.count ?? 0) >= OWNED_WORKSPACE_LIMIT) {
      await client.query("ROLLBACK");
      return workspaceError(`You can own up to ${OWNED_WORKSPACE_LIMIT} workspaces.`, 409);
    }

    const memberships = await client.query<{ count: number }>(
      "SELECT COUNT(*)::int AS count FROM cscosmos_workspace_members WHERE user_id = $1",
      [user.id]
    );
    if ((memberships.rows[0]?.count ?? 0) >= WORKSPACE_MEMBERSHIP_LIMIT) {
      await client.query("ROLLBACK");
      return workspaceError(
        `You can be a member of up to ${WORKSPACE_MEMBERSHIP_LIMIT} workspaces.`,
        409
      );
    }

    let created: WorkspaceRow | null = null;
    for (let attempt = 0; attempt < 8 && !created; attempt += 1) {
      const inviteCode = generateInviteCode((size) => randomBytes(size));
      const inserted = await client.query<WorkspaceRow>(
        `INSERT INTO cscosmos_workspaces (id, name, description, invite_code, owner_user_id)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (invite_code) DO NOTHING
         RETURNING ${WORKSPACE_COLUMNS}`,
        [randomUUID(), nameResult.value, descriptionResult.value, inviteCode, user.id]
      );
      if (inserted.rows[0]) created = inserted.rows[0];
    }

    if (!created) {
      await client.query("ROLLBACK");
      logWorkspaceDbError("create invite retry", new Error("Invite code retry exhausted"));
      return workspaceUnavailable();
    }

    await client.query(
      "INSERT INTO cscosmos_workspace_members (workspace_id, user_id, role) VALUES ($1, $2, 'owner')",
      [created.id, user.id]
    );
    await client.query("COMMIT");

    const summary: WorkspaceSummary = {
      ...serializeWorkspaceBasic(created),
      role: "owner",
      memberCount: 1,
      assignmentCount: 0,
    };
    return workspaceJson({ ok: true, workspace: summary }, 201);
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback errors; the transaction is already unusable.
      }
    }
    logWorkspaceDbError("create", error);
    return workspaceUnavailable();
  } finally {
    client?.release();
  }
}
