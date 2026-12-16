"use client";

interface ProgressRingProps {
  percent: number;
  completed: number;
  total: number;
}

const RADIUS = 52;
const STROKE_WIDTH = 10;
const NORMALIZED_RADIUS = RADIUS - STROKE_WIDTH / 2;
const CIRCUMFERENCE = 2 * Math.PI * NORMALIZED_RADIUS;

export function ProgressRing({ percent, completed, total }: ProgressRingProps) {
  const safePercent = Math.max(
    0,
    Math.min(100, Math.round(Number.isFinite(percent) ? percent : 0))
  );
  const dashOffset = CIRCUMFERENCE * (1 - safePercent / 100);

  return (
    <div
      role="img"
      aria-label={`${safePercent}% complete: ${completed} of ${total} active topics`}
      className="relative inline-flex h-36 w-36 shrink-0 items-center justify-center sm:h-40 sm:w-40"
    >
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={NORMALIZED_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth={STROKE_WIDTH}
          className="text-secondary"
        />
        {safePercent > 0 && (
          <circle
            cx="60"
            cy="60"
            r={NORMALIZED_RADIUS}
            fill="none"
            stroke="currentColor"
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            className="text-primary transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
          />
        )}
      </svg>
      <div
        className="absolute inset-0 flex flex-col items-center justify-center"
        aria-hidden="true"
      >
        <span className="text-3xl font-black leading-none tracking-tight text-foreground tabular-nums">
          {safePercent}%
        </span>
        <span className="mt-1 text-[10px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
          complete
        </span>
      </div>
    </div>
  );
}
