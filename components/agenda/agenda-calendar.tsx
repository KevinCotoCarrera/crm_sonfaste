"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarPlus,
  Check,
  Circle,
  Clock,
  Plus,
  TriangleAlert,
} from "lucide-react";
import { toggleTaskAction } from "@/app/actions/tasks";
import { TaskDialog } from "@/components/tasks/task-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface AgendaTaskItem {
  id: string;
  title: string;
  done: boolean;
  time: string | null;
  clientId: string | null;
  clientName: string | null;
  overdue: boolean;
}

export interface AgendaDay {
  key: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
  tasks: AgendaTaskItem[];
}

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function selectedLabel(key: string): string {
  const date = new Date(`${key}T12:00:00`);
  return new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

export function AgendaCalendar({
  days,
  monthLabel,
  previousHref,
  nextHref,
  todayHref,
  initialSelected,
  stats,
  clients,
}: {
  days: AgendaDay[];
  monthLabel: string;
  previousHref: string;
  nextHref: string;
  todayHref: string;
  initialSelected: string;
  stats: { pending: number; overdue: number; done: number };
  clients: { id: string; name: string }[];
}) {
  const [selected, setSelected] = useState(initialSelected);
  const selectedDay = days.find((day) => day.key === selected) ?? days[0];
  const selectedTasks = [...(selectedDay?.tasks ?? [])].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return (a.time ?? "").localeCompare(b.time ?? "");
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <div>
            <h2 className="font-heading text-lg font-semibold capitalize">
              {monthLabel}
            </h2>
            <p className="text-xs text-muted-foreground">
              {stats.pending} pendiente(s)
              {stats.overdue > 0 ? ` · ${stats.overdue} vencida(s)` : ""} ·{" "}
              {stats.done} completada(s)
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="mr-1 hidden items-center gap-3 text-[11px] text-muted-foreground sm:flex">
              <span className="inline-flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-brand" /> Pendiente
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-rose-500" /> Vencida
              </span>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={previousHref} aria-label="Mes anterior">
                ‹
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={todayHref}>Hoy</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={nextHref} aria-label="Mes siguiente">
                ›
              </Link>
            </Button>
          </div>
        </div>

        <div className="p-2 sm:p-3">
          <div className="grid grid-cols-7 gap-1">
            {WEEKDAYS.map((weekday, index) => (
              <div
                key={weekday}
                className={cn(
                  "px-2 py-1 text-center text-[11px] font-medium tracking-wide uppercase",
                  index >= 5 ? "text-muted-foreground/60" : "text-muted-foreground",
                )}
              >
                {weekday}
              </div>
            ))}

            {days.map((day) => {
              const isSelected = day.key === selected;
              const overdue = day.tasks.some((task) => task.overdue);
              const allDone =
                day.tasks.length > 0 &&
                day.tasks.every((task) => task.done);
              const weekend = new Date(`${day.key}T12:00:00`).getDay();

              return (
                <button
                  key={day.key}
                  type="button"
                  onClick={() => setSelected(day.key)}
                  aria-pressed={isSelected}
                  aria-label={`${day.day}: ${day.tasks.length} tarea(s)`}
                  className={cn(
                    "group flex min-h-20 flex-col gap-1 rounded-lg border border-transparent p-1.5 text-left transition-colors sm:min-h-24",
                    !day.inMonth && "opacity-45",
                    weekend === 0 || weekend === 6
                      ? "bg-secondary/40"
                      : "bg-background",
                    isSelected
                      ? "border-brand/60 bg-brand-soft/70 ring-1 ring-brand/40"
                      : "hover:border-border hover:bg-secondary/60",
                  )}
                >
                  <span className="flex items-center justify-between">
                    <span
                      className={cn(
                        "flex size-6 items-center justify-center rounded-full text-[11px] font-medium",
                        day.isToday
                          ? "bg-brand font-semibold text-primary-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      {day.day}
                    </span>
                    {day.tasks.length > 0 ? (
                      <span
                        className={cn(
                          "rounded-full px-1.5 text-[10px] font-medium",
                          overdue
                            ? "bg-rose-500/15 text-rose-600 dark:text-rose-300"
                            : allDone
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                              : "bg-brand/10 text-brand",
                        )}
                      >
                        {day.tasks.length}
                      </span>
                    ) : null}
                  </span>

                  <span className="mt-auto flex gap-1 sm:hidden">
                    {day.tasks.slice(0, 4).map((task) => (
                      <span
                        key={task.id}
                        className={cn(
                          "size-1.5 rounded-full",
                          task.done
                            ? "bg-emerald-500"
                            : task.overdue
                              ? "bg-rose-500"
                              : "bg-brand",
                        )}
                      />
                    ))}
                    {day.tasks.length > 4 ? (
                      <span className="text-[9px] leading-none text-muted-foreground">
                        +
                      </span>
                    ) : null}
                  </span>

                  <span className="hidden space-y-0.5 sm:block">
                    {day.tasks.slice(0, 2).map((task) => (
                      <span
                        key={task.id}
                        title={task.title}
                        className={cn(
                          "block truncate rounded px-1 py-0.5 text-[10px] leading-tight",
                          task.done
                            ? "bg-secondary text-muted-foreground line-through"
                            : task.overdue
                              ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                              : "bg-brand/10 text-brand-deep dark:text-brand",
                        )}
                      >
                        {task.title}
                      </span>
                    ))}
                    {day.tasks.length > 2 ? (
                      <span className="block px-1 text-[10px] text-muted-foreground">
                        +{day.tasks.length - 2} más
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <aside className="rounded-xl border bg-card">
        <div className="flex items-start justify-between gap-2 border-b px-4 py-3">
          <div>
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Día seleccionado
            </p>
            <h3 className="mt-0.5 font-heading text-base font-semibold capitalize">
              {selectedDay ? selectedLabel(selectedDay.key) : "—"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {selectedTasks.length === 0
                ? "Sin tareas"
                : `${selectedTasks.length} tarea(s)`}
            </p>
          </div>
          <TaskDialog
            clients={clients}
            defaultDueAt={
              selectedDay ? `${selectedDay.key}T09:00` : undefined
            }
            trigger={
              <Button size="sm" variant="outline">
                <Plus className="size-4" /> Añadir
              </Button>
            }
          />
        </div>

        <div className="space-y-2 p-3">
          {selectedTasks.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center">
              <CalendarPlus className="size-6 text-muted-foreground/70" />
              <p className="text-sm font-medium">Día libre</p>
              <p className="text-xs text-muted-foreground">
                Aprovecha para prospectar o agenda un seguimiento.
              </p>
              <TaskDialog
                clients={clients}
                defaultDueAt={
                  selectedDay ? `${selectedDay.key}T09:00` : undefined
                }
                trigger={
                  <Button size="sm" className="mt-1">
                    <Plus className="size-4" /> Crear tarea
                  </Button>
                }
              />
            </div>
          ) : (
            selectedTasks.map((task) => (
              <div
                key={task.id}
                className={cn(
                  "rounded-lg border p-2.5",
                  task.overdue && !task.done && "border-rose-500/30",
                )}
              >
                <div className="flex items-start gap-2">
                  <form action={toggleTaskAction} className="pt-0.5">
                    <input type="hidden" name="id" value={task.id} />
                    <input
                      type="hidden"
                      name="done"
                      value={task.done ? "false" : "true"}
                    />
                    {task.clientId ? (
                      <input
                        type="hidden"
                        name="clientId"
                        value={task.clientId}
                      />
                    ) : null}
                    <button
                      type="submit"
                      aria-label={
                        task.done ? "Marcar pendiente" : "Marcar completada"
                      }
                      className="flex size-5 items-center justify-center rounded-full border text-muted-foreground transition-colors hover:border-brand hover:text-brand"
                    >
                      {task.done ? (
                        <Check className="size-3 text-emerald-600" />
                      ) : (
                        <Circle className="size-3" />
                      )}
                    </button>
                  </form>

                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-sm leading-snug",
                        task.done && "text-muted-foreground line-through",
                      )}
                    >
                      {task.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                      {task.time ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" /> {task.time}
                        </span>
                      ) : null}
                      {task.clientId && task.clientName ? (
                        <Link
                          href={`/clientes/${task.clientId}`}
                          className="truncate hover:text-foreground hover:underline"
                        >
                          {task.clientName}
                        </Link>
                      ) : (
                        <span>Personal</span>
                      )}
                      {task.overdue && !task.done ? (
                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                          <TriangleAlert className="size-3" /> Vencida
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
