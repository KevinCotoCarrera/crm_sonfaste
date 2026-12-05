import { ClientDialog } from "@/components/clients/client-dialog";
import { ClientMiniRow } from "@/components/clients/client-card";
import { PipelineBoard } from "@/components/pipeline/pipeline-board";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { listClients } from "@/lib/dal/clients";
import { getSettings } from "@/lib/dal/settings";

export const metadata = { title: "Pipeline" };

export default async function PipelinePage() {
  const viewer = await requireUser();
  const [clients, settings] = await Promise.all([
    listClients(viewer.id),
    getSettings(viewer.id),
  ]);

  const won = clients.filter((client) => client.stage === "CERRADO_GANADO");
  const lost = clients.filter((client) => client.stage === "CERRADO_PERDIDO");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pipeline"
        description="Arrastra cada cliente entre etapas y haz clic para ver el detalle."
      >
        <ClientDialog />
      </PageHeader>

      <PipelineBoard
        clients={clients}
        display={settings.displayCurrency}
        rates={settings.rates}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">Ganados</CardTitle>
            <span className="text-sm text-muted-foreground">{won.length}</span>
          </CardHeader>
          <CardContent className="space-y-2">
            {won.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aún no hay cierres.</p>
            ) : (
              won.map((client) => (
                <ClientMiniRow
                  key={client.id}
                  client={client}
                  display={settings.displayCurrency}
                  rates={settings.rates}
                />
              ))
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">Perdidos</CardTitle>
            <span className="text-sm text-muted-foreground">{lost.length}</span>
          </CardHeader>
          <CardContent className="space-y-2">
            {lost.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Ningún cliente perdido. Bien.
              </p>
            ) : (
              lost.map((client) => (
                <ClientMiniRow
                  key={client.id}
                  client={client}
                  display={settings.displayCurrency}
                  rates={settings.rates}
                />
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
