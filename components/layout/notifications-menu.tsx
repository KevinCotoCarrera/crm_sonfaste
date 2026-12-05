"use client";

import Link from "next/link";
import { Bell, CalendarClock, CheckSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { NotificationItem } from "@/lib/dal/notifications";
import { cn, formatRelativeDay } from "@/lib/utils";

export function NotificationsMenu({
  items,
  count,
  overdueCount,
}: {
  items: NotificationItem[];
  count: number;
  overdueCount: number;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={`Notificaciones${count ? ` (${count})` : ""}`}
        >
          <Bell className="size-4" />
          {count > 0 ? (
            <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-brand text-[10px] font-semibold text-primary-foreground">
              {count > 9 ? "9+" : count}
            </span>
          ) : null}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Para hoy</span>
          {overdueCount > 0 ? (
            <Badge variant="destructive" className="text-[10px]">
              {overdueCount} vencida(s)
            </Badge>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {items.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            Nada pendiente. Estás al día.
          </p>
        ) : (
          items.slice(0, 6).map((item) => {
            const Icon = item.kind === "task" ? CheckSquare : CalendarClock;
            return (
              <DropdownMenuItem key={item.id} asChild>
                <Link href={item.href} className="flex items-start gap-2 py-2">
                  <Icon
                    className={cn(
                      "mt-0.5 size-4 shrink-0",
                      item.overdue ? "text-rose-500" : "text-brand",
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {item.title}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {item.subtitle}
                      {item.dueAt
                        ? ` · ${formatRelativeDay(item.dueAt)}`
                        : ""}
                      {item.overdue ? " · vencido" : ""}
                    </span>
                  </span>
                </Link>
              </DropdownMenuItem>
            );
          })
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/agenda" className="justify-center text-sm font-medium">
            Ver agenda completa
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
