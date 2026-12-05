import { z } from "zod";
import {
  clientSourceEnum,
  clientStageEnum,
  interactionTypeEnum,
  propertyOperationEnum,
  propertyStatusEnum,
  propertyTypeEnum,
  userRoleEnum,
  userStatusEnum,
} from "@/db/schema";
import { CURRENCIES } from "@/lib/currency";
import {
  optionalDateTime,
  optionalEmail,
  optionalInt,
  optionalNumber,
  optionalString,
  requiredString,
} from "./common";

export const currencySchema = z.enum(CURRENCIES);

/* -------------------------------------------------------------------------- */
/* Auth                                                                        */
/* -------------------------------------------------------------------------- */

export const loginSchema = z.object({
  email: z.email("Ingresa un correo válido").max(200),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(128),
});

export const createUserSchema = z.object({
  name: requiredString(2, 160),
  email: z.email("Ingresa un correo válido").max(200),
  password: z.string().min(8).max(128),
  role: z.enum(userRoleEnum.enumValues).default("MEMBER"),
});

export const updateUserSchema = z.object({
  userId: z.string().min(1),
  name: requiredString(2, 160),
  role: z.enum(userRoleEnum.enumValues),
  status: z.enum(userStatusEnum.enumValues),
});

/* -------------------------------------------------------------------------- */
/* Clientes                                                                    */
/* -------------------------------------------------------------------------- */

export const clientStageSchema = z.enum(clientStageEnum.enumValues);
export const clientSourceSchema = z.enum(clientSourceEnum.enumValues);

const clientBaseSchema = z.object({
  name: requiredString(2, 160),
  phone: optionalString(40),
  email: optionalEmail,
  source: clientSourceSchema.default("INSTAGRAM"),
  stage: clientStageSchema.default("NUEVO"),
  budgetMin: optionalInt(0, 100_000_000),
  budgetMax: optionalInt(0, 100_000_000),
  zone: optionalString(160),
  interest: optionalString(1000),
  notes: optionalString(4000),
  nextFollowUpAt: optionalDateTime,
  closedPrice: optionalInt(0, 10_000_000_000),
  closedCurrency: currencySchema.default("AED"),
  /** Se escribe 3,5 y se guarda como 350 puntos base. */
  commissionPct: optionalNumber(0, 100),
  closedAt: optionalDateTime,
});

function budgetIsCoherent(value: {
  budgetMin?: number | null;
  budgetMax?: number | null;
}): boolean {
  return (
    value.budgetMin == null ||
    value.budgetMax == null ||
    value.budgetMin <= value.budgetMax
  );
}

const budgetIssue = {
  message: "El presupuesto mínimo no puede ser mayor que el máximo",
  path: ["budgetMax"],
};

export const createClientSchema = clientBaseSchema.refine(
  budgetIsCoherent,
  budgetIssue,
);

export const updateClientSchema = clientBaseSchema
  .extend({ id: requiredString(1, 64) })
  .refine(budgetIsCoherent, budgetIssue);

export const updateClientStageSchema = z.object({
  id: requiredString(1, 64),
  stage: clientStageSchema,
});

export const deleteClientSchema = z.object({
  id: requiredString(1, 64),
});

export const clientFiltersSchema = z.object({
  q: z.string().trim().max(160).optional(),
  stage: clientStageSchema.optional(),
  source: clientSourceSchema.optional(),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
export type ClientFilters = z.infer<typeof clientFiltersSchema>;

/* -------------------------------------------------------------------------- */
/* Propiedades                                                                 */
/* -------------------------------------------------------------------------- */

export const createPropertySchema = z.object({
  title: requiredString(3, 200),
  type: z.enum(propertyTypeEnum.enumValues).default("APARTAMENTO"),
  operation: z.enum(propertyOperationEnum.enumValues).default("VENTA"),
  status: z.enum(propertyStatusEnum.enumValues).default("DISPONIBLE"),
  price: optionalInt(0, 10_000_000_000),
  currency: currencySchema.default("AED"),
  zone: optionalString(160),
  address: optionalString(300),
  bedrooms: optionalInt(0, 50),
  bathrooms: optionalInt(0, 50),
  areaM2: optionalInt(0, 1_000_000),
  url: optionalString(1000),
  notes: optionalString(4000),
});

export const updatePropertySchema = createPropertySchema.safeExtend({
  id: requiredString(1, 64),
});

export const updatePropertyStatusSchema = z.object({
  id: requiredString(1, 64),
  status: z.enum(propertyStatusEnum.enumValues),
});

export const deletePropertySchema = z.object({
  id: requiredString(1, 64),
});

export const propertyFiltersSchema = z.object({
  q: z.string().trim().max(160).optional(),
  operation: z.enum(propertyOperationEnum.enumValues).optional(),
  status: z.enum(propertyStatusEnum.enumValues).optional(),
});

export type CreatePropertyInput = z.infer<typeof createPropertySchema>;
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>;
export type PropertyFilters = z.infer<typeof propertyFiltersSchema>;

/* -------------------------------------------------------------------------- */
/* Interacciones                                                               */
/* -------------------------------------------------------------------------- */

export const createInteractionSchema = z.object({
  clientId: requiredString(1, 64),
  type: z.enum(interactionTypeEnum.enumValues).default("WHATSAPP"),
  summary: requiredString(2, 2000),
  occurredAt: optionalDateTime,
});

export const deleteInteractionSchema = z.object({
  id: requiredString(1, 64),
});

export type CreateInteractionInput = z.infer<typeof createInteractionSchema>;

/* -------------------------------------------------------------------------- */
/* Tareas / seguimientos                                                       */
/* -------------------------------------------------------------------------- */

export const createTaskSchema = z.object({
  clientId: optionalString(64),
  title: requiredString(2, 300),
  dueAt: optionalDateTime,
});

export const toggleTaskSchema = z.object({
  id: requiredString(1, 64),
  done: z.preprocess(
    (value) => value === true || value === "true" || value === "1" || value === "on",
    z.boolean(),
  ),
});

export const deleteTaskSchema = z.object({
  id: requiredString(1, 64),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;

/* -------------------------------------------------------------------------- */
/* Monedas y configuración                                                     */
/* -------------------------------------------------------------------------- */

export const updateRatesSchema = z.object({
  rateUsd: z.coerce
    .number("Ingresa una tasa válida")
    .positive("La tasa debe ser mayor que cero")
    .max(10_000),
  rateEur: z.coerce
    .number("Ingresa una tasa válida")
    .positive("La tasa debe ser mayor que cero")
    .max(10_000),
});

export const setDisplayCurrencySchema = z.object({
  currency: currencySchema,
});

export type UpdateRatesInput = z.infer<typeof updateRatesSchema>;
