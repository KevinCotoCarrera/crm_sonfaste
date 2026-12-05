"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updatePropertyStatusAction } from "@/app/actions/properties";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Property } from "@/lib/domain/types";
import { PROPERTY_STATUS_LABEL } from "@/lib/domain/types";

export function PropertyStatusSelect({
  propertyId,
  status,
}: {
  propertyId: string;
  status: Property["status"];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Select
      value={status}
      disabled={pending}
      onValueChange={(value) => {
        startTransition(async () => {
          const formData = new FormData();
          formData.set("id", propertyId);
          formData.set("status", value);
          await updatePropertyStatusAction(formData);
          toast.success("Estado actualizado");
          router.refresh();
        });
      }}
    >
      <SelectTrigger
        size="sm"
        className="h-8 w-36 border-transparent bg-secondary/60 text-xs font-medium"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(PROPERTY_STATUS_LABEL).map(([value, label]) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
