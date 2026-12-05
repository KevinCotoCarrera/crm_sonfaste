"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { user } from "@/db/schema";
import { getAuth } from "@/lib/auth/auth";
import { getViewer, requireUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { loginSchema } from "@/lib/validation";

export interface LoginState {
  error?: string;
}

export async function loginAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Ingresa un correo y una contraseña válidos." };

  const email = parsed.data.email.toLowerCase();
  const db = getDb();

  const rows = await db
    .select({ id: user.id, status: user.status })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);

  if (rows.length === 0 || rows[0].status !== "ACTIVE") {
    return { error: "El correo o la contraseña no son correctos." };
  }

  try {
    await getAuth().api.signInEmail({
      body: { email, password: parsed.data.password },
    });
  } catch {
    return { error: "El correo o la contraseña no son correctos." };
  }

  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  await getViewer();
  await getAuth().api.signOut({ headers: await headers() });
  redirect("/login");
}

export interface ChangePasswordState {
  error?: string;
  success?: string;
}

export async function changePasswordAction(
  _previous: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  await requireUser();

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");

  if (newPassword.length < 8) {
    return { error: "La contraseña nueva debe tener al menos 8 caracteres." };
  }

  try {
    await getAuth().api.changePassword({
      headers: await headers(),
      body: { currentPassword, newPassword, revokeOtherSessions: true },
    });
  } catch {
    return { error: "La contraseña actual no es correcta." };
  }

  return { success: "Contraseña actualizada." };
}
