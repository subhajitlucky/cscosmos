import type { PoolClient } from "pg";
import { NextRequest } from "next/server";
import { getPool } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/rate-limit";
import {
  WORKSPACE_MEMBERSHIP_LIMIT,
  normalizeInviteCode,
} from "@/lib/workspaces";
import {
  authenticateWorkspaceUser,
  enforceWorkspaceRateLimit,
  logWorkspaceDbError,
  readJsonObject,
  workspaceError,
  workspaceJson,
  workspaceUnavailable,
} from "../_helpers";

export const dynamic = "force-dynamic";

const JOIN_RATE_LIMIT = 20;
const JOIN_RATE_WINDOW_SECONDS = 10 * 60;

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return workspaceError("Cross-origin requests are not allowed.", 403);
  }

  const auth = await authenticateWorkspaceUser();
  if (!auth.ok) return auth.response;
  const user = auth.user;

  const limited = await enforceWorkspaceRateLimit(
    `workspaces:join:${user.id}`,
    JOIN_RATE_LIMIT,
    JOIN_RATE_WINDOW_SECONDS,
    "join"
  );
  if (!limited.ok) return limited.response;

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return parsed.response;

  const inviteCode = normalizeInviteCode(parsed.value.inviteCode);
  if (!inviteCode) {
    return workspaceError("Enter a valid invite code.", 400);
  }

  let client: PoolClient | null = null;
  try {
    client = await getPool().connect();
    await client.query("BEGIN");

    const lockedUser = await client.query(
      "SELECT id FROM cscosmos_users WHERE id = $1 FOR UPDATE",
      [user.id]
    );
    if (lockedUser.rowCount === 0) {
      await client.query("ROLLBACK");
      return workspaceError("Sign in to use workspaces.", 401);
    }

    const workspaceResult = await client.query<{
      id: string;
      name: string;
      invite_code: string;
    }>(
      "SELECT id, name, invite_code FROM cscosmos_workspaces WHERE invite_code = $1",
      [inviteCode]
    );
    const workspace = workspaceResult.rows[0];
    if (!workspace) {
      await client.query("ROLLBACK");
      return workspaceError("Invalid invite code.", 404);
    }

    const existing = await client.query<{ role: string }>(
      "SELECT role FROM cscosmos_workspace_members WHERE workspace_id = $1 AND user_id = $2",
      [workspace.id, user.id]
    );
    if (existing.rows[0]) {
      await client.query("ROLLBACK");
      return workspaceJson({
        ok: true,
        alreadyMember: true,
        workspace: {
          id: workspace.id,
          name: workspace.name,
          inviteCode: workspace.invite_code,
        },
      });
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

    const inserted = await client.query(
      `INSERT INTO cscosmos_workspace_members (workspace_id, user_id, role)
       VALUES ($1, $2, 'member')
       ON CONFLICT (workspace_id, user_id) DO NOTHING
       RETURNING user_id`,
      [workspace.id, user.id]
    );
    await client.query("COMMIT");

    return workspaceJson({
      ok: true,
      alreadyMember: inserted.rows.length === 0,
      workspace: {
        id: workspace.id,
        name: workspace.name,
        inviteCode: workspace.invite_code,
      },
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback errors; the transaction is already unusable.
      }
    }
    logWorkspaceDbError("join", error);
    return workspaceUnavailable();
  } finally {
    client?.release();
  }
}
