"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function StatsPeriodSelect({
  value,
  options,
}: {
  value: string;
  options: { value: string; label: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={value || "12m"}
      disabled={pending}
      onValueChange={(next) => {
        const href =
          next === "12m" ? "/estadisticas" : `/estadisticas?mes=${next}`;
        startTransition(() => router.push(href));
      }}
    >
      <SelectTrigger
        className="h-9 w-56 bg-card"
        aria-label="Periodo de las estadísticas"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="12m">Últimos 12 meses</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
