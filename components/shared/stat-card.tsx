import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Accent = "brand" | "emerald" | "blue" | "amber" | "violet" | "rose";

const ACCENTS: Record<Accent, { icon: string; stroke: string; glow: string }> = {
  brand: {
    icon: "bg-brand/10 text-brand",
    stroke: "var(--chart-1)",
    glow: "from-brand/10",
  },
  emerald: {
    icon: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    stroke: "var(--chart-2)",
    glow: "from-emerald-500/10",
  },
  blue: {
    icon: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    stroke: "var(--chart-5)",
    glow: "from-blue-500/10",
  },
  amber: {
    icon: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    stroke: "var(--chart-4)",
    glow: "from-amber-500/10",
  },
  violet: {
    icon: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    stroke: "var(--chart-3)",
    glow: "from-violet-500/10",
  },
  rose: {
    icon: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    stroke: "var(--destructive)",
    glow: "from-rose-500/10",
  },
};

function Sparkline({ data, stroke }: { data: number[]; stroke: string }) {
  if (data.length < 2) return null;
  const width = 72;
  const height = 26;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data
    .map((value, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - 3 - ((value - min) / range) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-6 w-16 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        points={points}
        fill="none"
        stroke={stroke}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = "brand",
  trend,
  spark,
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
  accent?: Accent;
  trend?: { value: number; label: string };
  spark?: number[];
  className?: string;
}) {
  const tokens = ACCENTS[accent];
  const positive = (trend?.value ?? 0) >= 0;

  return (
    <Card
      className={cn(
        "relative gap-0 overflow-hidden py-4 transition-shadow hover:shadow-md",
        className,
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b to-transparent opacity-70",
          tokens.glow,
        )}
      />
      <CardContent className="relative flex items-start justify-between gap-3 px-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {label}
          </p>
          <p className="font-heading text-2xl font-semibold tracking-tight">
            {value}
          </p>
          {trend ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-xs font-medium",
                positive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400",
              )}
            >
              {positive ? (
                <ArrowUpRight className="size-3.5" />
              ) : (
                <ArrowDownRight className="size-3.5" />
              )}
              {trend.value > 0 ? "+" : ""}
              {trend.value}%{" "}
              <span className="font-normal text-muted-foreground">
                {trend.label}
              </span>
            </span>
          ) : null}
          {hint ? (
            <p className="text-xs text-muted-foreground">{hint}</p>
          ) : null}
        </div>
        <div className="flex flex-col items-end gap-2">
          {Icon ? (
            <div className={cn("rounded-lg p-2", tokens.icon)}>
              <Icon className="size-4" />
            </div>
          ) : null}
          {spark ? <Sparkline data={spark} stroke={tokens.stroke} /> : null}
        </div>
      </CardContent>
    </Card>
  );
}
