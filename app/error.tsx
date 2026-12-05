"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold">
          Algo salió mal
        </h1>
        <p className="text-sm text-muted-foreground">
          No se pudo mostrar la página. Intenta de nuevo o revisa los registros
          del servidor.
        </p>
      </div>
      <Button onClick={reset}>Intentar de nuevo</Button>
    </main>
  );
}
