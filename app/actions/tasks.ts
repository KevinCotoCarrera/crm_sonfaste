"use server";

import { revalidatePath } from "next/cache";
import { ForbiddenError, NotFoundError, requireUser } from "@/lib/auth/session";
import { runAction } from "@/lib/actions/result";
import { getClient, setNextFollowUp } from "@/lib/dal/clients";
import { createTask, deleteTask, setTaskDone } from "@/lib/dal/tasks";
import { canManageClient } from "@/lib/permissions";
import {
  createTaskSchema,
  deleteTaskSchema,
  toggleTaskSchema,
} from "@/lib/validation";

export interface TaskFormState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
}

function revalidateTasks(clientId?: string | null) {
  revalidatePath("/agenda");
  revalidatePath("/dashboard");
  if (clientId) revalidatePath(`/clientes/${clientId}`);
}

export async function createTaskAction(
  _previous: TaskFormState,
  formData: FormData,
): Promise<TaskFormState> {
  const result = await runAction(async () => {
    const viewer = await requireUser();
    const parsed = createTaskSchema.parse({
      clientId: formData.get("clientId"),
      title: formData.get("title"),
      dueAt: formData.get("dueAt"),
    });

    if (parsed.clientId) {
      const client = await getClient(viewer.id, parsed.clientId);
      if (!client) throw new NotFoundError();
      if (!canManageClient(viewer, client)) throw new ForbiddenError();
    }

    const created = await createTask(viewer.id, parsed);

    // Si el recordatorio es para un cliente, también mueve su seguimiento.
    if (parsed.clientId && parsed.dueAt) {
      await setNextFollowUp(viewer.id, parsed.clientId, parsed.dueAt);
    }

    revalidateTasks(parsed.clientId);
    return created;
  });

  if (!result.ok) {
    return { error: result.error, fieldErrors: result.fieldErrors };
  }
  return { success: true };
}

export async function toggleTaskAction(formData: FormData): Promise<void> {
  const viewer = await requireUser();
  const parsed = toggleTaskSchema.safeParse({
    id: formData.get("id"),
    done: formData.get("done"),
  });
  if (!parsed.success) return;

  await setTaskDone(viewer.id, parsed.data.id, parsed.data.done);
  const clientId = formData.get("clientId");
  revalidateTasks(typeof clientId === "string" ? clientId : null);
}

export async function deleteTaskAction(formData: FormData): Promise<void> {
  const viewer = await requireUser();
  const parsed = deleteTaskSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) return;

  await deleteTask(viewer.id, parsed.data.id);
  const clientId = formData.get("clientId");
  revalidateTasks(typeof clientId === "string" ? clientId : null);
}
