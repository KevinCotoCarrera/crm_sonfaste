"use server";

import { revalidatePath } from "next/cache";
import { ForbiddenError, NotFoundError, requireUser } from "@/lib/auth/session";
import { runAction } from "@/lib/actions/result";
import { getClient, recordClientContact } from "@/lib/dal/clients";
import {
  createInteraction,
  deleteInteraction,
} from "@/lib/dal/interactions";
import { canManageClient } from "@/lib/permissions";
import {
  createInteractionSchema,
  deleteInteractionSchema,
} from "@/lib/validation";

export interface InteractionFormState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
}

function revalidateClient(clientId: string) {
  revalidatePath(`/clientes/${clientId}`);
  revalidatePath("/clientes");
  revalidatePath("/dashboard");
}

export async function createInteractionAction(
  _previous: InteractionFormState,
  formData: FormData,
): Promise<InteractionFormState> {
  const result = await runAction(async () => {
    const viewer = await requireUser();
    const parsed = createInteractionSchema.parse({
      clientId: formData.get("clientId"),
      type: formData.get("type"),
      summary: formData.get("summary"),
      occurredAt: formData.get("occurredAt"),
    });

    const client = await getClient(viewer.id, parsed.clientId);
    if (!client) throw new NotFoundError();
    if (!canManageClient(viewer, client)) throw new ForbiddenError();

    const created = await createInteraction(viewer.id, parsed);
    if (created) {
      await recordClientContact(
        viewer.id,
        client.id,
        created.occurredAt ?? new Date(),
      );
    }
    revalidateClient(client.id);
    return created;
  });

  if (!result.ok) {
    return { error: result.error, fieldErrors: result.fieldErrors };
  }
  return { success: true };
}

export async function deleteInteractionAction(
  formData: FormData,
): Promise<void> {
  const viewer = await requireUser();
  const parsed = deleteInteractionSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) return;

  await deleteInteraction(viewer.id, parsed.data.id);
  revalidatePath("/dashboard");
  const clientId = formData.get("clientId");
  if (typeof clientId === "string" && clientId) {
    revalidatePath(`/clientes/${clientId}`);
  }
}
