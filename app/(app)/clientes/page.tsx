import Link from "next/link";
import { ClientCard } from "@/components/clients/client-card";
import { ClientDialog } from "@/components/clients/client-dialog";
import { ClientFilters } from "@/components/clients/client-filters";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { listClients } from "@/lib/dal/clients";
import { getSettings } from "@/lib/dal/settings";
import { clientFiltersSchema } from "@/lib/validation";

export const metadata = { title: "Clientes" };

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await requireUser();
  const params = await searchParams;

  const parsed = clientFiltersSchema.safeParse({
    q: typeof params.q === "string" ? params.q : undefined,
    stage: typeof params.stage === "string" ? params.stage : undefined,
    source: typeof params.source === "string" ? params.source : undefined,
  });
  const filters = parsed.success ? parsed.data : {};
  const [clients, settings] = await Promise.all([
    listClients(viewer.id, filters),
    getSettings(viewer.id),
  ]);
  const hasFilters = Boolean(filters.q || filters.stage || filters.source);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Clientes"
        description="Todos los contactos que llegaron por Instagram, TikTok, WhatsApp o referidos."
      >
        <ClientDialog />
      </PageHeader>

      <ClientFilters
        initial={{
          q: filters.q,
          stage: filters.stage,
          source: filters.source,
        }}
      />

      <p className="text-xs text-muted-foreground">
        {clients.length} {clients.length === 1 ? "cliente" : "clientes"}
        {hasFilters ? " con estos filtros" : ""}
      </p>

      {clients.length === 0 ? (
        <EmptyState
          title={hasFilters ? "Ningún cliente coincide" : "Todavía no hay clientes"}
          description={
            hasFilters
              ? "Prueba con otro nombre, etapa u origen."
              : "Agrega el primer contacto que te escribió por redes sociales."
          }
          action={
            hasFilters ? (
              <Button asChild variant="outline">
                <Link href="/clientes">Limpiar filtros</Link>
              </Button>
            ) : (
              <ClientDialog />
            )
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {clients.map((client) => (
            <ClientCard
              key={client.id}
              client={client}
              display={settings.displayCurrency}
              rates={settings.rates}
            />
          ))}
        </div>
      )}
    </div>
  );
}
