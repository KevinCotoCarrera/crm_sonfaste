"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Save } from "lucide-react";
import { toast } from "sonner";
import {
  createClientAction,
  updateClientAction,
  type ClientFormState,
} from "@/app/actions/clients";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CURRENCIES, CURRENCY_LABEL } from "@/lib/currency";
import type { Client } from "@/lib/domain/types";
import { SOURCE_LABEL, STAGES } from "@/lib/domain/types";

const initialState: ClientFormState = {};

function toLocalInput(value: Date | string | null): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function FieldError({ message }: { message?: string[] }) {
  if (!message?.length) return null;
  return <p className="text-xs text-destructive">{message[0]}</p>;
}

export function ClientDialog({
  client,
  trigger,
}: {
  client?: Client;
  trigger?: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const action = client ? updateClientAction : createClientAction;
  const isEdit = Boolean(client);
  const [state, formAction, pending] = useActionState(
    async (previous: ClientFormState, formData: FormData) => {
      const result = await action(previous, formData);
      if (result.success) {
        setOpen(false);
        toast.success(isEdit ? "Cliente actualizado" : "Cliente agregado");
        router.refresh();
      }
      return result;
    },
    initialState,
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <Plus className="size-4" /> Nuevo cliente
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Editar cliente" : "Nuevo cliente"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Actualiza los datos y el seguimiento de este contacto."
              : "Registra un contacto que llegó por redes sociales, referido o portal."}
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="grid gap-4 sm:grid-cols-2">
          {client ? <input type="hidden" name="id" value={client.id} /> : null}

          {state.error ? (
            <p className="sm:col-span-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {state.error}
            </p>
          ) : null}

          <div className="flex flex-col gap-2 sm:col-span-2">
            <Label htmlFor="name">Nombre completo *</Label>
            <Input
              id="name"
              name="name"
              defaultValue={client?.name ?? ""}
              placeholder="María Fernanda López"
              required
            />
            <FieldError message={state.fieldErrors?.name} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="phone">Teléfono / WhatsApp</Label>
            <Input
              id="phone"
              name="phone"
              defaultValue={client?.phone ?? ""}
              placeholder="+1 809 555 1234"
              inputMode="tel"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Correo</Label>
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={client?.email ?? ""}
              placeholder="maria@correo.com"
            />
            <FieldError message={state.fieldErrors?.email} />
          </div>

          <div className="flex flex-col gap-2">
            <Label>¿Por dónde llegó?</Label>
            <Select name="source" defaultValue={client?.source ?? "INSTAGRAM"}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SOURCE_LABEL).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Etapa del proceso</Label>
            <Select name="stage" defaultValue={client?.stage ?? "NUEVO"}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STAGES.map((stage) => (
                  <SelectItem key={stage.value} value={stage.value}>
                    {stage.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="budgetMin">Presupuesto mínimo (AED)</Label>
            <Input
              id="budgetMin"
              name="budgetMin"
              type="number"
              min={0}
              defaultValue={client?.budgetMin ?? ""}
              placeholder="900000"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="budgetMax">Presupuesto máximo (AED)</Label>
            <Input
              id="budgetMax"
              name="budgetMax"
              type="number"
              min={0}
              defaultValue={client?.budgetMax ?? ""}
              placeholder="1200000"
            />
            <FieldError message={state.fieldErrors?.budgetMax} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="zone">Zona de interés</Label>
            <Input
              id="zone"
              name="zone"
              defaultValue={client?.zone ?? ""}
              placeholder="Santo Domingo, Naco"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="nextFollowUpAt">Próximo seguimiento</Label>
            <Input
              id="nextFollowUpAt"
              name="nextFollowUpAt"
              type="datetime-local"
              defaultValue={toLocalInput(client?.nextFollowUpAt ?? null)}
            />
          </div>

          <div className="flex flex-col gap-2 sm:col-span-2">
            <Label htmlFor="interest">¿Qué está buscando?</Label>
            <Textarea
              id="interest"
              name="interest"
              rows={2}
              defaultValue={client?.interest ?? ""}
              placeholder="Apartamento de 2 habitaciones, con balcón, hasta 110k, listo para financiamiento."
            />
          </div>

          <div className="sm:col-span-2 border-t pt-2">
            <p className="text-sm font-medium">Cierre</p>
            <p className="text-xs text-muted-foreground">
              Complétalo cuando el cliente firme. Se usa para las comisiones.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="closedPrice">Precio final</Label>
            <Input
              id="closedPrice"
              name="closedPrice"
              type="number"
              min={0}
              defaultValue={client?.closedPrice ?? ""}
              placeholder="1150000"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Moneda del cierre</Label>
            <Select
              name="closedCurrency"
              defaultValue={client?.closedCurrency ?? "AED"}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((code) => (
                  <SelectItem key={code} value={code}>
                    {CURRENCY_LABEL[code]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="commissionPct">Comisión (%)</Label>
            <Input
              id="commissionPct"
              name="commissionPct"
              type="number"
              step="0.25"
              min={0}
              max={100}
              defaultValue={
                client?.commissionBps != null
                  ? client.commissionBps / 100
                  : ""
              }
              placeholder="3.5"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="closedAt">Fecha de cierre</Label>
            <Input
              id="closedAt"
              name="closedAt"
              type="datetime-local"
              defaultValue={toLocalInput(client?.closedAt ?? null)}
            />
          </div>

          <div className="flex flex-col gap-2 sm:col-span-2">
            <Label htmlFor="notes">Notas privadas</Label>
            <Textarea
              id="notes"
              name="notes"
              rows={2}
              defaultValue={client?.notes ?? ""}
              placeholder="Prefiere WhatsApp. Trabaja hasta las 6 pm."
            />
          </div>

          <DialogFooter className="sm:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : isEdit ? (
                <Save className="size-4" />
              ) : (
                <Plus className="size-4" />
              )}
              {isEdit ? "Guardar cambios" : "Agregar cliente"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
