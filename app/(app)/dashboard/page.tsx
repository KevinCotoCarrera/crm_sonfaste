import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Home,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { quickTouchAction } from "@/app/actions/clients";
import { ClientDialog } from "@/components/clients/client-dialog";
import { ClientMiniRow } from "@/components/clients/client-card";
import { TaskRow } from "@/components/tasks/task-row";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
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
import { getDashboardStats } from "@/lib/dal/clients";
import { getNotificationFeed } from "@/lib/dal/notifications";
import { getSettings } from "@/lib/dal/settings";
import {
  isCurrency,
  makeCurrencyContext,
  toBase,
} from "@/lib/currency";
import { STAGES } from "@/lib/domain/types";
import { cn, formatRelativeDay } from "@/lib/utils";

export const metadata = { title: "Resumen" };

const OPEN_STAGES = STAGES.filter(
  (stage) =>
    stage.value !== "CERRADO_GANADO" && stage.value !== "CERRADO_PERDIDO",
);

export default async function DashboardPage() {
  const viewer = await requireUser();
  const [stats, settings, feed] = await Promise.all([
    getDashboardStats(viewer.id),
    getSettings(viewer.id),
    getNotificationFeed(viewer.id),
  ]);
  const ctx = makeCurrencyContext(settings.displayCurrency, settings.rates);

  const today = new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  const monthName = new Intl.DateTimeFormat("es-ES", {
    month: "long",
  }).format(new Date());

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const monthClosures = stats.closures.filter(
    (closure) => closure.closedAt && new Date(closure.closedAt) >= monthStart,
  );

  const monthVolumeAed = monthClosures.reduce((sum, closure) => {
    if (closure.closedPrice == null) return sum;
    const currency = isCurrency(closure.closedCurrency)
      ? closure.closedCurrency
      : "AED";
    return sum + toBase(closure.closedPrice, currency, settings.rates);
  }, 0);

  const monthCommissionAed = monthClosures.reduce((sum, closure) => {
    if (closure.closedPrice == null || closure.commissionBps == null) {
      return sum;
    }
    const currency = isCurrency(closure.closedCurrency)
      ? closure.closedCurrency
      : "AED";
    return (
      sum +
      toBase(closure.closedPrice, currency, settings.rates) *
        (closure.commissionBps / 10_000)
    );
  }, 0);

  const maxStage = Math.max(
    1,
    ...OPEN_STAGES.map((stage) => stats.stageCounts[stage.value]),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hola, ${viewer.name.split(" ")[0]}`}
        description={`Hoy es ${today}. Esto es lo que necesita tu atención.`}
      >
        <ClientDialog />
      </PageHeader>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Clientes activos"
          value={stats.activeClients}
          hint={`${stats.totalClients} en total`}
          icon={Users}
          accent="brand"
        />
        <StatCard
          label="Nuevos este mes"
          value={stats.newThisMonth}
          hint="Contactos que entraron por redes"
          icon={Sparkles}
          accent="violet"
        />
        <StatCard
          label="En visita"
          value={stats.visits}
          hint="Familias viendo propiedades"
          icon={Home}
          accent="amber"
        />
        <StatCard
          label="Cerrados ganados"
          value={stats.won}
          hint={`${stats.lost} perdidos`}
          icon={TrendingUp}
          accent="emerald"
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <Card className="border-brand/30">
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CheckSquare className="size-4 text-brand" /> Qué hacer hoy
                </CardTitle>
                <CardDescription>
                  {feed.count === 0
                    ? "Nada pendiente. Puedes adelantar prospección."
                    : `${feed.count} pendiente(s)${
                        feed.overdueCount
                          ? ` · ${feed.overdueCount} vencido(s)`
                          : ""
                      }`}
                </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/agenda">
                  Agenda <ArrowRight className="size-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {feed.items.length === 0 ? (
                <EmptyState
                  title="Todo al día"
                  description="Los seguimientos y recordatorios de hoy están hechos."
                  action={<ClientDialog />}
                />
              ) : (
                feed.items.map((item) => {
                  const Icon =
                    item.kind === "task" ? CheckSquare : CalendarClock;
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5",
                        item.overdue && "border-rose-500/30 bg-rose-500/5",
                      )}
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        <Icon
                          className={cn(
                            "mt-0.5 size-4 shrink-0",
                            item.overdue ? "text-rose-500" : "text-brand",
                          )}
                        />
                        <div className="min-w-0">
                          <Link
                            href={item.href}
                            className="block truncate text-sm font-medium hover:underline"
                          >
                            {item.title}
                          </Link>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.subtitle}
                            {item.dueAt
                              ? ` · ${formatRelativeDay(item.dueAt)}`
                              : ""}
                          </p>
                        </div>
                      </div>
                      {item.overdue ? (
                        <Badge variant="destructive" className="shrink-0">
                          Vencido
                        </Badge>
                      ) : item.kind === "followup" ? (
                        <form action={quickTouchAction}>
                          <input
                            type="hidden"
                            name="id"
                            value={item.id.replace("followup-", "")}
                          />
                          <Button type="submit" variant="outline" size="sm">
                            <CheckCircle2 className="size-4" /> Contactado
                          </Button>
                        </form>
                      ) : null}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pipeline</CardTitle>
              <CardDescription>
                Dónde está cada cliente en este momento.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {OPEN_STAGES.map((stage) => {
                const count = stats.stageCounts[stage.value];
                return (
                  <div key={stage.value} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{stage.label}</span>
                      <span className="text-muted-foreground">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-secondary">
                      <div
                        className={cn("h-full rounded-full", stage.tone)}
                        style={{ width: `${(count / maxStage) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                <span>Ganados {stats.won}</span>
                <span>Perdidos {stats.lost}</span>
                <span>Disponibles {stats.propertiesAvailable}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <Card className="border-brand/20 bg-brand-soft/40">
            <CardHeader className="flex-row items-start justify-between gap-2">
              <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Wallet className="size-4 text-brand" /> Comisiones de{" "}
                {monthName}
              </CardTitle>
              <CardDescription>
                {monthClosures.length === 0
                  ? "Sin cierres este mes."
                  : `${monthClosures.length} cierre(s) · volumen ${ctx.formatBase(monthVolumeAed)}`}
              </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/estadisticas">Ver más</Link>
              </Button>
            </CardHeader>
            <CardContent>
              <p className="font-heading text-2xl font-semibold">
                {ctx.formatBase(monthCommissionAed)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Comisión estimada con las tasas configuradas.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Próximos recordatorios</CardTitle>
              <CardDescription>Tareas para los próximos días.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {stats.nextTasks.length === 0 ? (
                <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                  No hay recordatorios pendientes.
                </p>
              ) : (
                stats.nextTasks.map(({ task, clientName }) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    clientName={clientName}
                    clientId={task.clientId}
                  />
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Nuevos contactos</CardTitle>
                <CardDescription>Los últimos que llegaron.</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/clientes">Ver todos</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {stats.recent.length === 0 ? (
                <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                  Agrega tu primer cliente.
                </p>
              ) : (
                stats.recent.map((client) => (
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
    </div>
  );
}
