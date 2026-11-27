"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CONTENT_CATEGORY_STYLES, type PushCategory, type PushTargetScreen } from "@micapa/shared";
import {
  apiFetch,
  ClientApiError,
  formatShortDate,
  getCachedAdminData,
  setCachedAdminData
} from "@/lib/admin-client";

interface PushHistoryItem {
  id: string;
  title: string;
  body: string;
  category?: PushCategory;
  targetScreen: string | null;
  targetId: string | null;
  sentCount: number;
  sentAt: string;
}

export function PushManager() {
  const initialHistory = getCachedAdminData<PushHistoryItem[]>("/api/v1/admin/push");
  const [history, setHistory] = useState<PushHistoryItem[]>(initialHistory ?? []);
  const [loading, setLoading] = useState(initialHistory === null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<PushCategory>("PUSH");
  const [targetScreen, setTargetScreen] = useState<"" | PushTargetScreen>("");
  const [targetId, setTargetId] = useState("");
  const [sending, setSending] = useState(false);

  const loadHistory = useCallback(async () => {
    setError(null);
    if (getCachedAdminData("/api/v1/admin/push") === null) {
      setLoading(true);
    }
    try {
      const res = await apiFetch<{ notifications: PushHistoryItem[] }>(
        "/api/v1/admin/push"
      );
      setCachedAdminData("/api/v1/admin/push", res.notifications);
      setHistory(res.notifications);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Error cargando historial.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    try {
      setSending(true);
      const res = await apiFetch<{
        result: { sentCount: number; removedTokensCount: number };
      }>("/api/v1/admin/push", {
        method: "POST",
        body: JSON.stringify({
          title,
          body,
          category,
          targetScreen: targetScreen || null,
          targetId: targetId || null
        })
      });

      setFeedback(
        `Notificación enviada a ${res.result.sentCount} dispositivos (${res.result.removedTokensCount} tokens expirados limpiados).`
      );
      setTitle("");
      setBody("");
      setCategory("PUSH");
      setTargetScreen("");
      setTargetId("");
      await loadHistory();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "No se pudo enviar la notificación.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-micapa-navy">Notificaciones Push</h1>
        <p className="mt-1 text-sm text-slate-600">
          Envía avisos inmediatos a todos los teléfonos iOS y Android con la app instalada.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <h2 className="text-lg font-bold text-micapa-navy">Enviar aviso manual</h2>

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

        <div>
          <label htmlFor="push-title" className="block text-sm font-semibold text-micapa-navy">
            Título del aviso
          </label>
          <input
            id="push-title"
            type="text"
            required
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Estamos en vivo en oración"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="push-body" className="block text-sm font-semibold text-micapa-navy">
            Mensaje
          </label>
          <textarea
            id="push-body"
            required
            rows={3}
            maxLength={300}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Conéctate ahora a Radio del Camino MICAPA..."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="push-category" className="block text-sm font-semibold text-micapa-navy">
              Tipo de notificación
            </label>
            <select
              id="push-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as PushCategory)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              <option value="PUSH">Notificación Push normal</option>
              <option value="EVENT">Evento</option>
              <option value="WEEKLY_ACTIVITY">Actividad semanal</option>
              <option value="NOTICE">Aviso</option>
            </select>
          </div>

          <div>
            <label htmlFor="push-screen" className="block text-sm font-semibold text-micapa-navy">
              Pantalla destino al tocar (opcional)
            </label>
            <select
              id="push-screen"
              value={targetScreen}
              onChange={(e) => setTargetScreen(e.target.value as "" | PushTargetScreen)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              <option value="">Inicio / Radio en Vivo</option>
              <option value="radio">Radio en Vivo</option>
              <option value="feed">Eventos y Avisos</option>
              <option value="event">Evento específico (requiere ID)</option>
              <option value="message">Mensaje del Pastor específico (requiere ID)</option>
            </select>
          </div>

          <div>
            <label htmlFor="push-target-id" className="block text-sm font-semibold text-micapa-navy">
              ID destino (opcional)
            </label>
            <input
              id="push-target-id"
              type="text"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              placeholder="Solo si seleccionaste evento o mensaje"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={sending}
          className="inline-flex min-h-[44px] items-center rounded-xl bg-micapa-blue px-6 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {sending ? "Enviando..." : "Enviar notificación ahora"}
        </button>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-micapa-navy">Historial reciente</h2>

        {loading ? (
          <p className="mt-4 text-sm text-slate-600">Cargando historial...</p>
        ) : history.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">
            No se han enviado notificaciones push todavía.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-200">
            {history.map((item) => {
              const style =
                CONTENT_CATEGORY_STYLES[item.category ?? "PUSH"] ??
                CONTENT_CATEGORY_STYLES.PUSH;
              return (
                <div key={item.id} className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: style.bg,
                          borderColor: style.border,
                          color: style.text
                        }}
                      >
                        {style.label}
                      </span>
                      <p className="font-semibold text-micapa-navy">{item.title}</p>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{item.body}</p>
                  </div>
                  <div className="shrink-0 text-right text-xs text-slate-500">
                    <p className="font-semibold text-micapa-navy">{item.sentCount} envíos</p>
                    <p>{formatShortDate(item.sentAt)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
