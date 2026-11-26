"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { SessionPayload } from "@/lib/auth";
import { apiFetch } from "@/lib/admin-client";

interface NavItem {
  href: string;
  label: string;
  superAdminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Resumen" },
  { href: "/admin/events", label: "Eventos y Avisos" },
  { href: "/admin/messages", label: "Mensajes del Pastor" },
  { href: "/admin/ads", label: "Publicidad" },
  { href: "/admin/push", label: "Notificaciones Push" },
  { href: "/admin/users", label: "Usuarios", superAdminOnly: true },
  { href: "/admin/settings", label: "Configuración", superAdminOnly: true }
];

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
            className={`flex min-h-[44px] items-center rounded-xl px-3.5 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-micapa-amber ${
              isActive
                ? "bg-micapa-blue text-white"
                : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            {item.label}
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
              className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-white/20 px-3 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              Ver sitio público
            </Link>
            <button
              type="button"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
              className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-60"
            >
              {loggingOut ? "Saliendo..." : "Cerrar sesión"}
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
              className="inline-flex min-h-[44px] items-center rounded-xl border border-white/20 px-4 text-xs font-semibold text-slate-200"
            >
              Sitio público
            </Link>
            <button
              type="button"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[44px] items-center rounded-xl bg-white/15 px-4 text-xs font-semibold text-white"
            >
              Cerrar sesión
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
