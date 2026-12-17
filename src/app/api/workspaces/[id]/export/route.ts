import { NextRequest, NextResponse } from "next/server";
import {
  buildWorkspaceCsv,
  buildWorkspaceCsvFilename,
  canExportWorkspace,
  isUuidString,
} from "@/lib/workspaces";
import {
  authenticateWorkspaceUser,
  enforceWorkspaceRateLimit,
  fetchWorkspaceAssignments,
  fetchWorkspaceMembers,
  getWorkspaceMembership,
  logWorkspaceDbError,
  toAnalyticsAssignments,
  toAnalyticsMembers,
  workspaceError,
  workspaceUnavailable,
} from "../../_helpers";

export const dynamic = "force-dynamic";

const EXPORT_RATE_LIMIT = 30;
const EXPORT_RATE_WINDOW_SECONDS = 10 * 60;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await authenticateWorkspaceUser();
  if (!auth.ok) return auth.response;

  const limited = await enforceWorkspaceRateLimit(
    `workspaces:export:${auth.user.id}`,
    EXPORT_RATE_LIMIT,
    EXPORT_RATE_WINDOW_SECONDS,
    "export"
  );
  if (!limited.ok) return limited.response;

  const { id } = await params;
  if (!isUuidString(id)) return workspaceError("Workspace not found.", 404);

  try {
    const context = await getWorkspaceMembership(id, auth.user.id);
    if (!context) return workspaceError("Workspace not found.", 404);
    if (!canExportWorkspace(context.role)) {
      return workspaceError("Only workspace owners and admins can export analytics.", 403);
    }

    const [memberRows, assignmentRows] = await Promise.all([
      fetchWorkspaceMembers(id),
      fetchWorkspaceAssignments(id),
    ]);
    const csv = buildWorkspaceCsv({
      members: toAnalyticsMembers(id, memberRows),
      assignments: toAnalyticsAssignments(assignmentRows),
    });
    const filename = buildWorkspaceCsvFilename(context.workspace.name);

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    logWorkspaceDbError("export", error);
    return workspaceUnavailable();
  }
}
