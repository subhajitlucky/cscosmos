"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Crown,
  Hash,
  Loader2,
  PlusCircle,
  ShieldCheck,
  Ticket,
  Users,
  X,
} from "lucide-react";
import {
  ROOM_NAME_MAX_LENGTH,
  STEP_PRESETS,
  TIMER_PRESETS_MINUTES,
  normalizeRoomCode,
  validateDisplayName,
  validateRoomName,
  validateStepCount,
  validateTimerDurationSeconds,
  validateTopicPath,
  type RoomApiError,
  type RoomCreateResponse,
  type RecentRoom,
  type StudyRoomTopicCatalogEntry,
} from "@/lib/study-rooms";
import { RoomStatusCard } from "./RoomStatusCard";
import { copyTextToClipboard } from "./clipboard";
import {
  clearMemberIdentity,
  createMemberId,
  loadRecentRooms,
  recordRecentRoom,
  removeStoredRecentRoom,
  saveMemberIdentity,
} from "./room-storage";

type ApiPayload<T> = Partial<T> & Partial<RoomApiError>;

const labelClass =
  "block text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground";
const inputClass =
  "mt-2 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const optionButtonClass =
  "focus-ring inline-flex h-9 min-w-10 items-center justify-center rounded-lg border px-3 text-xs font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50";
const optionSelectedClass = "border-foreground bg-foreground text-background";
const optionIdleClass =
  "border-border bg-background text-foreground hover:bg-secondary/60";

function extractRoomCode(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const urlMatch = trimmed.match(/\/rooms\/([A-Za-z0-9]+)/i);
  const candidate = urlMatch ? urlMatch[1] ?? "" : trimmed.split(/[?#\s]/)[0] ?? "";
  return normalizeRoomCode(candidate);
}

function formatVisited(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

const STEP_OPTIONS: Array<number | "custom"> = [...STEP_PRESETS, "custom"];
const TIMER_OPTIONS: Array<number | "custom"> = [...TIMER_PRESETS_MINUTES, "custom"];

export function RoomsLobby({
  configured,
  topics,
}: {
  configured: boolean;
  topics: StudyRoomTopicCatalogEntry[];
}) {
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [roomName, setRoomName] = useState("");
  const [topicMode, setTopicMode] = useState<"catalog" | "custom">("catalog");
  const [topicSearch, setTopicSearch] = useState("");
  const [selectedPath, setSelectedPath] = useState(topics[0]?.canonicalPath ?? "");
  const [customPath, setCustomPath] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [stepChoice, setStepChoice] = useState<number | "custom">(5);
  const [customSteps, setCustomSteps] = useState("4");
  const [timerChoice, setTimerChoice] = useState<number | "custom">(25);
  const [customMinutes, setCustomMinutes] = useState("30");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const [joinInput, setJoinInput] = useState("");
  const [joinError, setJoinError] = useState("");

  const [recentRooms, setRecentRooms] = useState<RecentRoom[]>([]);
  const [recentLoaded, setRecentLoaded] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<{
    code: string;
    status: "copied" | "failed";
  } | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setRecentRooms(loadRecentRooms());
    setRecentLoaded(true);
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const query = topicSearch.trim().toLowerCase();
  const filteredTopics = query
    ? topics.filter(
        (topic) =>
          topic.name.toLowerCase().includes(query) ||
          topic.domainName.toLowerCase().includes(query) ||
          topic.domain.toLowerCase().includes(query) ||
          topic.canonicalPath.toLowerCase().includes(query)
      )
    : topics;
  const selectedTopic = topics.find((topic) => topic.canonicalPath === selectedPath) ?? null;

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (creating) return;
    setFormError("");

    const displayResult = validateDisplayName(displayName);
    if (!displayResult.ok) {
      setFormError(displayResult.error);
      return;
    }
    const nameResult = validateRoomName(roomName);
    if (!nameResult.ok) {
      setFormError(nameResult.error);
      return;
    }

    let topicPayload: { topicPath: string; topicTitle?: string; topicDomain?: string };
    if (topicMode === "catalog") {
      if (!selectedTopic) {
        setFormError("Choose a topic from the catalog, or switch to Custom path.");
        return;
      }
      topicPayload = {
        topicPath: selectedTopic.canonicalPath,
        topicTitle: selectedTopic.name,
        topicDomain: selectedTopic.domain,
      };
    } else {
      const pathResult = validateTopicPath(customPath);
      if (!pathResult.ok) {
        setFormError(pathResult.error);
        return;
      }
      topicPayload = { topicPath: pathResult.value };
      const trimmedTitle = customTitle.trim();
      if (trimmedTitle.length > 0) {
        if (trimmedTitle.length > 120) {
          setFormError("Topic title must be 120 characters or fewer.");
          return;
        }
        topicPayload.topicTitle = trimmedTitle;
      }
    }

    let stepCount: number;
    if (stepChoice === "custom") {
      const parsedSteps = customSteps.trim() === "" ? Number.NaN : Number(customSteps);
      const stepResult = validateStepCount(parsedSteps);
      if (!stepResult.ok) {
        setFormError(stepResult.error);
        return;
      }
      stepCount = stepResult.value;
    } else {
      stepCount = stepChoice;
    }

    let minutes: number;
    if (timerChoice === "custom") {
      const parsedMinutes = customMinutes.trim() === "" ? Number.NaN : Number(customMinutes);
      if (!Number.isInteger(parsedMinutes) || parsedMinutes < 5 || parsedMinutes > 180) {
        setFormError("Custom timer must be a whole number between 5 and 180 minutes.");
        return;
      }
      minutes = parsedMinutes;
    } else {
      minutes = timerChoice;
    }
    const durationResult = validateTimerDurationSeconds(minutes * 60);
    if (!durationResult.ok) {
      setFormError(durationResult.error);
      return;
    }

    const memberId = createMemberId();
    setCreating(true);
    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nameResult.value,
          ...topicPayload,
          stepCount,
          timerDurationSeconds: durationResult.value,
          displayName: displayResult.value,
          memberId,
        }),
      });
      const payload = (await response.json().catch(() => null)) as ApiPayload<RoomCreateResponse> | null;
      if (!response.ok || !payload?.ok || !payload.room || !payload.hostToken) {
        setFormError(
          payload?.error ||
            (response.status === 503
              ? "Study rooms are temporarily unavailable. Try again later."
              : "Could not create the room. Try again.")
        );
        return;
      }
      const created = payload.room;
      const resolvedMemberId = payload.memberId ?? memberId;
      saveMemberIdentity(created.code, {
        memberId: resolvedMemberId,
        displayName: displayResult.value,
      });
      const nextRecent = recordRecentRoom({
        code: created.code,
        name: created.name,
        topicTitle: created.topicTitle,
        topicPath: created.topicPath,
        isHost: true,
        hostToken: payload.hostToken,
        memberId: resolvedMemberId,
        displayName: displayResult.value,
        lastVisitedAt: new Date().toISOString(),
      });
      setRecentRooms(nextRecent);
      router.push(`/rooms/${created.code}`);
    } catch {
      setFormError("Network error. Could not create the room. Check your connection and try again.");
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setJoinError("");
    const code = extractRoomCode(joinInput);
    if (!code) {
      setJoinError(
        "Enter a valid room code (8–10 letters and numbers, no I/O/0/1) or paste an invite link."
      );
      return;
    }
    router.push(`/rooms/${code}`);
  };

  const handleCopyCode = async (code: string) => {
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    const succeeded = await copyTextToClipboard(code);
    setCopyFeedback({ code, status: succeeded ? "copied" : "failed" });
    copyTimerRef.current = window.setTimeout(() => setCopyFeedback(null), 2000);
  };

  const handleRemoveRecent = (code: string) => {
    setRecentRooms(removeStoredRecentRoom(code));
    clearMemberIdentity(code);
    if (copyFeedback?.code === code) setCopyFeedback(null);
  };

  return (
    <div className="py-10 md:py-12">
      <div className="page-container max-w-5xl space-y-6 md:space-y-8">
        <header className="min-w-0 max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-primary/70">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Live Study Rooms
            </p>
            <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-emerald-800 dark:text-emerald-200">
              Free · no account
            </span>
          </div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
            Study Rooms
          </h1>
          <p className="text-muted-foreground">
            Run a synchronized focus session with friends or classmates. Pick a topic, move
            through shared steps, count down the same focus timer, and chat live — all with a
            guest-friendly room code and no sign-up.
          </p>
          <ul className="flex flex-wrap gap-2 pt-1 text-xs text-muted-foreground">
            {[
              "Shared steps stay in sync",
              "One focus timer for everyone",
              "Live room chat",
              "Codes work on any device",
            ].map((item) => (
              <li
                key={item}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/30 px-2.5 py-1"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400"
                  aria-hidden="true"
                />
                {item}
              </li>
            ))}
          </ul>
        </header>

        {!configured ? (
          <RoomStatusCard
            variant="unavailable"
            title="Study rooms are unavailable right now"
            description="The live room service isn't configured on this deployment, so rooms can't be created or joined here. You can still explore the topic catalog and keep learning locally."
          >
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/topics"
                className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90"
              >
                Browse topics
              </Link>
              <Link
                href="/"
                className="focus-ring inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/50"
              >
                Back to CSCosmos
              </Link>
            </div>
          </RoomStatusCard>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3 lg:items-start">
            <section
              aria-labelledby="create-room-heading"
              className="glass-card min-w-0 rounded-2xl p-5 sm:p-6 lg:col-span-2"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/40 text-foreground">
                  <PlusCircle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="create-room-heading"
                    className="text-lg font-bold tracking-tight text-foreground"
                  >
                    Create a study room
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    You&apos;ll be the host for this room and get host controls for the shared
                    steps and focus timer.
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreate} className="mt-5 space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <label htmlFor="room-display-name" className={labelClass}>
                      Your display name
                    </label>
                    <input
                      id="room-display-name"
                      name="displayName"
                      type="text"
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      maxLength={24}
                      placeholder="e.g. Ada"
                      autoComplete="off"
                      required
                      className={inputClass}
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      1–24 characters. Shown to others in the room — no email needed.
                    </p>
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="room-name" className={labelClass}>
                      Room name
                    </label>
                    <input
                      id="room-name"
                      name="name"
                      type="text"
                      value={roomName}
                      onChange={(event) => setRoomName(event.target.value)}
                      maxLength={ROOM_NAME_MAX_LENGTH}
                      placeholder="e.g. Friday Algorithms Sprint"
                      autoComplete="off"
                      required
                      className={inputClass}
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      1–{ROOM_NAME_MAX_LENGTH} characters. Give the session a clear focus.
                    </p>
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span id="room-topic-label" className={labelClass}>
                      Topic
                    </span>
                    <div
                      role="group"
                      aria-label="Topic source"
                      className="inline-flex rounded-lg border border-border bg-secondary/40 p-0.5"
                    >
                      <button
                        type="button"
                        aria-pressed={topicMode === "catalog"}
                        onClick={() => setTopicMode("catalog")}
                        className={`focus-ring rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          topicMode === "catalog"
                            ? "bg-background text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Topic catalog
                      </button>
                      <button
                        type="button"
                        aria-pressed={topicMode === "custom"}
                        onClick={() => setTopicMode("custom")}
                        className={`focus-ring rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          topicMode === "custom"
                            ? "bg-background text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Custom path
                      </button>
                    </div>
                  </div>

                  {topicMode === "catalog" ? (
                    <div className="mt-2 min-w-0">
                      <label htmlFor="room-topic-search" className="sr-only">
                        Search topics
                      </label>
                      <input
                        id="room-topic-search"
                        type="search"
                        value={topicSearch}
                        onChange={(event) => setTopicSearch(event.target.value)}
                        placeholder="Search topics by name, domain, or path…"
                        autoComplete="off"
                        className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      />
                      <div
                        role="group"
                        aria-labelledby="room-topic-label"
                        className="mt-2 max-h-56 space-y-1 overflow-y-auto rounded-xl border border-border bg-background/60 p-1.5"
                      >
                        {filteredTopics.length === 0 ? (
                          <p className="px-2.5 py-4 text-center text-xs text-muted-foreground">
                            No topics match “{topicSearch.trim()}”. Try another search or switch
                            to Custom path.
                          </p>
                        ) : (
                          filteredTopics.map((topic) => {
                            const selected = topic.canonicalPath === selectedPath;
                            return (
                              <button
                                key={topic.canonicalPath}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => setSelectedPath(topic.canonicalPath)}
                                className={`focus-ring flex w-full min-w-0 items-start gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                                  selected
                                    ? "bg-secondary text-foreground"
                                    : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                    selected
                                      ? "border-foreground bg-foreground text-background"
                                      : "border-border"
                                  }`}
                                >
                                  {selected ? <Check className="h-2.5 w-2.5" /> : null}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block break-words text-sm font-medium text-foreground">
                                    {topic.name}
                                  </span>
                                  <span className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                                    <span>{topic.domainName}</span>
                                    <span className="break-all font-mono">{topic.canonicalPath}</span>
                                  </span>
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                      <p className="mt-1.5 break-words text-xs text-muted-foreground">
                        {selectedTopic
                          ? `Selected: ${selectedTopic.name} · ${selectedTopic.canonicalPath}`
                          : "Pick a topic from the catalog above."}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-2 grid gap-3 sm:grid-cols-2">
                      <div className="min-w-0">
                        <label htmlFor="room-custom-path" className="sr-only">
                          Custom topic path
                        </label>
                        <input
                          id="room-custom-path"
                          type="text"
                          value={customPath}
                          onChange={(event) => setCustomPath(event.target.value)}
                          placeholder="/custom/my-topic"
                          autoComplete="off"
                          spellCheck={false}
                          maxLength={200}
                          className={`${inputClass} mt-0 font-mono`}
                        />
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          Any local path starting with a single /. Catalog paths use their
                          canonical title automatically.
                        </p>
                      </div>
                      <div className="min-w-0">
                        <label htmlFor="room-custom-title" className="sr-only">
                          Custom topic title (optional)
                        </label>
                        <input
                          id="room-custom-title"
                          type="text"
                          value={customTitle}
                          onChange={(event) => setCustomTitle(event.target.value)}
                          placeholder="Optional title"
                          autoComplete="off"
                          maxLength={120}
                          className={`${inputClass} mt-0`}
                        />
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          Leave blank to generate a title from the path.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <span id="room-steps-label" className={labelClass}>
                      Session steps
                    </span>
                    <div
                      role="group"
                      aria-labelledby="room-steps-label"
                      className="mt-2 flex flex-wrap gap-2"
                    >
                      {STEP_OPTIONS.map((option) => {
                        const selected = stepChoice === option;
                        return (
                          <button
                            key={String(option)}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setStepChoice(option)}
                            className={`${optionButtonClass} ${
                              selected ? optionSelectedClass : optionIdleClass
                            }`}
                          >
                            {option === "custom" ? "Custom" : option}
                          </button>
                        );
                      })}
                    </div>
                    {stepChoice === "custom" ? (
                      <div className="mt-2 flex items-center gap-2">
                        <label
                          htmlFor="room-custom-steps"
                          className="text-xs text-muted-foreground"
                        >
                          Custom steps (1–20)
                        </label>
                        <input
                          id="room-custom-steps"
                          type="number"
                          min={1}
                          max={20}
                          step={1}
                          inputMode="numeric"
                          value={customSteps}
                          onChange={(event) => setCustomSteps(event.target.value)}
                          className="h-9 w-24 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        />
                      </div>
                    ) : null}
                  </div>

                  <div className="min-w-0">
                    <span id="room-timer-label" className={labelClass}>
                      Focus timer
                    </span>
                    <div
                      role="group"
                      aria-labelledby="room-timer-label"
                      className="mt-2 flex flex-wrap gap-2"
                    >
                      {TIMER_OPTIONS.map((option) => {
                        const selected = timerChoice === option;
                        return (
                          <button
                            key={String(option)}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setTimerChoice(option)}
                            className={`${optionButtonClass} ${
                              selected ? optionSelectedClass : optionIdleClass
                            }`}
                          >
                            {option === "custom" ? "Custom" : `${option} min`}
                          </button>
                        );
                      })}
                    </div>
                    {timerChoice === "custom" ? (
                      <div className="mt-2 flex items-center gap-2">
                        <label
                          htmlFor="room-custom-minutes"
                          className="text-xs text-muted-foreground"
                        >
                          Custom minutes (5–180)
                        </label>
                        <input
                          id="room-custom-minutes"
                          type="number"
                          min={5}
                          max={180}
                          step={1}
                          inputMode="numeric"
                          value={customMinutes}
                          onChange={(event) => setCustomMinutes(event.target.value)}
                          className="h-9 w-24 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-foreground/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        />
                      </div>
                    ) : null}
                  </div>
                </div>

                {formError ? (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
                  >
                    {formError}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={creating}
                  aria-busy={creating}
                  className="focus-ring inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-60 sm:w-auto sm:px-5"
                >
                  {creating ? (
                    <Loader2
                      className="h-4 w-4 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <Users className="h-4 w-4" aria-hidden="true" />
                  )}
                  {creating ? "Creating room…" : "Create study room"}
                  {!creating ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
                </button>
              </form>
            </section>

            <div className="min-w-0 space-y-4">
              <section
                aria-labelledby="join-room-heading"
                className="glass-card min-w-0 rounded-2xl p-5 sm:p-6"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/40 text-foreground">
                    <Ticket className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="join-room-heading"
                      className="text-lg font-bold tracking-tight text-foreground"
                    >
                      Join with a code
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Got a room code or invite link? You&apos;ll pick a display name on the next
                      screen.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleJoin} className="mt-5 space-y-3" noValidate>
                  <div>
                    <label htmlFor="room-join-code" className={labelClass}>
                      Room code or invite link
                    </label>
                    <input
                      id="room-join-code"
                      name="roomCode"
                      type="text"
                      value={joinInput}
                      onChange={(event) => setJoinInput(event.target.value)}
                      placeholder="ABCD2345"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      maxLength={200}
                      aria-invalid={joinError ? true : undefined}
                      aria-describedby={joinError ? "room-join-error" : "room-join-hint"}
                      className={`${inputClass} font-mono uppercase tracking-[0.12em] placeholder:font-sans placeholder:tracking-normal"`}
                    />
                    <p id="room-join-hint" className="mt-1.5 text-xs text-muted-foreground">
                      Codes are 8–10 characters, like ABCD2345. You can also paste a full
                      /rooms/… link.
                    </p>
                    {joinError ? (
                      <p
                        id="room-join-error"
                        role="alert"
                        className="mt-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
                      >
                        {joinError}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="submit"
                    className="focus-ring inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/60"
                  >
                    Open room
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </section>

              <section
                aria-labelledby="how-rooms-work-heading"
                className="glass-card min-w-0 rounded-2xl p-5"
              >
                <h2
                  id="how-rooms-work-heading"
                  className="flex items-center gap-2 text-sm font-bold tracking-tight text-foreground"
                >
                  <Hash className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  How a room works
                </h2>
                <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted-foreground">
                  <li className="flex gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/40 font-mono text-[10px] font-semibold text-foreground">
                      1
                    </span>
                    <span>Create a room or join with a code — no account or email needed.</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/40 font-mono text-[10px] font-semibold text-foreground">
                      2
                    </span>
                    <span>
                      Everyone follows the same step and sees the same focus timer, updated live.
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/40 font-mono text-[10px] font-semibold text-foreground">
                      3
                    </span>
                    <span>
                      Chat in the room, open the topic together, and leave whenever you like.
                    </span>
                  </li>
                </ol>
              </section>
            </div>
          </div>
        )}

        <section
          aria-label="Privacy and sharing"
          className="flex min-w-0 items-start gap-3 rounded-2xl border border-border/70 bg-secondary/20 p-4 text-xs leading-relaxed text-muted-foreground sm:p-5"
        >
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold text-foreground">
              Share the code, not personal info
            </p>
            <p className="break-words">
              Study rooms are free and account-free. Anyone with the room code or invite link
              can join, and chat messages are visible to everyone in the room. Messages are
              stored temporarily and rooms automatically expire after 48 hours. Please
              don&apos;t share personal information or use email addresses as display names.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="recent-rooms-heading"
          className="glass-card min-w-0 rounded-2xl p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2
                id="recent-rooms-heading"
                className="flex items-center gap-2 text-lg font-bold tracking-tight text-foreground"
              >
                <Clock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Recent rooms
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Saved only on this device so you can hop back into a session quickly.
              </p>
            </div>
            <span className="sr-only" role="status" aria-live="polite">
              {copyFeedback?.status === "copied"
                ? `Room code ${copyFeedback.code} copied to clipboard.`
                : copyFeedback?.status === "failed"
                  ? "Could not copy the room code. Select the code and copy it manually."
                  : ""}
            </span>
          </div>

          <div className="mt-4">
            {!recentLoaded ? (
              <p className="text-sm text-muted-foreground">Loading recent rooms…</p>
            ) : recentRooms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
                <p className="font-medium text-foreground">No recent rooms yet</p>
                <p className="mt-1">
                  Rooms you create or join will show up here with a quick rejoin button and
                  copyable code.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {recentRooms.map((room) => {
                  const copied =
                    copyFeedback?.code === room.code && copyFeedback.status === "copied";
                  const failed =
                    copyFeedback?.code === room.code && copyFeedback.status === "failed";
                  return (
                    <li
                      key={room.code}
                      className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-background/60 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="min-w-0 break-words text-sm font-semibold text-foreground">
                            {room.name}
                          </p>
                          {room.isHost && room.hostToken ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">
                              <Crown className="h-3 w-3" aria-hidden="true" />
                              Host
                            </span>
                          ) : null}
                        </div>
                        <p className="break-words text-xs text-muted-foreground">
                          {room.topicTitle}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                          <span className="font-mono tracking-[0.14em] text-foreground">
                            {room.code}
                          </span>
                          {formatVisited(room.lastVisitedAt) ? (
                            <span>Last visited {formatVisited(room.lastVisitedAt)}</span>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleCopyCode(room.code)}
                          className="focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/60"
                        >
                          {copied ? (
                            <Check
                              className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                              aria-hidden="true"
                            />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {copied ? "Copied!" : failed ? "Copy failed" : "Copy code"}
                        </button>
                        <Link
                          href={`/rooms/${room.code}`}
                          className="focus-ring inline-flex h-9 items-center justify-center rounded-lg bg-foreground px-3.5 text-xs font-semibold text-background transition-opacity hover:opacity-90"
                        >
                          Rejoin
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleRemoveRecent(room.code)}
                          aria-label={`Remove ${room.name} from recent rooms`}
                          title="Remove from recent rooms"
                          className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
