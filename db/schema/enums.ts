import { pgEnum } from "drizzle-orm/pg-core";

/**
 * Postgres enums live in one place so Drizzle, Zod and the UI all read the
 * same source of truth: `someEnum.enumValues`.
 */
export const userRoleEnum = pgEnum("user_role", ["ADMIN", "MEMBER"]);

export const userStatusEnum = pgEnum("user_status", ["ACTIVE", "DISABLED"]);

/** Pipeline de ventas inmobiliario. */
export const clientStageEnum = pgEnum("client_stage", [
  "NUEVO",
  "CONTACTADO",
  "CALIFICADO",
  "VISITA",
  "OFERTA",
  "CERRADO_GANADO",
  "CERRADO_PERDIDO",
]);

/** De dónde llegó el contacto. La mayoría entra por redes sociales. */
export const clientSourceEnum = pgEnum("client_source", [
  "INSTAGRAM",
  "FACEBOOK",
  "TIKTOK",
  "WHATSAPP",
  "REFERIDO",
  "PORTAL",
  "OTRO",
]);

export const interactionTypeEnum = pgEnum("interaction_type", [
  "LLAMADA",
  "WHATSAPP",
  "MENSAJE",
  "VISITA",
  "REUNION",
  "NOTA",
]);

export const propertyTypeEnum = pgEnum("property_type", [
  "APARTAMENTO",
  "CASA",
  "TERRENO",
  "LOCAL",
  "OFICINA",
  "FINCA",
]);

export const propertyOperationEnum = pgEnum("property_operation", [
  "VENTA",
  "ALQUILER",
]);

export const propertyStatusEnum = pgEnum("property_status", [
  "DISPONIBLE",
  "RESERVADA",
  "VENDIDA",
  "ALQUILADA",
]);
