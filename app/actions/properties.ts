"use server";

import { revalidatePath } from "next/cache";
import { ForbiddenError, NotFoundError, requireUser } from "@/lib/auth/session";
import { runAction } from "@/lib/actions/result";
import {
  createProperty,
  deleteProperty,
  getProperty,
  updateProperty,
  updatePropertyStatus,
} from "@/lib/dal/properties";
import { canManageProperty } from "@/lib/permissions";
import {
  createPropertySchema,
  deletePropertySchema,
  updatePropertySchema,
  updatePropertyStatusSchema,
} from "@/lib/validation";

function readPropertyForm(formData: FormData) {
  return {
    title: formData.get("title"),
    type: formData.get("type"),
    operation: formData.get("operation"),
    status: formData.get("status"),
    price: formData.get("price"),
    currency: formData.get("currency"),
    zone: formData.get("zone"),
    address: formData.get("address"),
    bedrooms: formData.get("bedrooms"),
    bathrooms: formData.get("bathrooms"),
    areaM2: formData.get("areaM2"),
    url: formData.get("url"),
    notes: formData.get("notes"),
  };
}

export interface PropertyFormState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
}

export async function createPropertyAction(
  _previous: PropertyFormState,
  formData: FormData,
): Promise<PropertyFormState> {
  const result = await runAction(async () => {
    const viewer = await requireUser();
    const parsed = createPropertySchema.parse(readPropertyForm(formData));

    const created = await createProperty(viewer.id, parsed);
    revalidatePath("/propiedades");
    revalidatePath("/dashboard");
    return created;
  });

  if (!result.ok) {
    return { error: result.error, fieldErrors: result.fieldErrors };
  }
  return { success: true };
}

export async function updatePropertyAction(
  _previous: PropertyFormState,
  formData: FormData,
): Promise<PropertyFormState> {
  const result = await runAction(async () => {
    const viewer = await requireUser();
    const parsed = updatePropertySchema.parse({
      ...readPropertyForm(formData),
      id: formData.get("id"),
    });

    const existing = await getProperty(viewer.id, parsed.id);
    if (!existing) throw new NotFoundError();
    if (!canManageProperty(viewer, existing)) throw new ForbiddenError();

    await updateProperty(viewer.id, parsed);
    revalidatePath("/propiedades");
    revalidatePath("/dashboard");
    return undefined;
  });

  if (!result.ok) {
    return { error: result.error, fieldErrors: result.fieldErrors };
  }
  return { success: true };
}

export async function updatePropertyStatusAction(
  formData: FormData,
): Promise<void> {
  const viewer = await requireUser();
  const parsed = updatePropertyStatusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!parsed.success) return;

  const existing = await getProperty(viewer.id, parsed.data.id);
  if (!existing || !canManageProperty(viewer, existing)) return;

  await updatePropertyStatus(viewer.id, parsed.data.id, parsed.data.status);
  revalidatePath("/propiedades");
  revalidatePath("/dashboard");
}

export async function deletePropertyAction(formData: FormData): Promise<void> {
  const viewer = await requireUser();
  const parsed = deletePropertySchema.safeParse({ id: formData.get("id") });
  if (!parsed.success) return;

  const existing = await getProperty(viewer.id, parsed.data.id);
  if (!existing || !canManageProperty(viewer, existing)) return;

  await deleteProperty(viewer.id, existing.id);
  revalidatePath("/propiedades");
  revalidatePath("/dashboard");
}
