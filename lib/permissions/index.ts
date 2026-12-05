import type { Client, Property, Viewer } from "@/lib/domain/types";

/**
 * Pure authorization helpers. UI code may use them for rendering decisions,
 * but every server action and DAL function must call them before touching data.
 */
export function isAdmin(viewer: Viewer): boolean {
  return viewer.role === "ADMIN";
}

type Owned = { userId: string };

export function canViewOwned(viewer: Viewer, row: Owned): boolean {
  return isAdmin(viewer) || row.userId === viewer.id;
}

export function canManageOwned(viewer: Viewer, row: Owned): boolean {
  return isAdmin(viewer) || row.userId === viewer.id;
}

export function canViewClient(
  viewer: Viewer,
  client: Pick<Client, "userId">,
): boolean {
  return canViewOwned(viewer, client);
}

export function canManageClient(
  viewer: Viewer,
  client: Pick<Client, "userId">,
): boolean {
  return canManageOwned(viewer, client);
}

export function canManageProperty(
  viewer: Viewer,
  property: Pick<Property, "userId">,
): boolean {
  return canManageOwned(viewer, property);
}

export function canManageUsers(viewer: Viewer): boolean {
  return isAdmin(viewer);
}
