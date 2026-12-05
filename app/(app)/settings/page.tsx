import { ChangePasswordForm } from "@/components/settings/change-password-form";
import { CurrencySettingsForm } from "@/components/settings/currency-settings-form";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { getSettings } from "@/lib/dal/settings";

export const metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const viewer = await requireUser();
  const settings = await getSettings(viewer.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ajustes"
        description="Tu cuenta y tu seguridad."
      />

      <Card>
        <CardHeader>
          <CardTitle>Perfil</CardTitle>
          <CardDescription>Sesión iniciada con una cuenta privada.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Nombre</span>
            <span className="font-medium">{viewer.name}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Correo</span>
            <span className="font-medium">{viewer.email}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Rol</span>
            <Badge variant={viewer.role === "ADMIN" ? "default" : "secondary"}>
              {viewer.role === "ADMIN" ? "Administradora" : "Miembro"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Monedas</CardTitle>
          <CardDescription>
            Moneda mostrada ahora: <strong>{settings.displayCurrency}</strong>.
            Cámbiala con el selector del encabezado. El dirham de EAU (AED) es la base.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CurrencySettingsForm rates={settings.rates} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cambiar contraseña</CardTitle>
          <CardDescription>
            Al cambiarla se cierran las demás sesiones.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>
    </div>
  );
}
