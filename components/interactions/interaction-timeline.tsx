import {
  Handshake,
  MessageCircle,
  NotebookPen,
  Phone,
  Users,
  Home,
} from "lucide-react";
import { deleteInteractionAction } from "@/app/actions/interactions";
import { ConfirmDelete } from "@/components/shared/confirm-delete";
import type { Interaction } from "@/lib/domain/types";
import { INTERACTION_LABEL } from "@/lib/domain/types";
import { formatDate } from "@/lib/utils";

const ICONS = {
  LLAMADA: Phone,
  WHATSAPP: MessageCircle,
  MENSAJE: MessageCircle,
  VISITA: Home,
  REUNION: Users,
  NOTA: NotebookPen,
} as const;

export function InteractionTimeline({
  interactions,
  clientId,
}: {
  interactions: Interaction[];
  clientId: string;
}) {
  if (interactions.length === 0) {
    return (
      <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
        Todavía no hay contactos registrados. Cada llamada o mensaje que anotes
        aquí te ayuda a no perder el hilo.
      </p>
    );
  }

  return (
    <ol className="relative space-y-4 border-l pl-5">
      {interactions.map((interaction) => {
        const Icon = ICONS[interaction.type] ?? Handshake;
        return (
          <li key={interaction.id} className="relative">
            <span className="absolute top-0.5 -left-[1.72rem] flex size-6 items-center justify-center rounded-full border bg-card">
              <Icon className="size-3.5 text-brand" />
            </span>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {INTERACTION_LABEL[interaction.type]} ·{" "}
                  {formatDate(interaction.occurredAt)}
                </p>
                <p className="mt-0.5 text-sm whitespace-pre-line">
                  {interaction.summary}
                </p>
              </div>
              <ConfirmDelete
                action={deleteInteractionAction}
                id={interaction.id}
                clientId={clientId}
                title="¿Eliminar este registro?"
                description="Se borrará del historial del cliente."
                iconOnly
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
