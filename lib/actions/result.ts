import { ZodError } from "zod";
import { ForbiddenError, NotFoundError } from "@/lib/auth/session";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

/** An error whose message is safe to show to the user. */
export class PublicError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PublicError";
  }
}

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail(
  error: string,
  fieldErrors?: Record<string, string[]>,
): ActionResult<never> {
  return { ok: false, error, fieldErrors };
}

/**
 * Wraps a server action so validation, authorization and unexpected errors are
 * normalized into one `ActionResult` shape. Client forms can then render
 * `error` and `fieldErrors` without try/catch.
 */
export async function runAction<T>(
  fn: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    return ok(await fn());
  } catch (error) {
    if (error instanceof ZodError) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of error.issues) {
        const key = issue.path.join(".") || "form";
        fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
      }
      return fail("Please check the highlighted fields.", fieldErrors);
    }

    if (error instanceof PublicError) {
      return fail(error.message);
    }

    if (error instanceof ForbiddenError) {
      return fail("You do not have permission to do that.");
    }

    if (error instanceof NotFoundError) {
      return fail("That record no longer exists.");
    }

    console.error("[action error]", error);
    return fail("Something went wrong. Please try again.");
  }
}
