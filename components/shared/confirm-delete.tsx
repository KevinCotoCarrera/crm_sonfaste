"use client";

import { Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

/**
 * Confirmación reutilizable para cualquier server action que reciba un
 * `FormData` con `id`. Se pasa la action desde un Server Component.
 */
export function ConfirmDelete({
  action,
  id,
  clientId,
  title,
  description,
  label = "Eliminar",
  iconOnly = false,
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  clientId?: string;
  title: string;
  description: string;
  label?: string;
  iconOnly?: boolean;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size={iconOnly ? "icon" : "sm"}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="size-4" />
          {iconOnly ? <span className="sr-only">{label}</span> : label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <form action={action}>
            <input type="hidden" name="id" value={id} />
            {clientId ? (
              <input type="hidden" name="clientId" value={clientId} />
            ) : null}
            <AlertDialogAction
              type="submit"
              className="w-full bg-destructive text-white hover:bg-destructive/90"
            >
              Sí, eliminar
            </AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
