import Link from "next/link";
import {
  ArrowUpRight,
  CalendarCheck,
  Percent,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  FunnelBars,
  MonthlyPerformanceChart,
  SourceDonut,
  ZoneBars,
} from "@/components/stats/charts";
import { StatsPeriodSelect } from "@/components/stats/period-select";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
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
import { countClientsByStage } from "@/lib/dal/clients";
import { listClosings } from "@/lib/dal/closings";
import { getSettings } from "@/lib/dal/settings";
import { isCurrency, makeCurrencyContext } from "@/lib/currency";
import { SOURCE_LABEL, STAGES } from "@/lib/domain/types";
import {
  buildMonthlySeries,
  buildWeeklySeries,
  closeRate,
  closingsInMonth,
  commissionInBase,
  countBySource,
  monthKeyOf,
  pctChange,
  topZones,
  totalsOf,
} from "@/lib/stats";
import { formatDay } from "@/lib/utils";

export const metadata = { title: "Estadísticas" };

const OPEN_STAGES = STAGES.filter(
  (stage) =>
    stage.value !== "CERRADO_GANADO" && stage.value !== "CERRADO_PERDIDO",
);

function trend(current: number, previous: number) {
  if (previous <= 0) return undefined;
  return { value: pctChange(current, previous) ?? 0, label: "vs mes anterior" };
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default async function StatsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await requireUser();
  const params = await searchParams;
  const [closings, settings, stageCounts] = await Promise.all([
    listClosings(viewer.id),
    getSettings(viewer.id),
    countClientsByStage(viewer.id),
  ]);
  const ctx = makeCurrencyContext(settings.displayCurrency, settings.rates);

  const now = new Date();
  const monthFormatter = new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
  });

  const mesParam =
    typeof params.mes === "string" && /^\d{4}-\d{2}$/.test(params.mes)
      ? params.mes
      : "";

  const parsed = mesParam ? new Date(`${mesParam}-01T00:00:00`) : null;
  const selectedMonth = parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;
  const isMonthView = Boolean(selectedMonth);
  const selectedYear = selectedMonth?.getFullYear();
  const selectedMonthIndex = selectedMonth?.getMonth();
  const monthLabel = selectedMonth
    ? capitalize(monthFormatter.format(selectedMonth))
    : "";

  const series = buildMonthlySeries(closings, 12, settings.rates, now);
  const windowStart = new Date(now.getFullYear(), now.getMonth() - 11, 1);

  const windowClosings = closings.filter(
    (closing) =>
      closing.closedAt != null && new Date(closing.closedAt) >= windowStart,
  );

  const activeClosings =
    selectedMonth && selectedYear != null && selectedMonthIndex != null
      ? closingsInMonth(closings, selectedYear, selectedMonthIndex)
      : windowClosings;

  const activeTotals = totalsOf(activeClosings, settings.rates);

  const previousMonth =
    selectedYear != null && selectedMonthIndex != null
      ? new Date(selectedYear, selectedMonthIndex - 1, 1)
      : null;
  const previousTotals = previousMonth
    ? totalsOf(
        closingsInMonth(
          closings,
          previousMonth.getFullYear(),
          previousMonth.getMonth(),
        ),
        settings.rates,
      )
    : null;

  const current = series[series.length - 1];
  const previous = series[series.length - 2];

  const trendCurrent = selectedMonth
    ? activeTotals
    : {
        count: current.count,
        volume: current.volume,
        commission: current.commission,
      };
  const trendPrevious = previousTotals ?? {
    count: previous?.count ?? 0,
    volume: previous?.volume ?? 0,
    commission: previous?.commission ?? 0,
  };

  const averageTicket =
    activeTotals.count > 0 ? activeTotals.volume / activeTotals.count : 0;
  const currentAverage =
    trendCurrent.count > 0 ? trendCurrent.volume / trendCurrent.count : 0;
  const previousAverage =
    trendPrevious.count > 0 ? trendPrevious.volume / trendPrevious.count : 0;

  const best = series.reduce(
    (bestMonth, bucket) =>
      bucket.volume > bestMonth.volume ? bucket : bestMonth,
    series[0],
  );

  const sources = countBySource(activeClosings).map((entry) => ({
    label: SOURCE_LABEL[entry.source],
    count: entry.count,
  }));

  const zones = topZones(activeClosings, settings.rates, 5).map((zone) => ({
    zone: zone.zone,
    count: zone.count,
    label: `${zone.count} · ${ctx.formatBase(zone.volume)}`,
  }));

  const won = stageCounts.CERRADO_GANADO;
  const lost = stageCounts.CERRADO_PERDIDO;
  const winRate = closeRate(won, lost);

  const recent = activeClosings
    .filter((closing) => closing.closedAt)
    .slice(0, 6);

  const funnel = OPEN_STAGES.map((stage) => ({
    label: stage.label,
    count: stageCounts[stage.value],
    tone: stage.tone,
  }));

  const chartSeries =
    selectedMonth && selectedYear != null && selectedMonthIndex != null
      ? buildWeeklySeries(
          closings,
          settings.rates,
          selectedYear,
          selectedMonthIndex,
        )
      : series;

  const monthOptions = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    return {
      value: monthKeyOf(date),
      label: capitalize(monthFormatter.format(date)),
    };
  });

  if (mesParam && !monthOptions.some((option) => option.value === mesParam)) {
    monthOptions.unshift({
      value: mesParam,
      label: parsed ? capitalize(monthFormatter.format(parsed)) : mesParam,
    });
  }

  const periodSelect = (
    <StatsPeriodSelect value={mesParam} options={monthOptions} />
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Estadísticas"
        description="Cierre mensual, volumen, comisiones y de dónde vienen tus clientes."
      >
        {periodSelect}
      </PageHeader>

      {closings.length === 0 ? (
        <EmptyState
          title="Aún no hay cierres"
          description="Marca un cliente como «Ganado» y completa precio y comisión para ver las estadísticas."
          action={
            <Button asChild>
              <Link href="/pipeline">Ir al pipeline</Link>
            </Button>
          }
        />
      ) : isMonthView && activeTotals.count === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              title={`Sin cierres en ${monthLabel}`}
              description="Ese mes natural no tiene operaciones cerradas. Prueba con otro mes o vuelve a la vista anual."
              action={
                <Button asChild variant="outline">
                  <Link href="/estadisticas">Ver últimos 12 meses</Link>
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Cierres"
              value={activeTotals.count}
              hint={
                isMonthView ? monthLabel : `Este mes: ${current.count}`
              }
              icon={CalendarCheck}
              accent="brand"
              trend={trend(trendCurrent.count, trendPrevious.count)}
            />
            <StatCard
              label="Volumen"
              value={ctx.formatBase(activeTotals.volume)}
              hint={
                isMonthView
                  ? `${activeTotals.count} cierre(s) en el mes`
                  : `Mejor mes: ${best.label} · ${ctx.formatBase(best.volume)}`
              }
              icon={TrendingUp}
              accent="blue"
              trend={trend(trendCurrent.volume, trendPrevious.volume)}
            />
            <StatCard
              label="Comisiones"
              value={ctx.formatBase(activeTotals.commission)}
              hint={
                isMonthView ? monthLabel : "Con las tasas de Ajustes"
              }
              icon={Wallet}
              accent="emerald"
              trend={trend(trendCurrent.commission, trendPrevious.commission)}
            />
            <StatCard
              label="Ticket promedio"
              value={ctx.formatBase(averageTicket)}
              hint={`${activeTotals.count} cierres`}
              icon={Percent}
              accent="amber"
              trend={trend(currentAverage, previousAverage)}
            />
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>
                  {isMonthView
                    ? `Cierres de ${monthLabel}`
                    : "Rendimiento mensual"}
                </CardTitle>
                <CardDescription>
                  {isMonthView
                    ? "Volumen y operaciones por semana del mes."
                    : "Volumen cerrado y número de operaciones, mes a mes."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <MonthlyPerformanceChart
                  series={chartSeries}
                  display={settings.displayCurrency}
                  rates={settings.rates}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Por origen</CardTitle>
                <CardDescription>
                  {isMonthView
                    ? `Origen de los cierres de ${monthLabel}.`
                    : "Qué canal trae los cierres reales."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SourceDonut data={sources} total={activeTotals.count} />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Embudo actual</CardTitle>
                  <CardDescription>Clientes abiertos por etapa.</CardDescription>
                </div>
                {winRate != null ? (
                  <Badge variant="secondary" className="gap-1">
                    <Percent className="size-3" /> {winRate}% cierre
                  </Badge>
                ) : null}
              </CardHeader>
              <CardContent>
                <FunnelBars stages={funnel} />
                <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                  <span>Ganados {won}</span>
                  <span>Perdidos {lost}</span>
                  <Link
                    href="/pipeline"
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    Ver pipeline <ArrowUpRight className="size-3" />
                  </Link>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Por zona</CardTitle>
                <CardDescription>
                  {isMonthView
                    ? `Zonas de los cierres de ${monthLabel}.`
                    : "Dónde se concentran tus cierres."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {zones.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Sin zonas registradas.
                  </p>
                ) : (
                  <ZoneBars zones={zones} />
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>
                  {isMonthView ? `Cierres de ${monthLabel}` : "Últimos cierres"}
                </CardTitle>
                <CardDescription>
                  Precio final y comisión estimada de cada operación.
                </CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/pipeline">Pipeline</Link>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="hidden grid-cols-[1fr_7rem_9rem_8rem] gap-3 border-b pb-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase sm:grid">
                <span>Cliente</span>
                <span>Fecha</span>
                <span className="text-right">Precio</span>
                <span className="text-right">Comisión</span>
              </div>
              <div className="divide-y">
                {recent.map((closing) => {
                  const currency = isCurrency(closing.closedCurrency)
                    ? closing.closedCurrency
                    : "AED";
                  const commission =
                    closing.commissionBps != null
                      ? commissionInBase(closing, settings.rates)
                      : null;
                  return (
                    <div
                      key={closing.id}
                      className="grid gap-1 py-3 sm:grid-cols-[1fr_7rem_9rem_8rem] sm:items-center sm:gap-3"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/clientes/${closing.id}`}
                          className="truncate text-sm font-medium hover:underline"
                        >
                          {closing.name}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">
                          {SOURCE_LABEL[closing.source]}
                          {closing.zone ? ` · ${closing.zone}` : ""}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {closing.closedAt ? formatDay(closing.closedAt) : "—"}
                      </span>
                      <span className="text-sm font-medium sm:text-right">
                        {ctx.format(closing.closedPrice, currency)}
                      </span>
                      <span className="text-xs text-muted-foreground sm:text-right">
                        {commission != null
                          ? `${ctx.formatBase(commission)} · ${
                              (closing.commissionBps ?? 0) / 100
                            }%`
                          : "—"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
