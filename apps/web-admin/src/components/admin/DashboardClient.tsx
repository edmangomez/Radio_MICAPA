"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Role } from "@micapa/shared";
import {
  apiFetch,
  ClientApiError,
  getCachedAdminData,
  setCachedAdminData
} from "@/lib/admin-client";

interface StatsResponse {
  stats: {
    devices: {
      total: number;
      ios: number;
      android: number;
      active7d: number;
      active30d: number;
    };
    listenersCount: number;
    eventsCount: number;
    messagesCount: number;
    ads: {
      total: number;
      active: number;
      totalImpressions: number;
      totalClicks: number;
      overallCtr: number;
      breakdown: Array<{
        id: string;
        sponsorName: string;
        title: string;
        placement: string;
        status: string;
        impressionsCount: number;
        clicksCount: number;
        ctr: number;
      }>;
    };
  };
}

interface EditorAdItem {
  id: string;
  sponsorName: string;
  title: string;
  placement: string;
  status: string;
  impressionsCount: number;
  clicksCount: number;
  ctr: number;
}

export function DashboardClient({ role }: { role: Role }) {
  const initialSuper =
    role === "SUPER_ADMIN"
      ? getCachedAdminData<StatsResponse["stats"]>("stats:super")
      : null;
  const initialEditor =
    role !== "SUPER_ADMIN"
      ? getCachedAdminData<{
          eventsCount: number;
          messagesCount: number;
          ads: EditorAdItem[];
        }>("stats:editor")
      : null;

  const [loading, setLoading] = useState(!initialSuper && !initialEditor);
  const [error, setError] = useState<string | null>(null);
  const [superStats, setSuperStats] = useState<StatsResponse["stats"] | null>(initialSuper);
  const [editorSummary, setEditorSummary] = useState<{
    eventsCount: number;
    messagesCount: number;
    ads: EditorAdItem[];
  } | null>(initialEditor);

  const loadData = useCallback(async () => {
    setError(null);
    const hasCached =
      role === "SUPER_ADMIN"
        ? getCachedAdminData("stats:super") !== null
        : getCachedAdminData("stats:editor") !== null;
    if (!hasCached) {
      setLoading(true);
    }
    try {
      if (role === "SUPER_ADMIN") {
        const res = await apiFetch<StatsResponse>("/api/v1/admin/stats");
        setCachedAdminData("stats:super", res.stats);
        setSuperStats(res.stats);
      } else {
        const [eventsRes, messagesRes, adsRes] = await Promise.all([
          apiFetch<{ events: Array<{ id: string }> }>("/api/v1/admin/events"),
          apiFetch<{ messages: Array<{ id: string }> }>("/api/v1/admin/messages"),
          apiFetch<{ ads: EditorAdItem[] }>("/api/v1/admin/ads")
        ]);
        const summary = {
          eventsCount: eventsRes.events.length,
          messagesCount: messagesRes.messages.length,
          ads: adsRes.ads
        };
        setCachedAdminData("stats:editor", summary);
        setEditorSummary(summary);
      }
    } catch (err) {
      setError(
        err instanceof ClientApiError
          ? err.message
          : "No se pudieron cargar las métricas del panel."
      );
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
        Cargando resumen del sistema...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        <p className="font-semibold">{error}</p>
        <button
          type="button"
          onClick={() => void loadData()}
          className="mt-3 inline-flex min-h-[44px] items-center rounded-xl bg-red-700 px-4 text-xs font-bold text-white"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const adsList = superStats ? superStats.ads.breakdown : editorSummary?.ads ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-micapa-navy">Resumen General</h1>
          <p className="mt-1 text-sm text-slate-600">
            Estado operativo de Radio MICAPA, contenido publicado y patrocinadores.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/events"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-micapa-blue px-4 text-xs font-bold text-white hover:bg-blue-700"
          >
            Nuevo evento o aviso
          </Link>
          <Link
            href="/admin/push"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-micapa-navy hover:bg-slate-50"
          >
            Enviar push
          </Link>
        </div>
      </div>

      {superStats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Dispositivos activos (30 días)
            </p>
            <p className="mt-2 text-3xl font-bold text-micapa-navy">
              {superStats.devices.active30d}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              iOS: {superStats.devices.ios} · Android: {superStats.devices.android} · Total: {superStats.devices.total}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Oyentes registrados
            </p>
            <p className="mt-2 text-3xl font-bold text-micapa-navy">
              {superStats.listenersCount}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Cuentas opcionales activas
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Anuncios vigentes
            </p>
            <p className="mt-2 text-3xl font-bold text-micapa-navy">
              {superStats.ads.active}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              De {superStats.ads.total} campañas registradas
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Impresiones y CTR
            </p>
            <p className="mt-2 text-3xl font-bold text-micapa-navy">
              {superStats.ads.overallCtr}%
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {superStats.ads.totalImpressions} vistas · {superStats.ads.totalClicks} clics
            </p>
          </div>
        </div>
      ) : editorSummary ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Eventos y avisos
            </p>
            <p className="mt-2 text-3xl font-bold text-micapa-navy">
              {editorSummary.eventsCount}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Mensajes del Pastor
            </p>
            <p className="mt-2 text-3xl font-bold text-micapa-navy">
              {editorSummary.messagesCount}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Campañas publicitarias
            </p>
            <p className="mt-2 text-3xl font-bold text-micapa-navy">
              {editorSummary.ads.length}
            </p>
          </div>
        </div>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-micapa-navy">
            Rendimiento por patrocinador
          </h2>
          <Link
            href="/admin/ads"
            className="text-xs font-semibold text-micapa-blue hover:underline"
          >
            Administrar anuncios
          </Link>
        </div>

        {adsList.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">
            No hay anuncios registrados todavía. Crea el primero desde la sección de Publicidad para medir vistas y clics.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">Patrocinador</th>
                  <th className="py-2.5 pr-4">Ubicación</th>
                  <th className="py-2.5 pr-4">Estado</th>
                  <th className="py-2.5 pr-4 text-right">Vistas</th>
                  <th className="py-2.5 pr-4 text-right">Clics</th>
                  <th className="py-2.5 text-right">CTR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adsList.map((ad) => (
                  <tr key={ad.id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-micapa-navy">{ad.sponsorName}</p>
                      <p className="text-xs text-slate-500">{ad.title}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {ad.placement === "PLAYER_BANNER" ? "Banner reproductor" : "Tarjeta feed"}
                    </td>
                    <td className="py-3 pr-4 text-xs font-semibold">{ad.status}</td>
                    <td className="py-3 pr-4 text-right">{ad.impressionsCount}</td>
                    <td className="py-3 pr-4 text-right">{ad.clicksCount}</td>
                    <td className="py-3 text-right font-semibold">{ad.ctr}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
