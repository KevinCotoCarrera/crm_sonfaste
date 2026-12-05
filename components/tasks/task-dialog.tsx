"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { createTaskAction, type TaskFormState } from "@/app/actions/tasks";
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

const initialState: TaskFormState = {};

export function TaskDialog({
  clientId,
  clientName,
  clients,
  defaultDueAt,
  trigger,
}: {
  clientId?: string;
  clientName?: string;
  clients?: { id: string; name: string }[];
  defaultDueAt?: string;
  trigger?: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (previous: TaskFormState, formData: FormData) => {
      const result = await createTaskAction(previous, formData);
      if (result.success) {
        setOpen(false);
        toast.success("Recordatorio creado");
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
          <Button variant="outline">
            <Plus className="size-4" /> Nuevo recordatorio
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nuevo recordatorio</DialogTitle>
          <DialogDescription>
            {clientName
              ? `Seguimiento para ${clientName}.`
              : "Una tarea para no dejar ningún cliente sin respuesta."}
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="flex flex-col gap-4">
          {clientId ? (
            <input type="hidden" name="clientId" value={clientId} />
          ) : clients ? (
            <div className="flex flex-col gap-2">
              <Label>Cliente</Label>
              <Select name="clientId">
                <SelectTrigger>
                  <SelectValue placeholder="Sin cliente (personal)" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <Label htmlFor="title">¿Qué hay que hacer? *</Label>
            <Input
              id="title"
              name="title"
              placeholder="Enviar opciones por WhatsApp"
              required
            />
            {state.fieldErrors?.title?.[0] ? (
              <p className="text-xs text-destructive">
                {state.fieldErrors.title[0]}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="dueAt">Fecha y hora</Label>
            <Input
              id="dueAt"
              name="dueAt"
              type="datetime-local"
              defaultValue={defaultDueAt}
            />
          </div>

          {state.error ? (
            <p className="text-sm text-destructive">{state.error}</p>
          ) : null}

          <DialogFooter>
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
              ) : (
                <Plus className="size-4" />
              )}
              Crear recordatorio
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
