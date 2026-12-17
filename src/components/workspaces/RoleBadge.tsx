import { Crown, ShieldCheck, User } from "lucide-react";
import type { WorkspaceRole } from "@/lib/workspaces";

export function RoleBadge({
  role,
  showLeader = false,
  className = "",
}: {
  role: WorkspaceRole;
  showLeader?: boolean;
  className?: string;
}) {
  const base =
    "inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide";

  if (role === "owner") {
    return (
      <span
        className={`${base} border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200 ${className}`}
      >
        <Crown className="h-3 w-3" aria-hidden="true" />
        {showLeader ? "Leader · Owner" : "Owner"}
      </span>
    );
  }

  if (role === "admin") {
    return (
      <span
        className={`${base} border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-200 ${className}`}
      >
        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
        Admin
      </span>
    );
  }

  return (
    <span
      className={`${base} border-border bg-secondary/50 text-muted-foreground ${className}`}
    >
      <User className="h-3 w-3" aria-hidden="true" />
      Member
    </span>
  );
}
