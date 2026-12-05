import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Wallet,
} from "lucide-react";
import { deleteClientAction } from "@/app/actions/clients";
import { ClientDialog } from "@/components/clients/client-dialog";
import { StageSelect } from "@/components/clients/stage-select";
import { InteractionDialog } from "@/components/interactions/interaction-dialog";
import { InteractionTimeline } from "@/components/interactions/interaction-timeline";
import { ConfirmDelete } from "@/components/shared/confirm-delete";
import { EmptyState } from "@/components/shared/empty-state";
import { TaskDialog } from "@/components/tasks/task-dialog";
import { TaskRow } from "@/components/tasks/task-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { getClientDetail } from "@/lib/dal/clients";
import { getSettings } from "@/lib/dal/settings";
import {
  formatBudgetIn,
  isCurrency,
  makeCurrencyContext,
  toBase,
} from "@/lib/currency";
import { SOURCE_LABEL, STAGE_LABEL } from "@/lib/domain/types";
import { formatDate, formatRelativeDay } from "@/lib/utils";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const viewer = await requireUser();
  const { id } = await params;
  const [detail, settings] = await Promise.all([
    getClientDetail(viewer.id, id),
    getSettings(viewer.id),
  ]);
  if (!detail) notFound();

  const { client, interactions, tasks } = detail;
  const ctx = makeCurrencyContext(settings.displayCurrency, settings.rates);
  const whatsapp = client.phone?.replace(/[^\d]/g, "");
  const closeCurrency = isCurrency(client.closedCurrency)
    ? client.closedCurrency
    : "AED";
  const commission =
    client.closedPrice != null && client.commissionBps != null
      ? toBase(client.closedPrice, closeCurrency, settings.rates) *
        (client.commissionBps / 10_000)
      : null;

  return (
    <div className="space-y-5">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2">
          <Link href="/clientes">
            <ArrowLeft className="size-4" /> Clientes
          </Link>
        </Button>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-heading text-2xl font-semibold tracking-tight">
              {client.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Badge variant="secondary">{SOURCE_LABEL[client.source]}</Badge>
              <span>{STAGE_LABEL[client.stage]}</span>
              {client.zone ? <span>· {client.zone}</span> : null}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StageSelect clientId={client.id} stage={client.stage} />
            <InteractionDialog
              clientId={client.id}
              clientName={client.name}
            />
            <ClientDialog
              client={client}
              trigger={<Button variant="outline">Editar</Button>}
            />
            <ConfirmDelete
              action={deleteClientAction}
              id={client.id}
              title={`¿Eliminar a ${client.name}?`}
              description="Se borrarán también su historial y recordatorios. No se puede deshacer."
              iconOnly
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Historial de contacto</CardTitle>
              <CardDescription>
                {interactions.length} registro(s). Lo más reciente primero.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <InteractionTimeline
                interactions={interactions}
                clientId={client.id}
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Datos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <InfoRow icon={Phone} label="Teléfono">
                {client.phone ? (
                  <a
                    href={`https://wa.me/${whatsapp}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline"
                  >
                    {client.phone}
                  </a>
                ) : (
                  "—"
                )}
              </InfoRow>
              <InfoRow icon={Mail} label="Correo">
                {client.email ? (
                  <a href={`mailto:${client.email}`} className="hover:underline">
                    {client.email}
                  </a>
                ) : (
                  "—"
                )}
              </InfoRow>
              <InfoRow icon={MapPin} label="Zona">
                {client.zone ?? "—"}
              </InfoRow>
              <InfoRow icon={Wallet} label="Presupuesto">
                {client.budgetMin == null && client.budgetMax == null
                  ? "—"
                  : formatBudgetIn(
                      client.budgetMin,
                      client.budgetMax,
                      settings.displayCurrency,
                      settings.rates,
                    )}
              </InfoRow>
              <InfoRow icon={CalendarClock} label="Próximo seguimiento">
                {client.nextFollowUpAt
                  ? formatRelativeDay(client.nextFollowUpAt)
                  : "—"}
              </InfoRow>
              <InfoRow icon={MessageCircle} label="Último contacto">
                {client.lastContactAt ? formatDate(client.lastContactAt) : "—"}
              </InfoRow>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Qué busca</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="whitespace-pre-line text-muted-foreground">
                {client.interest || "Sin especificar."}
              </p>
              {client.notes ? (
                <div className="border-t pt-3">
                  <p className="text-xs font-medium text-muted-foreground uppercase">
                    Notas
                  </p>
                  <p className="mt-1 whitespace-pre-line">{client.notes}</p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {client.closedPrice != null || client.closedAt ? (
            <Card className="border-emerald-500/30">
              <CardHeader>
                <CardTitle>Cierre</CardTitle>
                <CardDescription>
                  {client.closedAt
                    ? formatDate(client.closedAt)
                    : "Fecha sin registrar"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Precio final</span>
                  <span className="font-medium">
                    {client.closedPrice != null
                      ? ctx.format(client.closedPrice, closeCurrency)
                      : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Comisión</span>
                  <span className="font-medium">
                    {client.commissionBps != null
                      ? `${client.commissionBps / 100} %`
                      : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t pt-2">
                  <span className="text-muted-foreground">
                    Comisión estimada
                  </span>
                  <span className="font-heading font-semibold">
                    {commission != null ? ctx.formatBase(commission) : "—"}
                  </span>
                </div>
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Recordatorios</CardTitle>
                <CardDescription>Para no perder el seguimiento.</CardDescription>
              </div>
              <TaskDialog
                clientId={client.id}
                clientName={client.name}
                trigger={
                  <Button variant="outline" size="sm">
                    Añadir
                  </Button>
                }
              />
            </CardHeader>
            <CardContent className="space-y-2">
              {tasks.length === 0 ? (
                <EmptyState
                  title="Sin recordatorios"
                  description="Agrega una tarea para este cliente."
                />
              ) : (
                tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    clientName={client.name}
                    clientId={client.id}
                  />
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Phone;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="inline-flex items-center gap-2 text-muted-foreground">
        <Icon className="size-3.5" /> {label}
      </span>
      <span className="text-right font-medium">{children}</span>
    </div>
  );
}
