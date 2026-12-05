import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth/session";
import { getNotificationFeed } from "@/lib/dal/notifications";
import { getSettings } from "@/lib/dal/settings";

const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "Sonfaste";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const viewer = await requireUser();
  const [settings, notifications] = await Promise.all([
    getSettings(viewer.id),
    getNotificationFeed(viewer.id),
  ]);

  return (
    <AppShell
      viewer={viewer}
      appName={appName}
      currency={settings.displayCurrency}
      notifications={notifications}
    >
      {children}
    </AppShell>
  );
}
