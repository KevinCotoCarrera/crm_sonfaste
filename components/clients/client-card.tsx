import Link from "next/link";
import {
  CalendarClock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { StageSelect } from "@/components/clients/stage-select";
import {
  formatBudgetIn,
  type Currency,
  type Rates,
} from "@/lib/currency";
import type { Client } from "@/lib/domain/types";
import { SOURCE_LABEL, STAGE_LABEL } from "@/lib/domain/types";
import { cn, formatRelativeDay, isOverdue } from "@/lib/utils";

export function StageBadge({ stage }: { stage: Client["stage"] }) {
  const tone =
    stage === "CERRADO_GANADO"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : stage === "CERRADO_PERDIDO"
        ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
        : "border-border bg-secondary/60 text-secondary-foreground";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
        tone,
      )}
    >
      {STAGE_LABEL[stage]}
    </span>
  );
}

export function ClientCard({
  client,
  display,
  rates,
}: {
  client: Client;
  display: Currency;
  rates: Rates;
}) {
  return (
    <Card className="group gap-0 py-0 transition-shadow hover:shadow-md">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/clientes/${client.id}`}
              className="truncate font-medium hover:underline"
            >
              {client.name}
            </Link>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {SOURCE_LABEL[client.source]}
              {client.zone ? ` · ${client.zone}` : ""}
            </p>
          </div>
          <Badge variant="secondary" className="shrink-0">
            {formatBudgetIn(client.budgetMin, client.budgetMax, display, rates)}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {client.phone ? (
            <a
              href={`https://wa.me/${client.phone.replace(/[^\d]/g, "")}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-foreground"
            >
              <Phone className="size-3" /> {client.phone}
            </a>
          ) : null}
          {client.email ? (
            <span className="inline-flex items-center gap-1">
              <Mail className="size-3" /> {client.email}
            </span>
          ) : null}
          {client.zone ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" /> {client.zone}
            </span>
          ) : null}
        </div>

        {client.interest ? (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {client.interest}
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-2 border-t pt-3">
          <div className="flex items-center gap-2">
            <StageSelect clientId={client.id} stage={client.stage} />
          </div>
          <span
            className={cn(
              "inline-flex items-center gap-1 text-[11px]",
              isOverdue(client.nextFollowUpAt)
                ? "text-rose-600 dark:text-rose-400"
                : "text-muted-foreground",
            )}
          >
            <CalendarClock className="size-3" />
            {client.nextFollowUpAt
              ? `Seguimiento: ${formatRelativeDay(client.nextFollowUpAt)}`
              : "Sin seguimiento"}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export function ClientMiniRow({
  client,
  display,
  rates,
}: {
  client: Client;
  display: Currency;
  rates: Rates;
}) {
  return (
    <Link
      href={`/clientes/${client.id}`}
      className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors hover:bg-secondary/50"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{client.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {SOURCE_LABEL[client.source]}
          {client.zone ? ` · ${client.zone}` : ""}
          {" · "}
          {formatBudgetIn(client.budgetMin, client.budgetMax, display, rates)}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <StageBadge stage={client.stage} />
        {client.nextFollowUpAt ? (
          <span className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:inline-flex">
            <MessageCircle className="size-3" />
            {formatRelativeDay(client.nextFollowUpAt)}
          </span>
        ) : null}
      </div>
    </Link>
  );
}
