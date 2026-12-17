"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Hash,
  Link2,
  Loader2,
  LogOut,
  Power,
  RefreshCw,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  mergeMessages,
  nextMessageCursor,
  normalizeRoomCode,
  validateMessageBody,
  type MemberIdentity,
  type RoomActionResponse,
  type RoomApiError,
  type RoomDeleteResponse,
  type RoomJoinResponse,
  type RoomLeaveResponse,
  type RoomMemberDto,
  type RoomMessageDto,
  type RoomMessageResponse,
  type RoomPollResponse,
  type RoomStateDto,
  type RoomTimerDto,
} from "@/lib/study-rooms";
import { RoomChatPanel } from "./RoomChatPanel";
import { RoomJoinGate } from "./RoomJoinGate";
import { RoomStatusCard } from "./RoomStatusCard";
import { RoomTimerPanel } from "./RoomTimerPanel";
import { RoomTopicPanel } from "./RoomTopicPanel";
import { copyTextToClipboard } from "./clipboard";
import {
  clearMemberIdentity,
  clearStoredHostAccess,
  createMemberId,
  loadMemberIdentity,
  loadRecentRooms,
  recordRecentRoom,
  removeStoredRecentRoom,
  saveMemberIdentity,
} from "./room-storage";

type ApiPayload<T> = Partial<T> & Partial<RoomApiError>;
type TerminalState = {
  kind: "ended" | "not_found" | "unavailable";
  message: string;
};
type ConnectionState = "connecting" | "live" | "reconnecting";
type HostErrorScope = "topic" | "timer";

const POLL_INTERVAL_MS = 2000;
const secondaryButtonClass =
  "focus-ring inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--csc-line-strong)] bg-transparent px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)] disabled:pointer-events-none disabled:opacity-60";

export function StudyRoomClient({ code }: { code: string }) {
  const router = useRouter();
  const normalizedCode = normalizeRoomCode(code) ?? code.trim().toUpperCase();

  const [identity, setIdentity] = useState<MemberIdentity | null | undefined>(undefined);
  const [suggestedName, setSuggestedName] = useState("");
  const [hostToken, setHostToken] = useState<string | null>(null);
  const [gateNotice, setGateNotice] = useState("");
  const [joinError, setJoinError] = useState("");
  const [joining, setJoining] = useState(false);

  const [terminal, setTerminal] = useState<TerminalState | null>(null);
  const [room, setRoom] = useState<RoomStateDto | null>(null);
  const [timer, setTimer] = useState<RoomTimerDto | null>(null);
  const [members, setMembers] = useState<RoomMemberDto[]>([]);
  const [messages, setMessages] = useState<RoomMessageDto[]>([]);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [connection, setConnection] = useState<ConnectionState>("connecting");
  const [connectionMessage, setConnectionMessage] = useState("");
  const [retryNonce, setRetryNonce] = useState(0);

  const [pendingHost, setPendingHost] = useState(false);
  const [hostError, setHostError] = useState<{
    scope: HostErrorScope;
    message: string;
  } | null>(null);
  const [accessNotice, setAccessNotice] = useState("");
  const pendingHostRef = useRef(false);

  const [confirmingEnd, setConfirmingEnd] = useState(false);
  const [endPending, setEndPending] = useState(false);
  const [endError, setEndError] = useState("");
  const [leaving, setLeaving] = useState(false);

  const [sendingMessage, setSendingMessage] = useState(false);
  const sendingMessageRef = useRef(false);

  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  const cursorRef = useRef(0);
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    const storedIdentity = loadMemberIdentity(normalizedCode);
    const recent = loadRecentRooms().find((entry) => entry.code === normalizedCode) ?? null;
    setHostToken(recent?.hostToken ?? null);
    setSuggestedName(storedIdentity?.displayName ?? recent?.displayName ?? "");
    setIdentity(storedIdentity);
    setTerminal(null);
    setGateNotice("");
    setJoinError("");
    setRoom(null);
    setTimer(null);
    setMembers([]);
    setMessages([]);
    setServerOffsetMs(0);
    setConnection("connecting");
    setConnectionMessage("");
    setAccessNotice("");
    setHostError(null);
    setConfirmingEnd(false);
    setEndError("");
    cursorRef.current = 0;
    hasLoadedRef.current = false;
    return () => {
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    };
  }, [normalizedCode]);

  const markNotMember = useCallback(
    (message?: string) => {
      clearMemberIdentity(normalizedCode);
      setIdentity(null);
      setGateNotice(message ?? "You were disconnected from this room. Rejoin to continue.");
      setJoinError("");
      setConnection("connecting");
      setConnectionMessage("");
    },
    [normalizedCode]
  );

  const markTerminal = useCallback(
    (kind: TerminalState["kind"], message: string) => {
      if (kind !== "unavailable") {
        clearMemberIdentity(normalizedCode);
        removeStoredRecentRoom(normalizedCode);
        setIdentity(null);
        setHostToken(null);
      }
      setTerminal({ kind, message });
      setConnection("connecting");
      setConnectionMessage("");
    },
    [normalizedCode]
  );

  const memberIdForPoll = identity && typeof identity === "object" ? identity.memberId : null;

  useEffect(() => {
    if (!memberIdForPoll) return;
    let cancelled = false;
    let timeoutId: number | null = null;
    let controller: AbortController | null = null;
    let failures = 0;

    const clearTimer = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const schedule = (delay: number) => {
      clearTimer();
      if (cancelled) return;
      if (typeof document !== "undefined" && document.hidden) return;
      timeoutId = window.setTimeout(() => {
        void poll();
      }, delay);
    };

    const poll = async () => {
      if (cancelled) return;
      if (typeof document !== "undefined" && document.hidden) return;
      controller?.abort();
      const thisController = new AbortController();
      controller = thisController;
      const sentAt = Date.now();
      try {
        const params = new URLSearchParams({ memberId: memberIdForPoll });
        if (hasLoadedRef.current) params.set("since", String(cursorRef.current));
        const response = await fetch(`/api/rooms/${normalizedCode}?${params.toString()}`, {
          method: "GET",
          cache: "no-store",
          signal: thisController.signal,
        });
        if (cancelled) return;

        if (response.status === 404) {
          markTerminal(
            "not_found",
            "This room isn't active anymore. It may have ended, or the code may be incorrect."
          );
          return;
        }
        if (response.status === 410) {
          markTerminal(
            "ended",
            "This room has ended or expired. Create a new room to study together."
          );
          return;
        }
        if (response.status === 403) {
          const payload = (await response
            .json()
            .catch(() => null)) as ApiPayload<RoomPollResponse> | null;
          if (payload?.code === "not_member") {
            markNotMember("You were disconnected from this room. Rejoin to continue.");
            return;
          }
          throw new Error("Forbidden");
        }
        if (response.status === 503) {
          const payload = (await response
            .json()
            .catch(() => null)) as ApiPayload<RoomPollResponse> | null;
          if (!hasLoadedRef.current) {
            markTerminal(
              "unavailable",
              payload?.error || "Study rooms are temporarily unavailable. Try again soon."
            );
            return;
          }
          throw new Error("Unavailable");
        }
        if (!response.ok) throw new Error(`Request failed with ${response.status}`);

        const payload = (await response
          .json()
          .catch(() => null)) as ApiPayload<RoomPollResponse> | null;
        if (!payload?.ok || !payload.room || !payload.timer) {
          throw new Error("Invalid room response");
        }

        const receivedAt = Date.now();
        const serverMs = Date.parse(payload.serverTime ?? "");
        if (Number.isFinite(serverMs)) {
          setServerOffsetMs(serverMs - (sentAt + receivedAt) / 2);
        }
        setRoom(payload.room);
        setTimer(payload.timer);
        setMembers(payload.members ?? []);
        const incoming = payload.messages ?? [];
        setMessages((previous) => mergeMessages(previous, incoming));
        cursorRef.current = nextMessageCursor(cursorRef.current, incoming);
        hasLoadedRef.current = true;
        failures = 0;
        setConnection("live");
        setConnectionMessage("");
        schedule(POLL_INTERVAL_MS);
      } catch (error) {
        if (cancelled) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        failures += 1;
        const delayMs = Math.min(10_000, 1000 * 2 ** Math.min(failures - 1, 4));
        setConnection("reconnecting");
        setConnectionMessage(
          "Connection lost — showing the last synced state. Retrying automatically."
        );
        schedule(delayMs);
      }
    };

    const onVisibilityChange = () => {
      if (cancelled) return;
      if (document.hidden) {
        clearTimer();
        controller?.abort();
      } else {
        failures = 0;
        void poll();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    if (hasLoadedRef.current) {
      setConnection("reconnecting");
    } else {
      setConnection("connecting");
    }
    void poll();

    return () => {
      cancelled = true;
      clearTimer();
      controller?.abort();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [memberIdForPoll, normalizedCode, retryNonce, markNotMember, markTerminal]);

  const handleJoin = async (displayName: string) => {
    if (joining) return;
    setJoining(true);
    setJoinError("");
    try {
      const recent = loadRecentRooms().find((entry) => entry.code === normalizedCode) ?? null;
      const memberId = recent?.memberId ?? createMemberId();
      const response = await fetch(`/api/rooms/${normalizedCode}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, displayName }),
      });
      const payload = (await response
        .json()
        .catch(() => null)) as ApiPayload<RoomJoinResponse> | null;
      if (response.status === 404) {
        markTerminal(
          "not_found",
          "This room isn't active anymore. It may have ended, or the code may be incorrect."
        );
        return;
      }
      if (response.status === 410) {
        markTerminal(
          "ended",
          "This room has ended or expired. Create a new room to study together."
        );
        return;
      }
      if (!response.ok || !payload?.ok || !payload.room || !payload.timer) {
        setJoinError(payload?.error || "Could not join the room. Try again.");
        return;
      }

      const receivedAt = Date.now();
      const serverMs = Date.parse(payload.serverTime ?? "");
      if (Number.isFinite(serverMs)) setServerOffsetMs(serverMs - receivedAt);
      setRoom(payload.room);
      setTimer(payload.timer);
      setMembers(payload.members ?? []);

      const nextIdentity: MemberIdentity = { memberId, displayName };
      saveMemberIdentity(normalizedCode, nextIdentity);
      const storedToken = recent?.hostToken ?? hostToken ?? undefined;
      recordRecentRoom({
        code: normalizedCode,
        name: payload.room.name,
        topicTitle: payload.room.topicTitle,
        topicPath: payload.room.topicPath,
        isHost: Boolean(storedToken),
        hostToken: storedToken,
        memberId,
        displayName,
        lastVisitedAt: new Date().toISOString(),
      });
      setSuggestedName(displayName);
      setGateNotice("");
      setJoinError("");
      setIdentity(nextIdentity);
    } catch {
      setJoinError("Network error. Could not join the room. Check your connection and try again.");
    } finally {
      setJoining(false);
    }
  };

  const performHostAction = useCallback(
    async (scope: HostErrorScope, body: Record<string, unknown>) => {
      if (!hostToken) {
        setHostError({ scope, message: "Host controls aren't available in this browser." });
        return;
      }
      if (pendingHostRef.current) return;
      pendingHostRef.current = true;
      setPendingHost(true);
      setHostError(null);
      const sentAt = Date.now();
      try {
        const response = await fetch(`/api/rooms/${normalizedCode}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-room-host-token": hostToken,
          },
          body: JSON.stringify(body),
        });
        const payload = (await response
          .json()
          .catch(() => null)) as ApiPayload<RoomActionResponse> | null;
        if (response.status === 404) {
          markTerminal(
            "not_found",
            "This room isn't active anymore. It may have ended, or the code may be incorrect."
          );
          return;
        }
        if (response.status === 410) {
          markTerminal(
            "ended",
            "This room has ended or expired. Create a new room to study together."
          );
          return;
        }
        if (response.status === 403 && payload?.code === "host_required") {
          setHostToken(null);
          clearStoredHostAccess(normalizedCode);
          setAccessNotice("Host controls are no longer available for this room.");
          return;
        }
        if (!response.ok || !payload?.ok || !payload.room || !payload.timer) {
          setHostError({
            scope,
            message: payload?.error || "Could not update the room. Try again.",
          });
          return;
        }
        const receivedAt = Date.now();
        const serverMs = Date.parse(payload.serverTime ?? "");
        if (Number.isFinite(serverMs)) {
          setServerOffsetMs(serverMs - (sentAt + receivedAt) / 2);
        }
        setRoom(payload.room);
        setTimer(payload.timer);
        setConnection("live");
        setConnectionMessage("");
      } catch {
        setHostError({
          scope,
          message: "Network error. The change may not have been saved.",
        });
      } finally {
        pendingHostRef.current = false;
        setPendingHost(false);
      }
    },
    [hostToken, normalizedCode, markTerminal]
  );

  const handleStepAction = (body: {
    type: "step";
    stepIndex?: number;
    delta?: number;
  }) => {
    void performHostAction("topic", body);
  };

  const handleTimerAction = (body: {
    type: "timer";
    action: "start" | "pause" | "reset" | "set" | "adjust";
    durationSeconds?: number;
    deltaSeconds?: number;
  }) => {
    void performHostAction("timer", body);
  };

  const handleSendMessage = async (rawBody: string): Promise<string | null> => {
    if (!identity) return "Join the room first.";
    if (sendingMessageRef.current) return "Please wait for your last message to send.";
    const validation = validateMessageBody(rawBody);
    if (!validation.ok) return validation.error;
    sendingMessageRef.current = true;
    setSendingMessage(true);
    try {
      const response = await fetch(`/api/rooms/${normalizedCode}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: identity.memberId,
          body: validation.value,
          displayName: identity.displayName,
        }),
      });
      const payload = (await response
        .json()
        .catch(() => null)) as ApiPayload<RoomMessageResponse> | null;
      if (response.status === 403 && payload?.code === "not_member") {
        markNotMember("You were disconnected from this room. Rejoin to continue.");
        return "You were disconnected. Rejoin to send messages.";
      }
      if (response.status === 404) {
        markTerminal(
          "not_found",
          "This room isn't active anymore. It may have ended, or the code may be incorrect."
        );
        return "This room has ended.";
      }
      if (response.status === 410) {
        markTerminal(
          "ended",
          "This room has ended or expired. Create a new room to study together."
        );
        return "This room has ended.";
      }
      if (!response.ok || !payload?.ok || !payload.message) {
        return payload?.error || "Message could not be sent. Try again.";
      }
      const sent = payload.message;
      setMessages((previous) => mergeMessages(previous, [sent]));
      return null;
    } catch {
      return "Network error. Your message was not sent.";
    } finally {
      sendingMessageRef.current = false;
      setSendingMessage(false);
    }
  };

  const handleEndRoom = async () => {
    if (!hostToken || endPending) return;
    setEndPending(true);
    setEndError("");
    try {
      const response = await fetch(`/api/rooms/${normalizedCode}`, {
        method: "DELETE",
        headers: { "x-room-host-token": hostToken },
      });
      const payload = (await response
        .json()
        .catch(() => null)) as ApiPayload<RoomDeleteResponse> | null;
      if (response.ok && payload?.ok) {
        clearMemberIdentity(normalizedCode);
        removeStoredRecentRoom(normalizedCode);
        setIdentity(null);
        setConfirmingEnd(false);
        router.push("/rooms");
        return;
      }
      if (response.status === 404) {
        markTerminal(
          "not_found",
          "This room isn't active anymore. It may have ended, or the code may be incorrect."
        );
        return;
      }
      if (response.status === 410) {
        markTerminal(
          "ended",
          "This room has ended or expired. Create a new room to study together."
        );
        return;
      }
      if (response.status === 403 && payload?.code === "host_required") {
        setHostToken(null);
        clearStoredHostAccess(normalizedCode);
        setAccessNotice("Host controls are no longer available for this room.");
        return;
      }
      setEndError(payload?.error || "Could not end the room. Try again.");
    } catch {
      setEndError("Network error. Could not end the room.");
    } finally {
      setEndPending(false);
    }
  };

  const handleLeave = async () => {
    if (!identity || leaving) return;
    setLeaving(true);
    try {
      const response = await fetch(`/api/rooms/${normalizedCode}/leave`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId: identity.memberId }),
      });
      const payload = (await response
        .json()
        .catch(() => null)) as ApiPayload<RoomLeaveResponse> | null;
      if (!response.ok || !payload?.ok) {
        // Presence expires automatically after 15 seconds even if leave fails.
      }
    } catch {
      // Best-effort leave; the local identity is still cleared below.
    }
    clearMemberIdentity(normalizedCode);
    const recent = loadRecentRooms().find((entry) => entry.code === normalizedCode);
    if (recent) {
      recordRecentRoom({
        code: recent.code,
        name: recent.name,
        topicTitle: recent.topicTitle,
        topicPath: recent.topicPath,
        isHost: Boolean(recent.hostToken),
        hostToken: recent.hostToken,
        memberId: recent.memberId ?? identity.memberId,
        displayName: recent.displayName ?? identity.displayName,
        lastVisitedAt: new Date().toISOString(),
      });
    }
    router.push("/rooms");
  };

  const showCopied = (kind: "code" | "link") => {
    if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    setCopied(kind);
    copiedTimerRef.current = window.setTimeout(() => setCopied(null), 2000);
  };

  const handleCopyCode = async () => {
    const succeeded = await copyTextToClipboard(normalizedCode);
    if (succeeded) showCopied("code");
  };

  const handleCopyInviteLink = async () => {
    const link = `${window.location.origin}/rooms/${normalizedCode}`;
    const succeeded = await copyTextToClipboard(link);
    if (succeeded) showCopied("link");
  };

  const retryFromTerminal = () => {
    setTerminal(null);
    setConnection("connecting");
    setConnectionMessage("");
    setRetryNonce((value) => value + 1);
  };

  const retryNow = () => {
    setConnection("connecting");
    setConnectionMessage("");
    setRetryNonce((value) => value + 1);
  };

  if (terminal) {
    const variant =
      terminal.kind === "not_found"
        ? "not-found"
        : terminal.kind === "ended"
          ? "ended"
          : "unavailable";
    const title =
      terminal.kind === "not_found"
        ? "Room not found"
        : terminal.kind === "ended"
          ? "This room has ended"
          : "Study rooms are unavailable right now";
    return (
      <div className="csc-page">
        <div className="mx-auto w-full max-w-2xl space-y-6">
          <Link
            href="/rooms"
            className="focus-ring inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All study rooms
          </Link>
          <RoomStatusCard variant={variant} title={title} description={terminal.message}>
            <div className="flex flex-wrap items-center gap-3">
              {terminal.kind === "unavailable" ? (
                <button
                  type="button"
                  onClick={retryFromTerminal}
                  className="focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Try again
                </button>
              ) : null}
              <Link
                href="/rooms"
                className={
                  terminal.kind === "unavailable"
                    ? "focus-ring inline-flex h-10 items-center justify-center rounded-full border border-[var(--csc-line-strong)] px-4 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)]"
                    : "focus-ring inline-flex h-10 items-center justify-center rounded-full bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
                }
              >
                Back to study rooms
              </Link>
              {terminal.kind === "unavailable" ? (
                <Link
                  href="/topics"
                  className="focus-ring inline-flex h-10 items-center justify-center rounded-full border border-[var(--csc-line-strong)] px-4 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)]"
                >
                  Browse topics
                </Link>
              ) : null}
            </div>
          </RoomStatusCard>
        </div>
      </div>
    );
  }

  if (identity === undefined) {
    return (
      <div className="csc-page">
        <div className="mx-auto w-full max-w-xl space-y-6">
          <Link
            href="/rooms"
            className="focus-ring inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All study rooms
          </Link>
          <div
            role="status"
            aria-live="polite"
            className="flex min-w-0 items-center gap-3 rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] p-6"
          >
            <Loader2
              className="h-5 w-5 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Loading study room…</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Checking for your saved spot on this device.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (identity === null) {
    return (
      <RoomJoinGate
        code={normalizedCode}
        initialDisplayName={suggestedName}
        notice={gateNotice || undefined}
        busy={joining}
        error={joinError}
        onJoin={handleJoin}
      />
    );
  }

  const activeIdentity = identity;
  const isHost = Boolean(hostToken);
  const connectionLive = connection === "live";
  const connectionConnecting = connection === "connecting";

  return (
    <div className="csc-page">
      <div className="mx-auto w-full max-w-6xl space-y-6 sm:space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/rooms"
            className="focus-ring inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All study rooms
          </Link>
          <span className="hidden text-[11px] text-muted-foreground sm:inline">
            Free · no account · rooms expire after 48 hours
          </span>
        </div>

        <header className="min-w-0 border-b border-[var(--csc-line)] pb-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h1 className="min-w-0 break-words font-display text-[clamp(2rem,4.5vw,3.25rem)] font-extrabold leading-[0.94] tracking-[-0.045em] text-foreground">
                  {room?.name ?? "Study room"}
                </h1>
                <span
                  role="status"
                  aria-live="polite"
                  className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold ${
                    connectionLive
                      ? "text-primary"
                      : "text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {connectionLive ? (
                    <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : connectionConnecting ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {connectionLive
                    ? "Live"
                    : connectionConnecting
                      ? "Connecting…"
                      : "Reconnecting…"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 font-mono text-sm font-semibold tracking-[0.16em] text-foreground">
                  <Hash className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  {normalizedCode}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className={secondaryButtonClass}
                >
                  {copied === "code" ? (
                    <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copied === "code" ? "Copied!" : "Copy code"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyInviteLink()}
                  className={secondaryButtonClass}
                >
                  {copied === "link" ? (
                    <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copied === "link" ? "Invite link copied!" : "Copy invite link"}
                </button>
              </div>
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-2 lg:justify-end">
              {isHost ? (
                <>
                  {confirmingEnd ? (
                    <div
                      role="group"
                      aria-label="Confirm end room"
                      className="flex flex-wrap items-center gap-2"
                    >
                      <button
                        type="button"
                        disabled={endPending}
                        onClick={() => void handleEndRoom()}
                        className="focus-ring inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-red-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:pointer-events-none disabled:opacity-60 dark:bg-red-500 dark:hover:bg-red-400"
                      >
                        {endPending ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                            aria-hidden="true"
                          />
                        ) : (
                          <Power className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {endPending ? "Ending…" : "End for everyone"}
                      </button>
                      <button
                        type="button"
                        disabled={endPending}
                        onClick={() => {
                          setConfirmingEnd(false);
                          setEndError("");
                        }}
                        className={secondaryButtonClass}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmingEnd(true);
                        setEndError("");
                      }}
                      className="focus-ring inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-red-500/30 px-3.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-500/[0.06] dark:text-red-300"
                    >
                      <Power className="h-3.5 w-3.5" aria-hidden="true" />
                      End room
                    </button>
                  )}
                  <Link href="/rooms" className={secondaryButtonClass}>
                    Lobby
                  </Link>
                </>
              ) : (
                <button
                  type="button"
                  disabled={leaving}
                  onClick={() => void handleLeave()}
                  className={secondaryButtonClass}
                >
                  {leaving ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {leaving ? "Leaving…" : "Leave room"}
                </button>
              )}
            </div>
          </div>

          {confirmingEnd ? (
            <p className="mt-3 text-[11px] text-muted-foreground lg:text-right">
              This deletes the room and chat for everyone. It can&apos;t be undone.
            </p>
          ) : null}
          {endError ? (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-red-500/30 bg-red-500/[0.06] px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
            >
              {endError}
            </p>
          ) : null}

          <div className="mt-5 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
            <p className="shrink-0 text-xs font-semibold text-foreground">
              {members.length} active {members.length === 1 ? "member" : "members"}
            </p>
            {members.length > 0 ? (
              <ul
                className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5"
                aria-label="Active members"
              >
                {members.map((member) => (
                  <li
                    key={member.memberId}
                    className="inline-flex min-w-0 items-center gap-1.5 text-xs text-foreground"
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 max-w-[10rem] break-words font-medium leading-snug">
                      {member.displayName}
                    </span>
                    {member.memberId === activeIdentity.memberId ? (
                      <span className="shrink-0 text-muted-foreground">(you)</span>
                    ) : null}
                    {member.isHost ? (
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-muted-foreground">
                        <Crown className="h-2.5 w-2.5" aria-hidden="true" />
                        Host
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-xs text-muted-foreground">Waiting for presence…</span>
            )}
          </div>
          <span className="sr-only" role="status" aria-live="polite">
            {copied === "code"
              ? "Room code copied to clipboard."
              : copied === "link"
                ? "Invite link copied to clipboard."
                : ""}
          </span>
        </header>

        {accessNotice ? (
          <div
            role="alert"
            className="flex min-w-0 items-start gap-2 rounded-2xl border border-[var(--csc-line)] bg-[var(--csc-surface)] px-4 py-3 text-xs text-muted-foreground"
          >
            <WifiOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <p className="min-w-0 break-words">{accessNotice}</p>
          </div>
        ) : null}

        {connection === "reconnecting" ? (
          <div
            role="region"
            aria-label="Connection warning"
            className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] px-4 py-3 text-xs text-amber-900 dark:text-amber-100"
          >
            <p className="flex min-w-0 items-start gap-2">
              <WifiOff className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">
                {connectionMessage ||
                  "Connection lost — showing the last synced state. Retrying automatically."}
              </span>
            </p>
            <button
              type="button"
              onClick={retryNow}
              className="focus-ring inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full border border-amber-600/40 bg-background px-3 text-[11px] font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)]"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Retry now
            </button>
          </div>
        ) : null}

        {room && timer ? (
          <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="min-w-0 space-y-5">
              <RoomTimerPanel
                timer={timer}
                serverOffsetMs={serverOffsetMs}
                isHost={isHost}
                pending={pendingHost}
                error={hostError?.scope === "timer" ? hostError.message : ""}
                onTimerAction={handleTimerAction}
              />
              <RoomTopicPanel
                room={room}
                isHost={isHost}
                pending={pendingHost}
                error={hostError?.scope === "topic" ? hostError.message : ""}
                onStepAction={handleStepAction}
              />
            </div>
            <div className="min-w-0 lg:sticky lg:top-24">
              <RoomChatPanel
                messages={messages}
                members={members}
                selfMemberId={activeIdentity.memberId}
                sending={sendingMessage}
                onSend={handleSendMessage}
              />
            </div>
          </div>
        ) : (
          <div
            role="status"
            aria-live="polite"
            className="flex min-w-0 items-center gap-3 rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] p-6"
          >
            <Loader2
              className="h-5 w-5 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Syncing the room…</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Pulling the latest step, timer, and chat from the server.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
