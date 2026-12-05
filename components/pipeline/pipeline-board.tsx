"use client";

import {
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  GripVertical,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { updateClientStageAction } from "@/app/actions/clients";
import { StageSelect } from "@/components/clients/stage-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatBudgetIn,
  type Currency,
  type Rates,
} from "@/lib/currency";
import type { Client, ClientStage } from "@/lib/domain/types";
import { SOURCE_LABEL, STAGES, STAGE_LABEL } from "@/lib/domain/types";
import { cn, formatRelativeDay, isOverdue } from "@/lib/utils";

const BOARD_STAGES = STAGES.filter(
  (stage) =>
    stage.value !== "CERRADO_GANADO" && stage.value !== "CERRADO_PERDIDO",
);

interface Move {
  id: string;
  stage: ClientStage;
}

export function PipelineBoard({
  clients,
  display,
  rates,
}: {
  clients: Client[];
  display: Currency;
  rates: Rates;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [hoverStage, setHoverStage] = useState<ClientStage | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const dragId = useRef<string | null>(null);

  const [optimisticClients, applyMove] = useOptimistic<Client[], Move>(
    clients,
    (state, move) =>
      state.map((client) =>
        client.id === move.id ? { ...client, stage: move.stage } : client,
      ),
  );

  const selected = optimisticClients.find((c) => c.id === selectedId) ?? null;

  function moveTo(id: string, stage: ClientStage) {
    const client = optimisticClients.find((c) => c.id === id);
    if (!client || client.stage === stage) return;

    startTransition(async () => {
      applyMove({ id, stage });
      const formData = new FormData();
      formData.set("id", id);
      formData.set("stage", stage);
      await updateClientStageAction(formData);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Arrastra una tarjeta a otra columna para cambiar la etapa, o haz clic
        para ver el detalle.
      </p>

      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-max gap-3">
          {BOARD_STAGES.map((stage) => {
            const stageClients = optimisticClients.filter(
              (client) => client.stage === stage.value,
            );

            return (
              <div key={stage.value} className="w-72 shrink-0">
                <div className="mb-2 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={cn("size-2 rounded-full", stage.tone)} />
                    <span className="text-sm font-medium">{stage.label}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {stageClients.length}
                  </span>
                </div>

                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    setHoverStage(stage.value);
                  }}
                  onDragLeave={() => setHoverStage(null)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setHoverStage(null);
                    const id =
                      dragId.current ??
                      event.dataTransfer.getData("text/plain");
                    dragId.current = null;
                    if (id) moveTo(id, stage.value);
                  }}
                  className={cn(
                    "space-y-2 rounded-xl border bg-secondary/30 p-2 transition-colors",
                    hoverStage === stage.value &&
                      "border-brand bg-brand-soft/60 ring-2 ring-brand/30",
                  )}
                >
                  {stageClients.length === 0 ? (
                    <p className="px-2 py-6 text-center text-xs text-muted-foreground">
                      {hoverStage === stage.value
                        ? "Suelta aquí"
                        : "Sin clientes"}
                    </p>
                  ) : (
                    stageClients.map((client) => (
                      <div
                        key={client.id}
                        draggable
                        onDragStart={(event) => {
                          dragId.current = client.id;
                          setDraggingId(client.id);
                          event.dataTransfer.setData(
                            "text/plain",
                            client.id,
                          );
                          event.dataTransfer.effectAllowed = "move";
                        }}
                        onDragEnd={() => {
                          dragId.current = null;
                          setDraggingId(null);
                          setHoverStage(null);
                        }}
                        onClick={() => setSelectedId(client.id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setSelectedId(client.id);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        className={cn(
                          "cursor-grab rounded-lg border bg-card p-3 shadow-xs transition-shadow hover:shadow-md active:cursor-grabbing",
                          draggingId === client.id && "opacity-40",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="min-w-0 truncate text-sm font-medium">
                            {client.name}
                          </span>
                          <GripVertical className="size-3.5 shrink-0 text-muted-foreground/60" />
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="size-3" />
                          {client.zone ?? "Zona sin definir"}
                        </p>
                        <p className="mt-1 text-xs font-medium">
                          {formatBudgetIn(
                            client.budgetMin,
                            client.budgetMax,
                            display,
                            rates,
                          )}
                        </p>
                        {client.interest ? (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {client.interest}
                          </p>
                        ) : null}
                        {client.nextFollowUpAt ? (
                          <p
                            className={cn(
                              "mt-2 inline-flex items-center gap-1 text-[11px]",
                              isOverdue(client.nextFollowUpAt)
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-muted-foreground",
                            )}
                          >
                            <CalendarClock className="size-3" />
                            {formatRelativeDay(client.nextFollowUpAt)}
                          </p>
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {pending ? (
        <p className="text-xs text-muted-foreground">Guardando cambio…</p>
      ) : null}

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle className="font-heading text-xl">
                  {selected.name}
                </DialogTitle>
                <DialogDescription>
                  {SOURCE_LABEL[selected.source]} ·{" "}
                  {STAGE_LABEL[selected.stage]}
                  {selected.zone ? ` · ${selected.zone}` : ""}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border p-3">
                    <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
                      Presupuesto
                    </p>
                    <p className="mt-1 font-medium">
                      {formatBudgetIn(
                        selected.budgetMin,
                        selected.budgetMax,
                        display,
                        rates,
                      )}
                    </p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
                      Seguimiento
                    </p>
                    <p
                      className={cn(
                        "mt-1 font-medium",
                        isOverdue(selected.nextFollowUpAt) &&
                          "text-rose-600 dark:text-rose-400",
                      )}
                    >
                      {selected.nextFollowUpAt
                        ? formatRelativeDay(selected.nextFollowUpAt)
                        : "Sin fecha"}
                    </p>
                  </div>
                </div>

                {selected.phone ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                      <a
                        href={`https://wa.me/${selected.phone.replace(/[^\d]/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MessageCircle className="size-4" /> WhatsApp
                      </a>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <a href={`tel:${selected.phone}`}>
                        <Phone className="size-4" /> {selected.phone}
                      </a>
                    </Button>
                  </div>
                ) : null}

                {selected.interest ? (
                  <div>
                    <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
                      Qué busca
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      {selected.interest}
                    </p>
                  </div>
                ) : null}

                {selected.notes ? (
                  <div>
                    <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
                      Notas
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      {selected.notes}
                    </p>
                  </div>
                ) : null}

                <div className="flex items-center justify-between gap-3 border-t pt-3">
                  <Badge variant="secondary">Mover etapa</Badge>
                  <StageSelect
                    clientId={selected.id}
                    stage={selected.stage}
                    className="w-44"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button asChild>
                  <Link href={`/clientes/${selected.id}`}>
                    Ver ficha completa
                  </Link>
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
