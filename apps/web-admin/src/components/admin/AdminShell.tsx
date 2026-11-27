"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { SessionPayload } from "@/lib/auth";
import { apiFetch } from "@/lib/admin-client";

type NavIconName =
  | "dashboard"
  | "events"
  | "messages"
  | "ads"
  | "push"
  | "users"
  | "settings";

interface NavItem {
  href: string;
  label: string;
  icon: NavIconName;
  superAdminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Resumen", icon: "dashboard" },
  { href: "/admin/events", label: "Eventos y Avisos", icon: "events" },
  { href: "/admin/messages", label: "Mensajes del Pastor", icon: "messages" },
  { href: "/admin/ads", label: "Publicidad", icon: "ads" },
  { href: "/admin/push", label: "Notificaciones Push", icon: "push" },
  { href: "/admin/users", label: "Usuarios", icon: "users", superAdminOnly: true },
  { href: "/admin/settings", label: "Configuración", icon: "settings", superAdminOnly: true }
];

function NavIcon({ name, className = "h-[18px] w-[18px]" }: { name: NavIconName; className?: string }) {
  const props = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "events":
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      );
    case "messages":
      return (
        <svg {...props}>
          <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4.5A2.5 2.5 0 0 0 2 19.5V5.5z" />
          <path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h5.5a2.5 2.5 0 0 1 2.5 2.5V5.5z" />
        </svg>
      );
    case "ads":
      return (
        <svg {...props}>
          <path d="M3 11v2a2 2 0 0 0 2 2h2l5 4V5l-5 4H5a2 2 0 0 0-2 2z" />
          <path d="M16.5 8.5a4 4 0 0 1 0 7" />
          <path d="M19.5 6a7.5 7.5 0 0 1 0 12" />
        </svg>
      );
    case "push":
      return (
        <svg {...props}>
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case "users":
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "settings":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
  }
}

export function AdminShell({
  session,
  children
}: {
  session: SessionPayload;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.superAdminOnly || session.role === "SUPER_ADMIN"
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await apiFetch("/api/v1/auth/logout", { method: "POST" });
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  };

  const renderNav = (onNavigate?: () => void) => (
    <nav className="mt-6 space-y-1" aria-label="Navegación administrativa">
      {visibleItems.map((item) => {
        const isActive =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`group flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-micapa-amber ${
              isActive
                ? "bg-micapa-blue text-white"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <NavIcon
              name={item.icon}
              className={`h-[18px] w-[18px] shrink-0 transition ${
                isActive ? "text-white" : "text-slate-400 group-hover:text-white"
              }`}
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-micapa-cream text-micapa-navy lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-micapa-navy p-5 text-white lg:flex">
        <div>
          <Link href="/admin" className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-micapa-amber">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-micapa-amber text-sm font-bold text-micapa-navy">
              M
            </span>
            <div>
              <span className="block text-sm font-bold">Radio MICAPA</span>
              <span className="block text-xs text-slate-400">Administración</span>
            </div>
          </Link>

          {renderNav()}
        </div>

        <div className="border-t border-white/10 pt-4">
          <p className="truncate text-sm font-semibold text-white">{session.name}</p>
          <p className="text-xs text-slate-400">
            {session.role === "SUPER_ADMIN" ? "Super Administrador" : "Editor"}
          </p>

          <div className="mt-4 space-y-2">
            <Link
              href="/"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/20 px-3 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
              </svg>
              <span>Ver sitio público</span>
            </Link>
            <button
              type="button"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-60"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>{loggingOut ? "Saliendo..." : "Cerrar sesión"}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="flex items-center justify-between bg-micapa-navy px-4 py-3 text-white lg:hidden">
        <Link href="/admin" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-micapa-amber text-xs font-bold text-micapa-navy">
            M
          </span>
          <span className="text-sm font-bold">Panel MICAPA</span>
        </Link>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Abrir menú administrativo"
          className="inline-flex min-h-[44px] items-center rounded-lg border border-white/20 px-3 text-xs font-semibold text-white"
        >
          {menuOpen ? "Cerrar" : "Menú"}
        </button>
      </div>

      {/* Mobile Drawer */}
      {menuOpen ? (
        <div className="bg-micapa-navy px-4 pb-5 text-white lg:hidden">
          {renderNav(() => setMenuOpen(false))}
          <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-4">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/20 px-4 text-xs font-semibold text-slate-200"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
              </svg>
              <span>Sitio público</span>
            </Link>
            <button
              type="button"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/15 px-4 text-xs font-semibold text-white"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      ) : null}

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
