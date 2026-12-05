"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Save } from "lucide-react";
import { toast } from "sonner";
import {
  createPropertyAction,
  updatePropertyAction,
  type PropertyFormState,
} from "@/app/actions/properties";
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
import type { Property } from "@/lib/domain/types";
import {
  PROPERTY_OPERATION_LABEL,
  PROPERTY_STATUS_LABEL,
  PROPERTY_TYPE_LABEL,
} from "@/lib/domain/types";

const initialState: PropertyFormState = {};

export function PropertyDialog({
  property,
  trigger,
}: {
  property?: Property;
  trigger?: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const action = property ? updatePropertyAction : createPropertyAction;
  const isEdit = Boolean(property);
  const [state, formAction, pending] = useActionState(
    async (previous: PropertyFormState, formData: FormData) => {
      const result = await action(previous, formData);
      if (result.success) {
        setOpen(false);
        toast.success(isEdit ? "Propiedad actualizada" : "Propiedad agregada");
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
            <Plus className="size-4" /> Nueva propiedad
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Editar propiedad" : "Nueva propiedad"}
          </DialogTitle>
          <DialogDescription>
            Inventario que puedes ofrecer a tus clientes.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="grid gap-4 sm:grid-cols-2">
          {property ? (
            <input type="hidden" name="id" value={property.id} />
          ) : null}

          {state.error ? (
            <p className="sm:col-span-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {state.error}
            </p>
          ) : null}

          <div className="flex flex-col gap-2 sm:col-span-2">
            <Label htmlFor="title">Título *</Label>
            <Input
              id="title"
              name="title"
              defaultValue={property?.title ?? ""}
              placeholder="Apartamento 2 hab · Naco"
              required
            />
            {state.fieldErrors?.title?.[0] ? (
              <p className="text-xs text-destructive">
                {state.fieldErrors.title[0]}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label>Tipo</Label>
            <Select name="type" defaultValue={property?.type ?? "APARTAMENTO"}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PROPERTY_TYPE_LABEL).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Operación</Label>
            <Select
              name="operation"
              defaultValue={property?.operation ?? "VENTA"}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PROPERTY_OPERATION_LABEL).map(
                  ([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="price">Precio</Label>
            <Input
              id="price"
              name="price"
              type="number"
              min={0}
              defaultValue={property?.price ?? ""}
              placeholder="1150000"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Moneda del precio</Label>
            <Select name="currency" defaultValue={property?.currency ?? "AED"}>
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
            <Label>Estado</Label>
            <Select
              name="status"
              defaultValue={property?.status ?? "DISPONIBLE"}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PROPERTY_STATUS_LABEL).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="zone">Zona</Label>
            <Input
              id="zone"
              name="zone"
              defaultValue={property?.zone ?? ""}
              placeholder="Naco, Santo Domingo"
            />
          </div>

          <div className="flex flex-col gap-2 sm:col-span-2">
            <Label htmlFor="address">Dirección</Label>
            <Input
              id="address"
              name="address"
              defaultValue={property?.address ?? ""}
              placeholder="Calle Tiradentes 45, edificio Marbella"
            />
          </div>

          <div className="grid grid-cols-3 gap-3 sm:col-span-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="bedrooms">Habitaciones</Label>
              <Input
                id="bedrooms"
                name="bedrooms"
                type="number"
                min={0}
                defaultValue={property?.bedrooms ?? ""}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="bathrooms">Baños</Label>
              <Input
                id="bathrooms"
                name="bathrooms"
                type="number"
                min={0}
                defaultValue={property?.bathrooms ?? ""}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="areaM2">Área m²</Label>
              <Input
                id="areaM2"
                name="areaM2"
                type="number"
                min={0}
                defaultValue={property?.areaM2 ?? ""}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:col-span-2">
            <Label htmlFor="url">Enlace del anuncio</Label>
            <Input
              id="url"
              name="url"
              type="url"
              defaultValue={property?.url ?? ""}
              placeholder="https://instagram.com/p/…"
            />
          </div>

          <div className="flex flex-col gap-2 sm:col-span-2">
            <Label htmlFor="notes">Notas</Label>
            <Textarea
              id="notes"
              name="notes"
              rows={2}
              defaultValue={property?.notes ?? ""}
              placeholder="Propietario acepta financiamiento. Disponible desde enero."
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
              {isEdit ? "Guardar cambios" : "Agregar propiedad"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
