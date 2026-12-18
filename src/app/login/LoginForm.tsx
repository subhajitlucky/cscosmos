"use client";

import { type FormEvent, useState } from "react";

function GoogleMark() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.9 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"
      />
    </svg>
  );
}

export default function LoginForm({
  googleEnabled,
  magicLinkEnabled,
}: {
  googleEnabled: boolean;
  magicLinkEnabled: boolean;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("loading");
    setMessage("");

    try {
      const response = await fetch("/api/auth/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        setStatus("error");
        setMessage(payload.error || "Could not send the sign-in link.");
        return;
      }

      setStatus("success");
      setMessage(payload.message || "Check your inbox for a sign-in link.");
    } catch {
      setStatus("error");
      setMessage("Network error. Try again.");
    }
  };

  return (
    <div className="space-y-5">
      {googleEnabled && (
        <a
          href="/api/auth/google"
          className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
        >
          <GoogleMark />
          Continue with Google
        </a>
      )}

      {googleEnabled && magicLinkEnabled && (
        <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          <span className="h-px flex-1 bg-border" aria-hidden="true" />
          or continue with email
          <span className="h-px flex-1 bg-border" aria-hidden="true" />
        </div>
      )}

      {magicLinkEnabled && (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground"
            >
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="mt-2 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-foreground/30 focus:outline-none"
              autoComplete="email"
            />
          </div>

          <button
            type="submit"
            disabled={status === "loading"}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {status === "loading" ? "Sending…" : "Email me a sign-in link"}
          </button>

          {message && (
            <p
              role={status === "error" ? "alert" : "status"}
              className={`text-sm ${status === "success" ? "text-emerald-500" : "text-red-500"}`}
            >
              {message}
            </p>
          )}

          <p className="text-xs leading-relaxed text-muted-foreground">
            No password. The link expires in 15 minutes and can be used once. Signing in syncs
            progress, bookmarks, and notes across devices.
          </p>
        </form>
      )}
    </div>
  );
}
