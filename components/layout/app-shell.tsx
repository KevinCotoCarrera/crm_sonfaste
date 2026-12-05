"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarCheck,
  Columns3,
  Home,
  LayoutDashboard,
  Menu,
  Settings,
  Users,
} from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { Viewer } from "@/lib/domain/types";
import type { NotificationFeed } from "@/lib/dal/notifications";
import type { Currency } from "@/lib/currency";
import { CurrencySwitcher } from "./currency-switcher";
import { NotificationsMenu } from "./notifications-menu";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";

const NAV = [
  { href: "/dashboard", label: "Resumen", icon: LayoutDashboard },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/pipeline", label: "Pipeline", icon: Columns3 },
  { href: "/propiedades", label: "Propiedades", icon: Home },
  { href: "/agenda", label: "Agenda", icon: CalendarCheck },
  { href: "/estadisticas", label: "Estadísticas", icon: BarChart3 },
  { href: "/settings", label: "Ajustes", icon: Settings },
];

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
      {NAV.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive(pathname, item.href)
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand({ appName }: { appName: string }) {
  return (
    <div className="flex items-center gap-2.5 border-b px-4 py-4">
      <BrandMark className="size-9 shrink-0" />
      <div className="leading-tight">
        <p className="font-heading max-w-40 truncate text-sm font-semibold">
          {appName}
        </p>
        <p className="text-[11px] text-muted-foreground">CRM inmobiliario</p>
      </div>
    </div>
  );
}

export function AppShell({
  viewer,
  appName,
  currency,
  notifications,
  children,
}: {
  viewer: Viewer;
  appName: string;
  currency: Currency;
  notifications: NotificationFeed;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-svh bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r bg-sidebar lg:flex">
        <Brand appName={appName} />
        <NavLinks />
        <div className="border-t px-4 py-3">
          <p className="truncate text-xs font-medium">{viewer.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {viewer.email}
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden">
                <Menu className="size-5" />
                <span className="sr-only">Abrir menú</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex w-64 flex-col p-0">
              <SheetTitle className="sr-only">Navegación</SheetTitle>
              <Brand appName={appName} />
              <NavLinks onNavigate={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>
          <div className="flex-1" />
          <CurrencySwitcher currency={currency} />
          <NotificationsMenu
            items={notifications.items}
            count={notifications.count}
            overdueCount={notifications.overdueCount}
          />
          <ThemeToggle />
          <UserMenu viewer={viewer} />
        </header>
        <main className="min-w-0 flex-1 px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
