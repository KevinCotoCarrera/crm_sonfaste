import {
  CalendarRange,
  CheckCircle2,
  Clock,
  Sun,
  TriangleAlert,
} from "lucide-react";
import { AgendaCalendar, type AgendaDay } from "@/components/agenda/agenda-calendar";
import { AgendaSwitch } from "@/components/agenda/agenda-switch";
import { TaskDialog } from "@/components/tasks/task-dialog";
import { TaskRow } from "@/components/tasks/task-row";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { listClientsForPicker } from "@/lib/dal/clients";
import { listAgenda } from "@/lib/dal/tasks";
import type { Task } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

export const metadata = { title: "Agenda" };

function dayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function monthKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

function parseMonth(value: string | string[] | undefined): Date {
  const now = new Date();
  if (typeof value !== "string" || !/^\d{4}-\d{2}$/.test(value)) {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  const date = new Date(`${value}-01T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

const timeFormatter = new Intl.DateTimeFormat("es-ES", {
  hour: "2-digit",
  minute: "2-digit",
});

type AgendaRow = Awaited<ReturnType<typeof listAgenda>>[number];

function serializeTask(
  row: AgendaRow,
  startOfToday: Date,
  due: Date | null,
) {
  return {
    id: row.task.id,
    title: row.task.title,
    done: row.task.done,
    time: due ? timeFormatter.format(due) : null,
    clientId: row.clientId,
    clientName: row.clientName,
    overdue: Boolean(due && !row.task.done && due < startOfToday),
  };
}

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await requireUser();
  const params = await searchParams;
  const [rows, clients] = await Promise.all([
    listAgenda(viewer.id),
    listClientsForPicker(viewer.id),
  ]);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(startOfToday);
  endOfToday.setHours(23, 59, 59, 999);
  const endOfWeek = new Date(startOfToday);
  endOfWeek.setDate(endOfWeek.getDate() + 7);

  const pending = rows.filter((row) => !row.task.done);
  const done = rows.filter((row) => row.task.done);

  const groups: {
    title: string;
    icon: typeof Sun;
    tone: string;
    items: typeof rows;
  }[] = [
    {
      title: "Vencidas",
      icon: TriangleAlert,
      tone: "text-rose-500",
      items: pending.filter(
        (row) => row.task.dueAt && new Date(row.task.dueAt) < startOfToday,
      ),
    },
    {
      title: "Para hoy",
      icon: Sun,
      tone: "text-amber-500",
      items: pending.filter(
        (row) =>
          row.task.dueAt &&
          new Date(row.task.dueAt) >= startOfToday &&
          new Date(row.task.dueAt) <= endOfToday,
      ),
    },
    {
      title: "Próximos 7 días",
      icon: CalendarRange,
      tone: "text-brand",
      items: pending.filter(
        (row) =>
          row.task.dueAt &&
          new Date(row.task.dueAt) > endOfToday &&
          new Date(row.task.dueAt) <= endOfWeek,
      ),
    },
    {
      title: "Más adelante",
      icon: Clock,
      tone: "text-muted-foreground",
      items: pending.filter(
        (row) => !row.task.dueAt || new Date(row.task.dueAt) > endOfWeek,
      ),
    },
  ];

  /* ----------------------------- Calendario ----------------------------- */

  const monthStart = parseMonth(params.month);
  const year = monthStart.getFullYear();
  const month = monthStart.getMonth();
  const todayKey = dayKey(new Date());

  const tasksByDay = new Map<string, ReturnType<typeof serializeTask>[]>();
  for (const row of rows) {
    if (!row.task.dueAt) continue;
    const due = new Date(row.task.dueAt);
    const key = dayKey(due);
    const item = serializeTask(row, startOfToday, due);
    const bucket = tasksByDay.get(key);
    if (bucket) bucket.push(item);
    else tasksByDay.set(key, [item]);
  }

  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // lunes = 0
  const gridStart = new Date(year, month, 1 - firstWeekday);

  const days: AgendaDay[] = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + index,
    );
    const key = dayKey(date);
    return {
      key,
      day: date.getDate(),
      inMonth: date.getMonth() === month,
      isToday: key === todayKey,
      tasks: tasksByDay.get(key) ?? [],
    };
  });

  const monthStats = days
    .filter((day) => day.inMonth)
    .flatMap((day) => day.tasks)
    .reduce(
      (acc, task) => {
        if (task.done) acc.done += 1;
        else {
          acc.pending += 1;
          if (task.overdue) acc.overdue += 1;
        }
        return acc;
      },
      { pending: 0, overdue: 0, done: 0 },
    );

  const monthLabel = new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
  }).format(monthStart);

  const dayParam =
    typeof params.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.day)
      ? params.day
      : null;

  const firstDayWithTasks = days.find(
    (day) => day.inMonth && day.tasks.length > 0,
  )?.key;

  const initialSelected =
    dayParam && days.some((day) => day.key === dayParam)
      ? dayParam
      : todayKey.startsWith(monthKey(monthStart))
        ? todayKey
        : (firstDayWithTasks ?? `${monthKey(monthStart)}-01`);

  const calendar = (
    <AgendaCalendar
      key={monthKey(monthStart)}
      days={days}
      monthLabel={monthLabel}
      previousHref={`/agenda?month=${monthKey(new Date(year, month - 1, 1))}`}
      nextHref={`/agenda?month=${monthKey(new Date(year, month + 1, 1))}`}
      todayHref="/agenda"
      initialSelected={initialSelected}
      stats={monthStats}
      clients={clients}
    />
  );

  /* ------------------------------- Lista -------------------------------- */

  const list = (
    <>
      {pending.length === 0 ? (
        <EmptyState
          title="Todo al día"
          description="No tienes recordatorios pendientes. Crea uno para el próximo contacto."
          action={<TaskDialog clients={clients} />}
        />
      ) : (
        groups
          .filter((group) => group.items.length > 0)
          .map((group) => {
            const Icon = group.icon;
            return (
              <Card key={group.title}>
                <CardHeader className="flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Icon className={cn("size-4", group.tone)} />
                    {group.title}
                  </CardTitle>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
                    {group.items.length}
                  </span>
                </CardHeader>
                <CardContent className="space-y-2">
                  {group.items.map((row) => (
                    <TaskRow
                      key={row.task.id}
                      task={row.task as Task}
                      clientName={row.clientName}
                      clientId={row.clientId}
                    />
                  ))}
                </CardContent>
              </Card>
            );
          })
      )}

      {done.length > 0 ? (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="size-4 text-emerald-500" />
              Completadas
            </CardTitle>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
              {done.length}
            </span>
          </CardHeader>
          <CardContent className="space-y-2">
            {done.slice(0, 20).map((row) => (
              <TaskRow
                key={row.task.id}
                task={row.task as Task}
                clientName={row.clientName}
                clientId={row.clientId}
              />
            ))}
          </CardContent>
        </Card>
      ) : null}
    </>
  );

  const view = params.view === "list" ? "list" : "calendar";
  const calendarHref = `/agenda?view=calendar&month=${monthKey(monthStart)}`;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Agenda"
        description="Calendario y lista de recordatorios. Selecciona un día para ver o crear sus tareas."
      >
        <AgendaSwitch
          view={view}
          calendarHref={calendarHref}
          listHref="/agenda?view=list"
        />
        <TaskDialog clients={clients} />
      </PageHeader>

      {view === "calendar" ? calendar : list}
    </div>
  );
}
