"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setDisplayCurrencyAction } from "@/app/actions/settings";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CURRENCIES,
  CURRENCY_LABEL,
  type Currency,
} from "@/lib/currency";

export function CurrencySwitcher({ currency }: { currency: Currency }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={currency}
      disabled={pending}
      onValueChange={(value) => {
        startTransition(async () => {
          const formData = new FormData();
          formData.set("currency", value);
          await setDisplayCurrencyAction(formData);
          router.refresh();
        });
      }}
    >
      <SelectTrigger
        className="h-8 w-[5.5rem] border-transparent bg-secondary/60 text-xs font-medium"
        aria-label="Moneda de visualización"
      >
        <SelectValue>{currency}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {CURRENCIES.map((code) => (
          <SelectItem key={code} value={code}>
            {code} · {CURRENCY_LABEL[code]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
