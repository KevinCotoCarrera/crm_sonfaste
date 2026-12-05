"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { runAction } from "@/lib/actions/result";
import { saveSettings } from "@/lib/dal/settings";
import {
  setDisplayCurrencySchema,
  updateRatesSchema,
} from "@/lib/validation";

export interface RatesState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: string;
}

function revalidateMoney() {
  revalidatePath("/", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/clientes");
  revalidatePath("/propiedades");
  revalidatePath("/pipeline");
  revalidatePath("/settings");
}

export async function updateRatesAction(
  _previous: RatesState,
  formData: FormData,
): Promise<RatesState> {
  const result = await runAction(async () => {
    const viewer = await requireUser();
    const parsed = updateRatesSchema.parse({
      rateUsd: formData.get("rateUsd"),
      rateEur: formData.get("rateEur"),
    });

    await saveSettings(viewer.id, {
      rates: { usd: parsed.rateUsd, eur: parsed.rateEur },
    });
    revalidateMoney();
    return undefined;
  });

  if (!result.ok) {
    return { error: result.error, fieldErrors: result.fieldErrors };
  }
  return { success: "Tasas actualizadas." };
}

export async function setDisplayCurrencyAction(
  formData: FormData,
): Promise<void> {
  const viewer = await requireUser();
  const parsed = setDisplayCurrencySchema.safeParse({
    currency: formData.get("currency"),
  });
  if (!parsed.success) return;

  await saveSettings(viewer.id, {
    displayCurrency: parsed.data.currency,
  });
  revalidateMoney();
}
