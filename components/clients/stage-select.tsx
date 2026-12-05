"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateClientStageAction } from "@/app/actions/clients";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { ClientStage } from "@/lib/domain/types";
import { STAGES } from "@/lib/domain/types";

export function StageSelect({
  clientId,
  stage,
  className,
}: {
  clientId: string;
  stage: ClientStage;
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className={cn("relative", className)}>
      <form id={`stage-${clientId}`} action={updateClientStageAction}>
        <input type="hidden" name="id" value={clientId} />
        <Select
          name="stage"
          defaultValue={stage}
          disabled={pending}
          onValueChange={(value) => {
            startTransition(async () => {
              const formData = new FormData();
              formData.set("id", clientId);
              formData.set("stage", value);
              await updateClientStageAction(formData);
              toast.success("Etapa actualizada");
              router.refresh();
            });
          }}
        >
          <SelectTrigger
            size="sm"
            className="h-8 w-full border-transparent bg-secondary/60 text-xs font-medium"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STAGES.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </form>
      {pending ? (
        <Loader2 className="pointer-events-none absolute top-1.5 right-8 size-4 animate-spin text-muted-foreground" />
      ) : null}
    </div>
  );
}
