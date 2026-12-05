import type { InferSelectModel } from "drizzle-orm";
import type {
  clients,
  interactions,
  properties,
  tasks,
  user,
} from "@/db/schema";

export type User = InferSelectModel<typeof user>;
export type Client = InferSelectModel<typeof clients>;
export type Property = InferSelectModel<typeof properties>;
export type Interaction = InferSelectModel<typeof interactions>;
export type Task = InferSelectModel<typeof tasks>;

export type UserRole = User["role"];
export type UserStatus = User["status"];
export type ClientStage = Client["stage"];
export type ClientSource = Client["source"];
export type PropertyStatus = Property["status"];
export type PropertyOperation = Property["operation"];
export type InteractionType = Interaction["type"];

/** The authenticated user shape passed from layouts into client components. */
export interface Viewer {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

/** Orden y etiquetas del pipeline, en un solo lugar. */
export const STAGES: { value: ClientStage; label: string; tone: string }[] = [
  { value: "NUEVO", label: "Nuevo", tone: "bg-sky-500" },
  { value: "CONTACTADO", label: "Contactado", tone: "bg-indigo-500" },
  { value: "CALIFICADO", label: "Calificado", tone: "bg-violet-500" },
  { value: "VISITA", label: "Visita", tone: "bg-amber-500" },
  { value: "OFERTA", label: "Oferta", tone: "bg-orange-500" },
  { value: "CERRADO_GANADO", label: "Ganado", tone: "bg-emerald-500" },
  { value: "CERRADO_PERDIDO", label: "Perdido", tone: "bg-rose-500" },
];

export const STAGE_LABEL: Record<ClientStage, string> = Object.fromEntries(
  STAGES.map((stage) => [stage.value, stage.label]),
) as Record<ClientStage, string>;

export const SOURCE_LABEL: Record<ClientSource, string> = {
  INSTAGRAM: "Instagram",
  FACEBOOK: "Facebook",
  TIKTOK: "TikTok",
  WHATSAPP: "WhatsApp",
  REFERIDO: "Referido",
  PORTAL: "Portal",
  OTRO: "Otro",
};

export const INTERACTION_LABEL: Record<InteractionType, string> = {
  LLAMADA: "Llamada",
  WHATSAPP: "WhatsApp",
  MENSAJE: "Mensaje",
  VISITA: "Visita",
  REUNION: "Reunión",
  NOTA: "Nota",
};

export const PROPERTY_TYPE_LABEL: Record<string, string> = {
  APARTAMENTO: "Apartamento",
  CASA: "Casa",
  TERRENO: "Terreno",
  LOCAL: "Local",
  OFICINA: "Oficina",
  FINCA: "Finca",
};

export const PROPERTY_STATUS_LABEL: Record<string, string> = {
  DISPONIBLE: "Disponible",
  RESERVADA: "Reservada",
  VENDIDA: "Vendida",
  ALQUILADA: "Alquilada",
};

export const PROPERTY_OPERATION_LABEL: Record<string, string> = {
  VENTA: "Venta",
  ALQUILER: "Alquiler",
};
