"use client";

import { useRouter, usePathname } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PROPERTY_OPERATION_LABEL, PROPERTY_STATUS_LABEL } from "@/lib/domain/types";

export function PropertyFilters({
  initial,
}: {
  initial: { operation?: string; status?: string };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const update = (key: "operation" | "status", value: string) => {
    const params = new URLSearchParams();
    const merged = {
      operation: initial.operation,
      status: initial.status,
      [key]: value === "ALL" ? undefined : value,
    };
    for (const [entryKey, entryValue] of Object.entries(merged)) {
      if (entryValue) params.set(entryKey, entryValue);
    }
    startTransition(() => router.replace(`${pathname}?${params.toString()}`));
  };

  const hasFilters = Boolean(initial.operation || initial.status);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={initial.operation ?? "ALL"}
        onValueChange={(value) => update("operation", value)}
      >
        <SelectTrigger className="w-36">
          <SelectValue placeholder="Operación" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Todas</SelectItem>
          {Object.entries(PROPERTY_OPERATION_LABEL).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={initial.status ?? "ALL"}
        onValueChange={(value) => update("status", value)}
      >
        <SelectTrigger className="w-36">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Todos</SelectItem>
          {Object.entries(PROPERTY_STATUS_LABEL).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasFilters ? (
        <Button
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => startTransition(() => router.replace(pathname))}
        >
          Limpiar
        </Button>
      ) : null}
    </div>
  );
}
