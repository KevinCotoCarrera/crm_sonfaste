"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SOURCE_LABEL, STAGES } from "@/lib/domain/types";

export function ClientFilters({
  initial,
}: {
  initial: { q?: string; stage?: string; source?: string };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(initial.q ?? "");

  const update = (next: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const merged = { q, stage: initial.stage, source: initial.source, ...next };
    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value);
    }
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`);
    });
  };

  // Búsqueda con retardo corto para no navegar en cada tecla.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (q !== (initial.q ?? "")) update({ q });
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Buscar por nombre, teléfono, zona…"
          className="pl-9"
        />
      </div>

      <Select
        value={initial.stage ?? "ALL"}
        onValueChange={(value) =>
          update({ stage: value === "ALL" ? undefined : value })
        }
      >
        <SelectTrigger className="sm:w-40">
          <SelectValue placeholder="Etapa" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Todas las etapas</SelectItem>
          {STAGES.map((stage) => (
            <SelectItem key={stage.value} value={stage.value}>
              {stage.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={initial.source ?? "ALL"}
        onValueChange={(value) =>
          update({ source: value === "ALL" ? undefined : value })
        }
      >
        <SelectTrigger className="sm:w-40">
          <SelectValue placeholder="Origen" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">Todo origen</SelectItem>
          {Object.entries(SOURCE_LABEL).map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {(initial.q || initial.stage || initial.source) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setQ("");
            startTransition(() => router.replace(pathname));
          }}
          disabled={pending}
        >
          <X className="size-4" /> Limpiar
        </Button>
      )}
    </div>
  );
}
