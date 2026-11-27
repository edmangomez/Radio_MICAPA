"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { AdActionType, AdPlacement } from "@micapa/shared";
import { FileUploadField } from "@/components/admin/FileUploadField";
import {
  apiFetch,
  ClientApiError,
  formatShortDate,
  getCachedAdminData,
  setCachedAdminData,
  toDatetimeLocalValue
} from "@/lib/admin-client";

interface AdminAdItem {
  id: string;
  sponsorName: string;
  title: string;
  imageUrl: string;
  placement: AdPlacement;
  actionType: AdActionType;
  actionValue: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  impressionsCount: number;
  clicksCount: number;
  ctr: number;
  status: "ACTIVE" | "SCHEDULED" | "EXPIRED" | "PAUSED";
}

const STATUS_BADGE: Record<AdminAdItem["status"], { label: string; className: string }> = {
  ACTIVE: { label: "Activo", className: "bg-emerald-100 text-emerald-800" },
  SCHEDULED: { label: "Programado", className: "bg-blue-100 text-blue-800" },
  EXPIRED: { label: "Expirado", className: "bg-slate-200 text-slate-700" },
  PAUSED: { label: "Pausado", className: "bg-amber-100 text-amber-900" }
};

function defaultDateRange() {
  const now = new Date();
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return {
    start: toDatetimeLocalValue(now),
    end: toDatetimeLocalValue(nextMonth)
  };
}

export function AdsManager() {
  const initialAds = getCachedAdminData<AdminAdItem[]>("/api/v1/admin/ads");
  const [ads, setAds] = useState<AdminAdItem[]>(initialAds ?? []);
  const [loading, setLoading] = useState(initialAds === null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const initialDates = defaultDateRange();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sponsorName, setSponsorName] = useState("");
  const [title, setTitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [placement, setPlacement] = useState<AdPlacement>("PLAYER_BANNER");
  const [actionType, setActionType] = useState<AdActionType>("WHATSAPP");
  const [actionValue, setActionValue] = useState("");
  const [startsAt, setStartsAt] = useState(initialDates.start);
  const [endsAt, setEndsAt] = useState(initialDates.end);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAds = useCallback(async () => {
    setError(null);
    if (getCachedAdminData("/api/v1/admin/ads") === null) {
      setLoading(true);
    }
    try {
      const res = await apiFetch<{ ads: AdminAdItem[] }>("/api/v1/admin/ads");
      setCachedAdminData("/api/v1/admin/ads", res.ads);
      setAds(res.ads);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Error cargando anuncios.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAds();
  }, [loadAds]);

  const resetForm = () => {
    const range = defaultDateRange();
    setEditingId(null);
    setSponsorName("");
    setTitle("");
    setImageUrl("");
    setPlacement("PLAYER_BANNER");
    setActionType("WHATSAPP");
    setActionValue("");
    setStartsAt(range.start);
    setEndsAt(range.end);
    setIsActive(true);
  };

  const startEdit = (ad: AdminAdItem) => {
    setError(null);
    setFeedback(null);
    setEditingId(ad.id);
    setSponsorName(ad.sponsorName);
    setTitle(ad.title);
    setImageUrl(ad.imageUrl);
    setPlacement(ad.placement);
    setActionType(ad.actionType);
    setActionValue(ad.actionValue);
    setStartsAt(toDatetimeLocalValue(ad.startsAt));
    setEndsAt(toDatetimeLocalValue(ad.endsAt));
    setIsActive(ad.isActive);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const payload = {
      sponsorName,
      title,
      imageUrl,
      placement,
      actionType,
      actionValue,
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      isActive
    };

    try {
      setSaving(true);
      if (editingId) {
        await apiFetch(`/api/v1/admin/ads/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        });
        setFeedback("Anuncio actualizado.");
      } else {
        await apiFetch("/api/v1/admin/ads", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        setFeedback("Anuncio patrocinado creado.");
      }
      resetForm();
      await loadAds();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "No se pudo guardar el anuncio.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (ad: AdminAdItem) => {
    setError(null);
    setFeedback(null);
    try {
      await apiFetch(`/api/v1/admin/ads/${ad.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !ad.isActive })
      });
      await loadAds();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "No se pudo cambiar el estado.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("¿Eliminar este anuncio y su historial de métricas?")) {
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      await apiFetch(`/api/v1/admin/ads/${id}`, { method: "DELETE" });
      if (editingId === id) {
        resetForm();
      }
      setFeedback("Anuncio eliminado.");
      await loadAds();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "No se pudo eliminar.");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-micapa-navy">Publicidad Patrocinada</h1>
        <p className="mt-1 text-sm text-slate-600">
          Administra empresas patrocinadoras, vigencia por fechas, enlaces de contacto y reportes de vistas, clics y CTR.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-micapa-navy">
            {editingId ? "Editar anuncio" : "Nuevo anuncio patrocinado"}
          </h2>
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-600 hover:underline"
            >
              Cancelar edición
            </button>
          ) : null}
        </div>

        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </div>
        ) : null}
        {feedback ? (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            {feedback}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ad-sponsor" className="block text-sm font-semibold text-micapa-navy">
              Empresa o patrocinador
            </label>
            <input
              id="ad-sponsor"
              type="text"
              required
              value={sponsorName}
              onChange={(e) => setSponsorName(e.target.value)}
              placeholder="Ej. Ferretería Comayagua"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ad-title" className="block text-sm font-semibold text-micapa-navy">
              Título o llamada a la acción
            </label>
            <input
              id="ad-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Materiales de construcción al mejor precio"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ad-placement" className="block text-sm font-semibold text-micapa-navy">
              Ubicación en la App
            </label>
            <select
              id="ad-placement"
              value={placement}
              onChange={(e) => setPlacement(e.target.value as AdPlacement)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              <option value="PLAYER_BANNER">Banner del Reproductor (rotativo cada 10s)</option>
              <option value="FEED_CARD">Tarjeta en Feed de Eventos</option>
            </select>
          </div>

          <div>
            <label htmlFor="ad-action-type" className="block text-sm font-semibold text-micapa-navy">
              Acción al tocar
            </label>
            <select
              id="ad-action-type"
              value={actionType}
              onChange={(e) => setActionType(e.target.value as AdActionType)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              <option value="WHATSAPP">Abrir WhatsApp</option>
              <option value="URL">Abrir sitio web</option>
              <option value="PHONE">Llamar por teléfono</option>
            </select>
          </div>

          <div>
            <label htmlFor="ad-action-value" className="block text-sm font-semibold text-micapa-navy">
              Número o URL destino
            </label>
            <input
              id="ad-action-value"
              type="text"
              required
              value={actionValue}
              onChange={(e) => setActionValue(e.target.value)}
              placeholder={
                actionType === "URL"
                  ? "https://empresa.com"
                  : "+50499887766"
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ad-start" className="block text-sm font-semibold text-micapa-navy">
                Inicio de vigencia
              </label>
              <input
                id="ad-start"
                type="datetime-local"
                required
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="ad-end" className="block text-sm font-semibold text-micapa-navy">
                Fin de vigencia
              </label>
              <input
                id="ad-end"
                type="datetime-local"
                required
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <FileUploadField
          id="ad-image"
          label="Banner o imagen del anuncio"
          folder="images"
          required
          value={imageUrl}
          onChange={setImageUrl}
        />

        <label className="flex items-center gap-2 text-sm font-medium text-micapa-navy cursor-pointer">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          Campaña activa
        </label>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] items-center rounded-xl bg-micapa-blue px-6 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? "Guardando..." : editingId ? "Guardar cambios" : "Crear anuncio"}
        </button>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-micapa-navy">Reportes y campañas</h2>

        {loading ? (
          <p className="mt-4 text-sm text-slate-600">Cargando campañas...</p>
        ) : ads.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">
            Aún no hay anuncios patrocinados registrados.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">Patrocinador</th>
                  <th className="py-2.5 pr-4">Vigencia</th>
                  <th className="py-2.5 pr-4">Estado</th>
                  <th className="py-2.5 pr-4 text-right">Vistas</th>
                  <th className="py-2.5 pr-4 text-right">Clics</th>
                  <th className="py-2.5 pr-4 text-right">CTR</th>
                  <th className="py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ads.map((ad) => {
                  const badge = STATUS_BADGE[ad.status];
                  return (
                    <tr key={ad.id}>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-micapa-navy">{ad.sponsorName}</p>
                        <p className="text-xs text-slate-500">
                          {ad.title} · {ad.placement === "PLAYER_BANNER" ? "Reproductor" : "Feed"}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600">
                        {formatShortDate(ad.startsAt)} al {formatShortDate(ad.endsAt)}
                      </td>
                      <td className="py-3 pr-4">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-right">{ad.impressionsCount}</td>
                      <td className="py-3 pr-4 text-right">{ad.clicksCount}</td>
                      <td className="py-3 pr-4 text-right font-semibold">{ad.ctr}%</td>
                      <td className="py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => void toggleActive(ad)}
                            className="min-h-[36px] rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-micapa-navy hover:bg-slate-50"
                          >
                            {ad.isActive ? "Pausar" : "Activar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(ad)}
                            className="min-h-[36px] rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-micapa-navy hover:bg-slate-50"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(ad.id)}
                            className="min-h-[36px] rounded-lg border border-red-200 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
