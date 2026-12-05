import Link from "next/link";
import { Check, Circle } from "lucide-react";
import { deleteTaskAction, toggleTaskAction } from "@/app/actions/tasks";
import { ConfirmDelete } from "@/components/shared/confirm-delete";
import { Button } from "@/components/ui/button";
import type { Task } from "@/lib/domain/types";
import { cn, formatRelativeDay, isOverdue } from "@/lib/utils";

export function TaskRow({
  task,
  clientName,
  clientId,
}: {
  task: Task;
  clientName?: string | null;
  clientId?: string | null;
}) {
  const overdue = !task.done && isOverdue(task.dueAt);

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-lg border px-3 py-2.5",
        task.done && "opacity-60",
      )}
    >
      <form action={toggleTaskAction}>
        <input type="hidden" name="id" value={task.id} />
        <input type="hidden" name="done" value={task.done ? "false" : "true"} />
        {clientId ? (
          <input type="hidden" name="clientId" value={clientId} />
        ) : null}
        <Button
          type="submit"
          variant="ghost"
          size="icon"
          className="size-7 rounded-full border"
          aria-label={task.done ? "Marcar pendiente" : "Marcar hecha"}
        >
          {task.done ? (
            <Check className="size-3.5 text-emerald-600" />
          ) : (
            <Circle className="size-3.5 text-muted-foreground" />
          )}
        </Button>
      </form>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm",
            task.done && "line-through",
          )}
        >
          {task.title}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {clientId && clientName ? (
            <Link href={`/clientes/${clientId}`} className="hover:underline">
              {clientName}
            </Link>
          ) : (
            "Personal"
          )}
          {task.dueAt ? (
            <>
              {" · "}
              <span className={cn(overdue && "text-rose-600 dark:text-rose-400")}>
                {formatRelativeDay(task.dueAt)}
                {overdue ? " · vencido" : ""}
              </span>
            </>
          ) : null}
        </p>
      </div>

      <ConfirmDelete
        action={deleteTaskAction}
        id={task.id}
        clientId={clientId ?? undefined}
        title="¿Eliminar este recordatorio?"
        description="Dejará de aparecer en tu agenda."
        iconOnly
      />
    </div>
  );
}
