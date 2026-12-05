import Link from "next/link";
import { CalendarDays, List } from "lucide-react";
import { cn } from "@/lib/utils";

const itemClass =
  "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors";

export function AgendaSwitch({
  view,
  calendarHref,
  listHref,
}: {
  view: "calendar" | "list";
  calendarHref: string;
  listHref: string;
}) {
  return (
    <div
      role="group"
      aria-label="Vista de la agenda"
      className="inline-flex h-8 items-center rounded-full border bg-card p-0.5 shadow-xs"
    >
      <Link
        href={calendarHref}
        title="Calendario"
        aria-current={view === "calendar" ? "page" : undefined}
        className={cn(
          itemClass,
          view === "calendar"
            ? "bg-brand text-primary-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <CalendarDays className="size-3.5" />
        <span className="hidden sm:inline">Calendario</span>
      </Link>
      <Link
        href={listHref}
        title="Lista"
        aria-current={view === "list" ? "page" : undefined}
        className={cn(
          itemClass,
          view === "list"
            ? "bg-brand text-primary-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <List className="size-3.5" />
        <span className="hidden sm:inline">Lista</span>
      </Link>
    </div>
  );
}
