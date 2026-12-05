import {
  convert,
  formatCompactMoney,
  formatMoney,
  type Currency,
  type Rates,
} from "@/lib/currency";
import type { MonthBucket } from "@/lib/stats";
import { cn } from "@/lib/utils";

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--brand)",
  "var(--muted-foreground)",
];

/** Barras de volumen + línea de número de cierres, últimos 12 meses. */
export function MonthlyPerformanceChart({
  series,
  display,
  rates,
}: {
  series: MonthBucket[];
  display: Currency;
  rates: Rates;
}) {
  const width = 760;
  const height = 300;
  const padding = { top: 22, right: 16, bottom: 34, left: 64 };
  const plotW = width - padding.left - padding.right;
  const plotH = height - padding.top - padding.bottom;

  const maxVolume = Math.max(...series.map((item) => item.volume), 1);
  const maxCount = Math.max(...series.map((item) => item.count), 1);
  const step = plotW / series.length;
  const barW = Math.min(40, step * 0.5);

  const money = (value: number) =>
    formatCompactMoney(convert(value, "AED", display, rates), display);

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  const points = series.map((item, index) => {
    const x = padding.left + step * index + step / 2;
    const y =
      padding.top + plotH - (item.count / maxCount) * plotH * 0.82;
    return { x, y, item };
  });

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-brand" /> Volumen
          ({(display)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full bg-chart-2" /> Nº de cierres
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="Volumen y número de cierres por mes"
      >
        {ticks.map((fraction) => {
          const y = padding.top + plotH - fraction * plotH;
          return (
            <g key={fraction}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke="var(--border)"
                strokeDasharray={fraction === 0 ? undefined : "3 5"}
              />
              <text
                x={padding.left - 10}
                y={y + 3}
                textAnchor="end"
                fontSize="10"
                fill="var(--muted-foreground)"
              >
                {money(maxVolume * fraction)}
              </text>
            </g>
          );
        })}

        {series.map((item, index) => {
          const barH = (item.volume / maxVolume) * plotH;
          const x = padding.left + step * index + (step - barW) / 2;
          const y = padding.top + plotH - barH;
          const isCurrent = index === series.length - 1;
          return (
            <g key={item.key}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(barH, item.volume > 0 ? 2 : 0)}
                rx={4}
                fill="var(--brand)"
                fillOpacity={isCurrent ? 0.95 : 0.22}
              >
                <title>
                  {`${item.label}: ${formatMoney(
                    convert(item.volume, "AED", display, rates),
                    display,
                  )} · ${item.count} cierre(s)`}
                </title>
              </rect>
              <text
                x={x + barW / 2}
                y={height - 12}
                textAnchor="middle"
                fontSize="10"
                fill={
                  isCurrent ? "var(--brand)" : "var(--muted-foreground)"
                }
                fontWeight={isCurrent ? 600 : 400}
              >
                {item.label}
              </text>
            </g>
          );
        })}

        <polyline
          points={points.map((point) => `${point.x},${point.y}`).join(" ")}
          fill="none"
          stroke="var(--chart-2)"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((point) => (
          <circle
            key={point.item.key}
            cx={point.x}
            cy={point.y}
            r={3.2}
            fill="var(--card)"
            stroke="var(--chart-2)"
            strokeWidth="2"
          >
            <title>{`${point.item.label}: ${point.item.count} cierre(s)`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}

/** Donut de cierres por origen. */
export function SourceDonut({
  data,
  total,
}: {
  data: { label: string; count: number }[];
  total: number;
}) {
  const size = 180;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const lengths = data.map((item) =>
    total > 0 ? (item.count / total) * circumference : 0,
  );
  const segments = data.map((item, index) => ({
    ...item,
    length: lengths[index],
    offset: lengths.slice(0, index).reduce((sum, value) => sum + value, 0),
  }));

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="size-40 shrink-0"
        role="img"
        aria-label="Cierres por origen"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--secondary)"
          strokeWidth="20"
        />
        {segments.map((item, index) => {
          const dash = `${item.length} ${circumference - item.length}`;
          const dashOffset = -item.offset;
          return (
            <circle
              key={item.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={CHART_COLORS[index % CHART_COLORS.length]}
              strokeWidth="20"
              strokeDasharray={dash}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            >
              <title>{`${item.label}: ${item.count}`}</title>
            </circle>
          );
        })}
        <text
          x={size / 2}
          y={size / 2 - 2}
          textAnchor="middle"
          fontSize="26"
          fontWeight="600"
          fill="var(--foreground)"
        >
          {total}
        </text>
        <text
          x={size / 2}
          y={size / 2 + 18}
          textAnchor="middle"
          fontSize="10"
          fill="var(--muted-foreground)"
        >
          cierres
        </text>
      </svg>

      <ul className="w-full space-y-1.5">
        {data.map((item, index) => (
          <li
            key={item.label}
            className="flex items-center justify-between gap-2 text-sm"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{
                  backgroundColor: CHART_COLORS[index % CHART_COLORS.length],
                }}
              />
              <span className="truncate">{item.label}</span>
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {item.count} · {Math.round((item.count / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Barras horizontales del embudo actual. */
export function FunnelBars({
  stages,
}: {
  stages: { label: string; count: number; tone: string }[];
}) {
  const max = Math.max(...stages.map((stage) => stage.count), 1);

  return (
    <div className="space-y-3">
      {stages.map((stage) => (
        <div key={stage.label} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">{stage.label}</span>
            <span className="text-muted-foreground">{stage.count}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary">
            <div
              className={cn("h-full rounded-full", stage.tone)}
              style={{ width: `${(stage.count / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Barras horizontales por zona. */
export function ZoneBars({
  zones,
}: {
  zones: { zone: string; count: number; label: string }[];
}) {
  const max = Math.max(...zones.map((zone) => zone.count), 1);

  return (
    <div className="space-y-3">
      {zones.map((zone) => (
        <div key={zone.zone} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="truncate font-medium">{zone.zone}</span>
            <span className="shrink-0 pl-2 text-muted-foreground">
              {zone.label}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${(zone.count / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
