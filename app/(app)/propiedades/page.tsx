import { Home, Landmark, KeyRound, Wallet } from "lucide-react";
import { PropertyCard } from "@/components/properties/property-card";
import { PropertyDialog } from "@/components/properties/property-dialog";
import { PropertyFilters } from "@/components/properties/property-filters";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { requireUser } from "@/lib/auth/session";
import { getSettings } from "@/lib/dal/settings";
import { getPropertyStats, listProperties } from "@/lib/dal/properties";
import { makeCurrencyContext } from "@/lib/currency";
import { propertyFiltersSchema } from "@/lib/validation";

export const metadata = { title: "Propiedades" };

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await requireUser();
  const params = await searchParams;
  const settings = await getSettings(viewer.id);
  const ctx = makeCurrencyContext(settings.displayCurrency, settings.rates);

  const parsed = propertyFiltersSchema.safeParse({
    operation:
      typeof params.operation === "string" ? params.operation : undefined,
    status: typeof params.status === "string" ? params.status : undefined,
  });
  const filters = parsed.success ? parsed.data : {};

  const [properties, stats] = await Promise.all([
    listProperties(viewer.id, filters),
    getPropertyStats(viewer.id, settings.rates),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Propiedades"
        description="Tu inventario. Los importes se convierten a la moneda que elijas."
      >
        <PropertyDialog />
      </PageHeader>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Disponibles"
          value={stats.byStatus.DISPONIBLE.count}
          icon={Home}
          accent="emerald"
        />
        <StatCard
          label="Reservadas"
          value={stats.byStatus.RESERVADA.count}
          icon={KeyRound}
          accent="amber"
        />
        <StatCard
          label="Vendidas / alquiladas"
          value={
            stats.byStatus.VENDIDA.count + stats.byStatus.ALQUILADA.count
          }
          icon={Landmark}
          accent="blue"
        />
        <StatCard
          label="Valor del inventario"
          value={ctx.formatBase(stats.total.value)}
          hint={`${stats.total.count} propiedades · en ${settings.displayCurrency}`}
          icon={Wallet}
          accent="brand"
        />
      </section>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <PropertyFilters
          initial={{ operation: filters.operation, status: filters.status }}
        />
        <p className="text-xs text-muted-foreground">
          {properties.length} propiedad(es)
        </p>
      </div>

      {properties.length === 0 ? (
        <EmptyState
          title="Sin propiedades"
          description="Agrega la primera propiedad para poder ofrecerla a tus clientes."
          action={<PropertyDialog />}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {properties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              display={settings.displayCurrency}
              rates={settings.rates}
            />
          ))}
        </div>
      )}
    </div>
  );
}
