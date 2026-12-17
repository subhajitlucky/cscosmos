import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

interface LogoProps {
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
  showWordmark?: boolean;
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("h-8 w-8 shrink-0", className)}
    >
      <rect
        x="0.75"
        y="0.75"
        width="30.5"
        height="30.5"
        rx="9.25"
        className="fill-foreground"
      />
      <ellipse
        cx="16"
        cy="16"
        rx="9.25"
        ry="4.1"
        transform="rotate(-33 16 16)"
        className="stroke-background"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <ellipse
        cx="16"
        cy="16"
        rx="9.25"
        ry="4.1"
        transform="rotate(33 16 16)"
        className="stroke-background"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.55"
      />
      <circle cx="16" cy="16" r="2.15" style={{ fill: "var(--csc-accent)" }} />
      <circle cx="24.2" cy="10.1" r="1.3" className="fill-background" />
    </svg>
  );
}

export function Logo({
  className,
  markClassName,
  wordmarkClassName,
  showWordmark = true,
}: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={markClassName} />
      {showWordmark && (
        <span
          className={cn(
            "font-display text-[17px] font-bold leading-none tracking-[-0.025em] text-foreground",
            wordmarkClassName
          )}
        >
          {siteConfig.name}
        </span>
      )}
    </span>
  );
}
