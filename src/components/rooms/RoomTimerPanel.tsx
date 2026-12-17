"use client";

import { useEffect, useRef, useState } from "react";
import {
  Crown,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
} from "lucide-react";
import {
  TIMER_PRESETS_MINUTES,
  computeTimer,
  formatTimerClock,
  type RoomTimerDto,
  type TimerStatus,
} from "@/lib/study-rooms";

const controlButtonClass =
  "focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--csc-line-strong)] bg-transparent px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-[var(--csc-surface-2)] disabled:pointer-events-none disabled:opacity-40";
const primaryControlButtonClass =
  "focus-ring inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-foreground bg-foreground px-4 text-xs font-semibold text-background transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-40";
const fieldClass =
  "mt-1.5 h-10 rounded-xl border border-[var(--csc-line-strong)] bg-background px-3 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60";
const fieldLabelClass = "block text-[11px] font-semibold text-muted-foreground";
const errorClass =
  "mt-2 rounded-xl border border-red-500/30 bg-red-500/[0.06] px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300";

const STATUS_META: Record<
  TimerStatus,
  { label: string; textClass: string; dotClass: string; barClass: string }
> = {
  ready: {
    label: "Ready",
    textClass: "text-muted-foreground",
    dotClass: "bg-muted-foreground",
    barClass: "bg-muted-foreground",
  },
  running: {
    label: "Running",
    textClass: "text-primary",
    dotClass: "bg-primary",
    barClass: "bg-primary",
  },
  paused: {
    label: "Paused",
    textClass: "text-amber-700 dark:text-amber-300",
    dotClass: "bg-amber-500",
    barClass: "bg-amber-500",
  },
  done: {
    label: "Done",
    textClass: "text-primary",
    dotClass: "bg-primary",
    barClass: "bg-primary",
  },
};

function clampMinutes(value: number): number {
  if (!Number.isFinite(value)) return 25;
  return Math.max(5, Math.min(180, Math.round(value)));
}

export function RoomTimerPanel({
  timer,
  serverOffsetMs,
  isHost,
  pending,
  error,
  onTimerAction,
}: {
  timer: RoomTimerDto;
  serverOffsetMs: number;
  isHost: boolean;
  pending: boolean;
  error: string;
  onTimerAction: (body: {
    type: "timer";
    action: "start" | "pause" | "reset" | "set" | "adjust";
    durationSeconds?: number;
    deltaSeconds?: number;
  }) => void;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    tick();
    const intervalId = window.setInterval(tick, 250);
    return () => window.clearInterval(intervalId);
  }, []);

  const computed = computeTimer(
    {
      running: timer.running,
      startedAt: timer.startedAt,
      remainingSeconds: timer.remainingSeconds,
      durationSeconds: timer.durationSeconds,
    },
    nowMs + serverOffsetMs
  );
  const clock = formatTimerClock(computed.remainingSeconds);
  const meta = STATUS_META[computed.status];
  const isDone = computed.status === "done";
  const elapsedPercent =
    computed.durationSeconds > 0
      ? Math.min(
          100,
          Math.max(0, Math.round((computed.elapsedSeconds / computed.durationSeconds) * 100))
        )
      : 0;

  const [announcement, setAnnouncement] = useState("");
  const previousStatusRef = useRef<TimerStatus>(computed.status);
  useEffect(() => {
    const previous = previousStatusRef.current;
    if (computed.status !== previous) {
      if (computed.status === "done") setAnnouncement("Focus block complete");
      else if (computed.status === "running") setAnnouncement("Focus timer running");
      else if (computed.status === "paused") setAnnouncement("Focus timer paused");
      else if (computed.status === "ready") setAnnouncement("Focus timer ready");
    }
    previousStatusRef.current = computed.status;
  }, [computed.status]);

  const currentMinutes = Math.round(timer.durationSeconds / 60);
  const currentPreset = TIMER_PRESETS_MINUTES.find(
    (minutes) => minutes * 60 === timer.durationSeconds
  );
  const [customMode, setCustomMode] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(() =>
    String(clampMinutes(currentMinutes || 25))
  );
  const [customError, setCustomError] = useState("");
  useEffect(() => {
    if (!customMode) {
      setCustomMinutes(String(clampMinutes(timer.durationSeconds / 60)));
    }
  }, [timer.durationSeconds, customMode]);

  const selectValue = customMode ? "custom" : currentPreset ? String(currentPreset) : "custom";
  const showCustom = selectValue === "custom";

  const handlePresetChange = (value: string) => {
    setCustomError("");
    if (value === "custom") {
      setCustomMode(true);
      setCustomMinutes(String(clampMinutes(timer.durationSeconds / 60)));
      return;
    }
    const minutes = Number(value);
    if (!(TIMER_PRESETS_MINUTES as readonly number[]).includes(minutes)) return;
    setCustomMode(false);
    onTimerAction({ type: "timer", action: "set", durationSeconds: minutes * 60 });
  };

  const handleCustomSet = () => {
    const parsed = customMinutes.trim() === "" ? Number.NaN : Number(customMinutes);
    if (!Number.isInteger(parsed) || parsed < 5 || parsed > 180) {
      setCustomError("Enter a whole number between 5 and 180 minutes.");
      return;
    }
    setCustomError("");
    const becomesPreset = (TIMER_PRESETS_MINUTES as readonly number[]).includes(parsed);
    if (becomesPreset) {
      setCustomMode(false);
    } else {
      setCustomMode(true);
      setCustomMinutes(String(parsed));
    }
    onTimerAction({ type: "timer", action: "set", durationSeconds: parsed * 60 });
  };

  const startLabel =
    computed.status === "paused" ? "Resume" : computed.status === "done" ? "Start again" : "Start";

  return (
    <section
      aria-labelledby="room-timer-heading"
      className="relative min-w-0 overflow-hidden rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] p-5 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="csc-kicker">
          <Timer className="h-3.5 w-3.5" aria-hidden="true" />
          Shared focus timer
        </p>
        <span
          className={`inline-flex items-center gap-2 text-xs font-semibold ${meta.textClass}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />
          {meta.label}
        </span>
      </div>
      <h2 id="room-timer-heading" className="sr-only">
        Focus timer
      </h2>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-muted-foreground">Time remaining</p>
          <div
            role="timer"
            aria-label={`Focus timer ${clock}, ${meta.label}`}
            className="mt-2 font-mono text-[clamp(3.5rem,13vw,6.75rem)] font-bold leading-[0.9] tracking-[-0.045em] text-foreground tabular-nums"
          >
            {clock}
          </div>
        </div>
        <div className="min-w-0 space-y-1 pb-1 text-left sm:text-right">
          <p className="text-xs font-medium text-muted-foreground">
            Block length {formatTimerClock(computed.durationSeconds)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {computed.elapsedSeconds > 0
              ? `${formatTimerClock(computed.elapsedSeconds)} elapsed`
              : "Not started yet"}
          </p>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label="Elapsed focus time"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={elapsedPercent}
        aria-valuetext={`${formatTimerClock(computed.elapsedSeconds)} elapsed of ${formatTimerClock(
          computed.durationSeconds
        )}`}
        className="mt-6 h-1.5 w-full overflow-hidden rounded-full bg-[var(--csc-surface-2)]"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-linear motion-reduce:transition-none ${meta.barClass}`}
          style={{ width: `${elapsedPercent}%` }}
        />
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      {isDone ? (
        <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-primary">
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
          Focus block complete
        </div>
      ) : null}

      {isHost ? (
        <div className="mt-7 space-y-4 border-t border-[var(--csc-line)] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Crown className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Host controls
            </p>
            {pending ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Loader2
                  className="h-3 w-3 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
                Syncing…
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending || computed.status === "running"}
              onClick={() => onTimerAction({ type: "timer", action: "start" })}
              className={primaryControlButtonClass}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              {startLabel}
            </button>
            <button
              type="button"
              disabled={pending || computed.status !== "running"}
              onClick={() => onTimerAction({ type: "timer", action: "pause" })}
              className={controlButtonClass}
            >
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              Pause
            </button>
            <button
              type="button"
              disabled={pending || computed.status === "ready"}
              onClick={() => onTimerAction({ type: "timer", action: "reset" })}
              className={controlButtonClass}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
            <button
              type="button"
              disabled={pending || computed.status === "ready"}
              onClick={() =>
                onTimerAction({ type: "timer", action: "adjust", deltaSeconds: 300 })
              }
              className={controlButtonClass}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              +5 min
            </button>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[160px] flex-1">
              <label htmlFor="room-timer-preset" className={fieldLabelClass}>
                Focus block length
              </label>
              <select
                id="room-timer-preset"
                value={selectValue}
                disabled={pending}
                onChange={(event) => handlePresetChange(event.target.value)}
                className={`${fieldClass} w-full`}
              >
                {TIMER_PRESETS_MINUTES.map((minutes) => (
                  <option key={minutes} value={String(minutes)}>
                    {minutes} minutes
                  </option>
                ))}
                <option value="custom">Custom…</option>
              </select>
            </div>
            {showCustom ? (
              <div className="flex min-w-0 items-end gap-2">
                <div className="min-w-0">
                  <label htmlFor="room-timer-custom-minutes" className={fieldLabelClass}>
                    Minutes (5–180)
                  </label>
                  <input
                    id="room-timer-custom-minutes"
                    type="number"
                    min={5}
                    max={180}
                    step={1}
                    inputMode="numeric"
                    value={customMinutes}
                    disabled={pending}
                    onChange={(event) => {
                      setCustomMinutes(event.target.value);
                      if (customError) setCustomError("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleCustomSet();
                      }
                    }}
                    className={`${fieldClass} w-28`}
                  />
                </div>
                <button
                  type="button"
                  disabled={pending}
                  onClick={handleCustomSet}
                  className={controlButtonClass}
                >
                  Set
                </button>
              </div>
            ) : null}
          </div>

          {customError ? (
            <p role="alert" className={errorClass}>
              {customError}
            </p>
          ) : null}

          <p className="text-xs leading-relaxed text-muted-foreground">
            Everyone sees this timer. Changing the block length stops and resets it; Start resumes
            from the remaining time.
          </p>
          {error ? (
            <p role="alert" className={errorClass}>
              {error}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="mt-7 border-t border-[var(--csc-line)] pt-5 text-xs text-muted-foreground">
          The host controls the shared timer. It stays in sync for everyone in the room.
        </p>
      )}
    </section>
  );
}
