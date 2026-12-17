"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  Crown,
  Loader2,
  MessageSquare,
  Send,
  Users,
} from "lucide-react";
import type { RoomMemberDto, RoomMessageDto } from "@/lib/study-rooms";

function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return "";
  }
}

export function RoomChatPanel({
  messages,
  members,
  selfMemberId,
  sending,
  onSend,
}: {
  messages: RoomMessageDto[];
  members: RoomMemberDto[];
  selfMemberId: string | null;
  sending: boolean;
  onSend: (body: string) => Promise<string | null>;
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const submittingRef = useRef(false);
  const nearBottomRef = useRef(true);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const lastMessageId = messages.length > 0 ? messages[messages.length - 1]?.id ?? 0 : 0;

  const handleScroll = () => {
    const element = scrollRef.current;
    if (!element) return;
    nearBottomRef.current =
      element.scrollHeight - element.scrollTop - element.clientHeight < 80;
  };

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    if (nearBottomRef.current) {
      element.scrollTop = element.scrollHeight;
    }
  }, [messages.length, lastMessageId]);

  const submit = async () => {
    if (sending || submittingRef.current) return;
    if (draft.trim().length === 0) {
      setError("Write a message first.");
      return;
    }
    setError("");
    submittingRef.current = true;
    try {
      const failure = await onSend(draft);
      if (failure) {
        setError(failure);
        return;
      }
      setDraft("");
      nearBottomRef.current = true;
      textareaRef.current?.focus();
    } finally {
      submittingRef.current = false;
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit();
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      if (event.nativeEvent.isComposing) return;
      event.preventDefault();
      void submit();
    }
  };

  const hostIds = new Set(
    members.filter((member) => member.isHost).map((member) => member.memberId)
  );

  return (
    <section
      aria-labelledby="room-chat-heading"
      className="glass-card relative min-w-0 overflow-hidden rounded-2xl p-5 sm:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
      />
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2
            id="room-chat-heading"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-foreground"
          >
            <MessageSquare className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            Room chat
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Plain-text messages synced with everyone in the room. New messages arrive within a
            couple of seconds.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,210px)_minmax(0,1fr)]">
        <aside aria-label="People in this room" className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            People ({members.length})
          </p>
          {members.length === 0 ? (
            <p className="mt-2 text-xs text-muted-foreground">Waiting for others…</p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-1.5 lg:max-h-80 lg:flex-col lg:flex-nowrap lg:gap-1 lg:overflow-y-auto lg:pr-1">
              {members.map((member) => (
                <li
                  key={member.memberId}
                  className="flex min-w-0 items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1.5 text-xs"
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 dark:bg-emerald-400"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 break-words font-medium leading-snug text-foreground">
                    {member.displayName}
                  </span>
                  {member.memberId === selfMemberId ? (
                    <span className="shrink-0 text-[10px] text-muted-foreground">(you)</span>
                  ) : null}
                  {member.isHost ? (
                    <span className="ml-auto inline-flex shrink-0 items-center gap-0.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">
                      <Crown className="h-2.5 w-2.5" aria-hidden="true" />
                      Host
                      <span className="sr-only"> (room host)</span>
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 hidden text-[11px] leading-relaxed text-muted-foreground lg:block">
            Online dots update live as people join or leave.
          </p>
        </aside>

        <div className="min-w-0">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            aria-label="Room chat messages"
            tabIndex={0}
            className="h-72 overflow-y-auto rounded-xl border border-border bg-background/50 p-3 sm:h-80"
          >
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-secondary/40 text-muted-foreground">
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="text-sm font-semibold text-foreground">Say hello</p>
                <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                  Messages are visible to everyone in this room. Share a quick intro or what you
                  want to focus on.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {messages.map((message) => {
                  const own = message.memberId === selfMemberId;
                  const authorIsHost = hostIds.has(message.memberId);
                  const time = formatMessageTime(message.createdAt);
                  return (
                    <div
                      key={message.id}
                      className={`flex min-w-0 flex-col ${own ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`min-w-0 max-w-[88%] rounded-2xl px-3 py-2 text-sm sm:max-w-[80%] ${
                          own
                            ? "rounded-br-md bg-foreground text-background"
                            : "rounded-bl-md border border-border bg-secondary/50 text-foreground"
                        }`}
                      >
                        <div
                          className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] ${
                            own ? "text-background/75" : "text-muted-foreground"
                          }`}
                        >
                          <span className="break-words font-semibold">
                            {own ? "You" : message.displayName}
                          </span>
                          {authorIsHost && !own ? (
                            <span className="inline-flex items-center gap-0.5 font-semibold uppercase tracking-wide">
                              <Crown className="h-2.5 w-2.5" aria-hidden="true" />
                              Host
                            </span>
                          ) : null}
                          {time ? <time dateTime={message.createdAt}>{time}</time> : null}
                        </div>
                        <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed">
                          {message.body}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mt-3 space-y-2" noValidate>
            <label htmlFor="room-chat-message" className="sr-only">
              Message
            </label>
            <textarea
              id="room-chat-message"
              ref={textareaRef}
              rows={2}
              maxLength={500}
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                if (error) setError("");
              }}
              onKeyDown={handleKeyDown}
              placeholder="Write a message… (Enter to send, Shift+Enter for a new line)"
              aria-describedby="room-chat-hint"
              className="w-full resize-y rounded-xl border border-border bg-background px-3 py-2 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p id="room-chat-hint" className="text-[11px] text-muted-foreground">
                Enter to send · Shift+Enter for a new line ·{" "}
                <span
                  className={
                    draft.length > 450
                      ? "font-semibold text-amber-700 dark:text-amber-300"
                      : "tabular-nums"
                  }
                >
                  {draft.length}/500
                </span>
              </p>
              <button
                type="submit"
                disabled={sending || draft.trim().length === 0}
                aria-busy={sending}
                className="focus-ring inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-foreground px-3.5 text-xs font-semibold text-background transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
              >
                {sending ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {sending ? "Sending…" : "Send"}
              </button>
            </div>
            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
              >
                {error}
              </p>
            ) : null}
          </form>
        </div>
      </div>
    </section>
  );
}
