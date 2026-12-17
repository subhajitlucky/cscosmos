"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Users } from "lucide-react";
import type { ApiErrorResponse, JoinWorkspaceResponse } from "@/lib/workspaces";

type JoinPayload = Partial<JoinWorkspaceResponse> & Partial<ApiErrorResponse>;

export function JoinWorkspacePanel({ inviteCode }: { inviteCode: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const join = async () => {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/workspaces/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode }),
      });
      const payload = (await response.json().catch(() => null)) as JoinPayload | null;
      if (!response.ok || !payload?.ok || !payload.workspace) {
        setError(payload?.error || "Could not join this workspace. Try again.");
        return;
      }
      router.push(`/workspaces/${payload.workspace.id}`);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => void join()}
        disabled={loading}
        aria-busy={loading}
        className="focus-ring inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50 sm:w-auto"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        ) : (
          <Users className="h-4 w-4" aria-hidden="true" />
        )}
        {loading ? "Joining…" : "Join workspace"}
        {!loading ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
      </button>
      {error ? (
        <p
          role="alert"
          className="break-words rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
        >
          {error}
        </p>
      ) : null}
      <p className="text-xs leading-relaxed text-muted-foreground">
        Free to join — no billing or paywall. You can leave the workspace at any time.
      </p>
    </div>
  );
}
