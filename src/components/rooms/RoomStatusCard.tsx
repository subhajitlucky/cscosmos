import type { ReactNode } from "react";
import {
  AlertTriangle,
  Clock,
  SearchX,
  ServerOff,
  type LucideIcon,
} from "lucide-react";

export type RoomStatusVariant = "unavailable" | "not-found" | "ended" | "error";

const VARIANT_STYLES: Record<
  RoomStatusVariant,
  { icon: LucideIcon; iconClass: string }
> = {
  unavailable: {
    icon: ServerOff,
    iconClass:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  "not-found": {
    icon: SearchX,
    iconClass: "border-border bg-secondary/50 text-muted-foreground",
  },
  ended: {
    icon: Clock,
    iconClass: "border-border bg-secondary/50 text-muted-foreground",
  },
  error: {
    icon: AlertTriangle,
    iconClass: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  },
};

export function RoomStatusCard({
  variant,
  title,
  description,
  children,
}: {
  variant: RoomStatusVariant;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  const { icon: Icon, iconClass } = VARIANT_STYLES[variant];
  return (
    <section className="glass-card relative min-w-0 overflow-hidden rounded-2xl border p-6 md:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent"
      />
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-xl border ${iconClass}`}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 break-words text-2xl font-black tracking-tight text-foreground md:text-3xl">
        {title}
      </h2>
      <p className="mt-2 max-w-2xl break-words text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {children ? <div className="mt-5 space-y-4">{children}</div> : null}
    </section>
  );
}
