"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { updateRatesAction, type RatesState } from "@/app/actions/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Rates } from "@/lib/currency";

const initialState: RatesState = {};

export function CurrencySettingsForm({ rates }: { rates: Rates }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    async (previous: RatesState, formData: FormData) => {
      const result = await updateRatesAction(previous, formData);
      if (result.success) {
        toast.success(result.success);
        router.refresh();
      }
      return result;
    },
    initialState,
  );

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state.error]);

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        El dirham de EAU (AED) es la moneda central. Escribe cuántos dirhams
        equivale una unidad de cada moneda.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="rateUsd">1 USD = … AED</Label>
          <Input
            id="rateUsd"
            name="rateUsd"
            type="number"
            step="0.0001"
            min="0"
            defaultValue={rates.usd}
            required
          />
          {state.fieldErrors?.rateUsd?.[0] ? (
            <p className="text-xs text-destructive">
              {state.fieldErrors.rateUsd[0]}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="rateEur">1 EUR = … AED</Label>
          <Input
            id="rateEur"
            name="rateEur"
            type="number"
            step="0.0001"
            min="0"
            defaultValue={rates.eur}
            required
          />
          {state.fieldErrors?.rateEur?.[0] ? (
            <p className="text-xs text-destructive">
              {state.fieldErrors.rateEur[0]}
            </p>
          ) : null}
        </div>
      </div>

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Save className="size-4" />
        )}
        Guardar tasas
      </Button>
    </form>
  );
}
