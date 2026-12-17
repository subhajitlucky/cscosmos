"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trophy } from "lucide-react";

export default function LeaderboardOptIn({ initialOptIn }: { initialOptIn: boolean }) {
  const router = useRouter();
  const [optIn, setOptIn] = useState(initialOptIn);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const toggle = async () => {
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/user/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optIn: !optIn }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        setMessage(payload.error || "Could not update the setting.");
        return;
      }
      setOptIn(Boolean(payload.optIn));
      setMessage(payload.optIn ? "You are on the leaderboard." : "Removed from the leaderboard.");
      router.refresh();
    } catch {
      setMessage("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 max-w-xl">
        <h3 className="text-sm font-semibold text-foreground">Leaderboard</h3>
        <p className="mt-1 text-sm text-[var(--csc-muted)]">
          {optIn ? "Public: masked email and completed topics." : "Private by default."}
        </p>
        {message && (
          <p role="status" aria-live="polite" className="mt-1.5 text-xs text-[var(--csc-muted)]">
            {message}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={toggle}
        disabled={loading}
        className={`focus-ring h-10 min-h-0 shrink-0 px-4 text-xs disabled:opacity-50 ${
          optIn ? "csc-btn csc-btn-ghost" : "csc-btn csc-btn-primary"
        }`}
      >
        <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
        {optIn ? "Leave leaderboard" : "Join leaderboard"}
      </button>
    </div>
  );
}
