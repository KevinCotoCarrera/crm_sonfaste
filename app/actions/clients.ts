"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ForbiddenError, NotFoundError, requireUser } from "@/lib/auth/session";
import { runAction } from "@/lib/actions/result";
import {
  createClient,
  deleteClient,
  getClient,
  recordClientContact,
  setNextFollowUp,
  updateClient,
  updateClientStage,
} from "@/lib/dal/clients";
import { canManageClient } from "@/lib/permissions";
import {
  createClientSchema,
  deleteClientSchema,
  updateClientSchema,
  updateClientStageSchema,
} from "@/lib/validation";

/**
 * Server actions are thin: authorize → validate → call the DAL → revalidate.
 * All mutation logic lives in `lib/dal`; all input rules live in `lib/validation`.
 */

function revalidateClients(id?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/clientes");
  revalidatePath("/pipeline");
  revalidatePath("/agenda");
  if (id) revalidatePath(`/clientes/${id}`);
}

export interface ClientFormState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
}

function readClientForm(formData: FormData) {
  return {
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    source: formData.get("source"),
    stage: formData.get("stage"),
    budgetMin: formData.get("budgetMin"),
    budgetMax: formData.get("budgetMax"),
    zone: formData.get("zone"),
    interest: formData.get("interest"),
    notes: formData.get("notes"),
    nextFollowUpAt: formData.get("nextFollowUpAt"),
    closedPrice: formData.get("closedPrice"),
    closedCurrency: formData.get("closedCurrency"),
    commissionPct: formData.get("commissionPct"),
    closedAt: formData.get("closedAt"),
  };
}

export async function createClientAction(
  _previous: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  const result = await runAction(async () => {
    const viewer = await requireUser();
    const parsed = createClientSchema.parse(readClientForm(formData));

    const created = await createClient(viewer.id, parsed);
    revalidateClients(created?.id);
    return created;
  });

  if (!result.ok) {
    return { error: result.error, fieldErrors: result.fieldErrors };
  }
  return { success: true };
}

export async function updateClientAction(
  _previous: ClientFormState,
  formData: FormData,
): Promise<ClientFormState> {
  const result = await runAction(async () => {
    const viewer = await requireUser();
    const parsed = updateClientSchema.parse({
      ...readClientForm(formData),
      id: formData.get("id"),
    });

    const existing = await getClient(viewer.id, parsed.id);
    if (!existing) throw new NotFoundError();
    if (!canManageClient(viewer, existing)) throw new ForbiddenError();

    await updateClient(viewer.id, parsed);
    revalidateClients(parsed.id);
    return undefined;
  });

  if (!result.ok) {
    return { error: result.error, fieldErrors: result.fieldErrors };
  }
  return { success: true };
}

export async function updateClientStageAction(formData: FormData): Promise<void> {
  const viewer = await requireUser();
  const parsed = updateClientStageSchema.safeParse({
    id: formData.get("id"),
    stage: formData.get("stage"),
  });
  if (!parsed.success) return;

  const existing = await getClient(viewer.id, parsed.data.id);
  if (!existing || !canManageClient(viewer, existing)) return;

  await updateClientStage(viewer.id, parsed.data.id, parsed.data.stage);
  if (parsed.data.stage === "CONTACTADO" || parsed.data.stage === "VISITA") {
    await recordClientContact(viewer.id, parsed.data.id);
  }
  revalidateClients(parsed.data.id);
}

export async function scheduleFollowUpAction(formData: FormData): Promise<void> {
  const viewer = await requireUser();
  const id = String(formData.get("id") ?? "");
  const raw = formData.get("nextFollowUpAt");
  if (!id) return;

  const existing = await getClient(viewer.id, id);
  if (!existing || !canManageClient(viewer, existing)) return;

  const at = raw ? new Date(String(raw)) : null;
  await setNextFollowUp(
    viewer.id,
    id,
    at && !Number.isNaN(at.getTime()) ? at : null,
  );
  revalidateClients(id);
}

export async function deleteClientAction(formData: FormData): Promise<void> {
  const viewer = await requireUser();
  const parsed = deleteClientSchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) return;

  const existing = await getClient(viewer.id, parsed.data.id);
  if (!existing || !canManageClient(viewer, existing)) return;

  await deleteClient(viewer.id, existing.id);
  revalidateClients();
  redirect("/clientes");
}

/** Usado por el tablero: registro rápido de contacto + nota. */
export async function quickTouchAction(formData: FormData): Promise<void> {
  const viewer = await requireUser();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const existing = await getClient(viewer.id, id);
  if (!existing || !canManageClient(viewer, existing)) return;

  await recordClientContact(viewer.id, id);
  revalidateClients(id);
}
