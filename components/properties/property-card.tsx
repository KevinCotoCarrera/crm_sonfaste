import Link from "next/link";
import { Bath, BedDouble, ExternalLink, MapPin, Ruler } from "lucide-react";
import { PropertyDialog } from "@/components/properties/property-dialog";
import { PropertyStatusSelect } from "@/components/properties/property-status-select";
import { ConfirmDelete } from "@/components/shared/confirm-delete";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { deletePropertyAction } from "@/app/actions/properties";
import {
  formatConverted,
  isCurrency,
  type Currency,
  type Rates,
} from "@/lib/currency";
import type { Property } from "@/lib/domain/types";
import {
  PROPERTY_OPERATION_LABEL,
  PROPERTY_TYPE_LABEL,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

const STATUS_TONE: Record<Property["status"], string> = {
  DISPONIBLE:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  RESERVADA:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  VENDIDA: "border-border bg-secondary/60 text-muted-foreground",
  ALQUILADA: "border-border bg-secondary/60 text-muted-foreground",
};

export function PropertyCard({
  property,
  display,
  rates,
  editTrigger,
}: {
  property: Property;
  display: Currency;
  rates: Rates;
  editTrigger?: React.ReactNode;
}) {
  const from: Currency = isCurrency(property.currency)
    ? property.currency
    : "AED";

  return (
    <Card className="gap-0 py-0">
      <CardContent className="flex h-full flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              {PROPERTY_TYPE_LABEL[property.type]} ·{" "}
              {PROPERTY_OPERATION_LABEL[property.operation]}
            </p>
            <h3 className="truncate font-medium">{property.title}</h3>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium",
              STATUS_TONE[property.status],
            )}
          >
            {property.status.charAt(0) + property.status.slice(1).toLowerCase()}
          </span>
        </div>

        <div>
          <p className="font-heading text-lg font-semibold">
            {formatConverted(property.price, from, display, rates)}
          </p>
          {from !== display ? (
            <p className="text-[11px] text-muted-foreground">
              Precio original:{" "}
              {formatConverted(property.price, from, from, rates)}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {property.zone ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" /> {property.zone}
            </span>
          ) : null}
          {property.bedrooms != null ? (
            <span className="inline-flex items-center gap-1">
              <BedDouble className="size-3" /> {property.bedrooms}
            </span>
          ) : null}
          {property.bathrooms != null ? (
            <span className="inline-flex items-center gap-1">
              <Bath className="size-3" /> {property.bathrooms}
            </span>
          ) : null}
          {property.areaM2 != null ? (
            <span className="inline-flex items-center gap-1">
              <Ruler className="size-3" /> {property.areaM2} m²
            </span>
          ) : null}
        </div>

        {property.notes ? (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {property.notes}
          </p>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3">
          <PropertyStatusSelect
            propertyId={property.id}
            status={property.status}
          />
          <div className="flex items-center">
            {property.url ? (
              <Button asChild variant="ghost" size="icon">
                <Link href={property.url} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-4" />
                  <span className="sr-only">Abrir anuncio</span>
                </Link>
              </Button>
            ) : null}
            <PropertyDialog
              property={property}
              trigger={
                editTrigger ?? (
                  <Button variant="ghost" size="sm">
                    Editar
                  </Button>
                )
              }
            />
            <ConfirmDelete
              action={deletePropertyAction}
              id={property.id}
              title="¿Eliminar esta propiedad?"
              description="Se quitará del inventario. Esta acción no se puede deshacer."
              iconOnly
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
