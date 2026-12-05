import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { BrandMark } from "@/components/brand/brand-mark";
import { getViewer } from "@/lib/auth/session";

const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "Sonfaste";

export const metadata = { title: "Entrar" };

export default async function LoginPage() {
  const viewer = await getViewer();
  if (viewer) redirect("/dashboard");

  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background px-4 py-10">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-brand-soft/70 to-transparent" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandMark className="mb-4 size-14" />
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            {appName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tus clientes, propiedades y seguimientos en un solo lugar.
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <LoginForm />
        </div>

        <p className="mt-6 text-center text-[11px] text-muted-foreground">
          Espacio privado. Las cuentas las crea la administradora.
        </p>
      </div>
    </main>
  );
}
