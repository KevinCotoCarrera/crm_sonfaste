import { z } from "zod";

const emptyToNull = (value: unknown) =>
  value === "" || value === undefined || value === null ? null : value;

export const optionalString = (max = 2000) =>
  z.preprocess(
    (value) => {
      if (value === null || value === undefined) return null;
      const text = String(value).trim();
      return text === "" ? null : text;
    },
    z.string().max(max).nullable(),
  );

export const requiredString = (min = 1, max = 500) =>
  z.string().trim().min(min, "Este campo es obligatorio").max(max);

export const optionalInt = (min = -1_000_000_000, max = 1_000_000_000) =>
  z.preprocess(
    emptyToNull,
    z.coerce.number().int().min(min).max(max).nullable(),
  );

export const optionalNumber = (min = -1_000_000_000, max = 1_000_000_000) =>
  z.preprocess(emptyToNull, z.coerce.number().min(min).max(max).nullable());

export const optionalEmail = z.preprocess(
  (value) => {
    if (value === null || value === undefined) return null;
    const text = String(value).trim();
    return text === "" ? null : text;
  },
  z.email("Ingresa un correo válido").max(200).nullable(),
);

/**
 * Acepta lo que envía `<input type="datetime-local">` (2026-12-05T10:30),
 * una fecha ISO completa, o vacío → null.
 */
export const optionalDateTime = z.preprocess(
  (value) => {
    if (value === "" || value === undefined || value === null) return null;
    const date = value instanceof Date ? value : new Date(String(value));
    return Number.isNaN(date.getTime()) ? value : date;
  },
  z.date("Ingresa una fecha válida").nullable(),
);
