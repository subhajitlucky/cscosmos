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
    iconClass: "text-primary",
  },
  "not-found": {
    icon: SearchX,
    iconClass: "text-muted-foreground",
  },
  ended: {
    icon: Clock,
    iconClass: "text-muted-foreground",
  },
  error: {
    icon: AlertTriangle,
    iconClass: "text-red-700 dark:text-red-300",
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
    <section className="min-w-0 rounded-[28px] border border-[var(--csc-line)] bg-[var(--csc-surface)] p-6 md:p-9">
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-full border border-[var(--csc-line)] ${iconClass}`}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <h2 className="mt-5 break-words font-display text-3xl font-extrabold leading-[0.95] tracking-[-0.04em] text-foreground md:text-4xl">
        {title}
      </h2>
      <p className="mt-3 max-w-2xl break-words text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {children ? <div className="mt-7 space-y-4">{children}</div> : null}
    </section>
  );
}
