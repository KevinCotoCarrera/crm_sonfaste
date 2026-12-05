import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { UserRole, Viewer } from "@/lib/domain/types";
import { getAuth } from "./auth";

export class ForbiddenError extends Error {
  constructor() {
    super("Forbidden");
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends Error {
  constructor() {
    super("Not found");
    this.name = "NotFoundError";
  }
}

/**
 * Returns the authenticated viewer or null. Disabled accounts are treated as
 * unauthenticated even when a session cookie is still present.
 *
 * `cache` dedupes the call across a layout and its pages in one request.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session?.user) return null;

  const user = session.user as typeof session.user & {
    role?: string;
    status?: string;
  };

  if (user.status === "DISABLED") return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: (user.role ?? "MEMBER") as UserRole,
  };
});

export async function requireUser(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  return viewer;
}

export async function requireRole(role: UserRole): Promise<Viewer> {
  const viewer = await requireUser();
  if (viewer.role !== role) notFound();
  return viewer;
}

export async function requireAdmin(): Promise<Viewer> {
  return requireRole("ADMIN");
}
