"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CONTENT_CATEGORY_STYLES, type EventType } from "@micapa/shared";
import { FileUploadField } from "@/components/admin/FileUploadField";
import {
  apiFetch,
  ClientApiError,
  formatShortDate,
  getCachedAdminData,
  setCachedAdminData,
  toDatetimeLocalValue
} from "@/lib/admin-client";

interface EventItem {
  id: string;
  title: string;
  description: string;
  type: EventType;
  dayOfWeek: string | null;
  eventDate: string | null;
  location: string | null;
  imageUrl: string | null;
  isPublished: boolean;
  createdAt: string;
}

const EVENT_TYPE_LABELS: Record<EventType, string> = {
  EVENT: "Evento",
  WEEKLY_ACTIVITY: "Actividad semanal",
  NOTICE: "Aviso"
};

function FilterTabIcon({ type }: { type: "ALL" | EventType }) {
  const props = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "h-3.5 w-3.5 shrink-0",
    "aria-hidden": true
  };
  switch (type) {
    case "ALL":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case "EVENT":
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      );
    case "WEEKLY_ACTIVITY":
      return (
        <svg {...props}>
          <polyline points="17 1 21 5 17 9" />
          <path d="M3 11V9a4 4 0 0 1 4-4h14" />
          <polyline points="7 23 3 19 7 15" />
          <path d="M21 13v2a4 4 0 0 1-4 4H3" />
        </svg>
      );
    case "NOTICE":
      return (
        <svg {...props}>
          <path d="M3 11v2a2 2 0 0 0 2 2h2l5 4V5l-5 4H5a2 2 0 0 0-2 2z" />
          <path d="M16.5 8.5a4 4 0 0 1 0 7" />
        </svg>
      );
  }
}

export function EventsManager() {
  const initialEvents = getCachedAdminData<EventItem[]>("/api/v1/admin/events");
  const [events, setEvents] = useState<EventItem[]>(initialEvents ?? []);
  const [loading, setLoading] = useState(initialEvents === null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<"ALL" | EventType>("ALL");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<EventType>("EVENT");
  const [dayOfWeek, setDayOfWeek] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [location, setLocation] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [sendPush, setSendPush] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadEvents = useCallback(async () => {
    setError(null);
    if (getCachedAdminData("/api/v1/admin/events") === null) {
      setLoading(true);
    }
    try {
      const res = await apiFetch<{ events: EventItem[] }>("/api/v1/admin/events");
      setCachedAdminData("/api/v1/admin/events", res.events);
      setEvents(res.events);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Error cargando eventos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setType("EVENT");
    setDayOfWeek("");
    setEventDate("");
    setLocation("");
    setImageUrl("");
    setIsPublished(true);
    setSendPush(false);
  };

  const startEdit = (item: EventItem) => {
    setFeedback(null);
    setError(null);
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description);
    setType(item.type);
    setDayOfWeek(item.dayOfWeek ?? "");
    setEventDate(item.eventDate ? toDatetimeLocalValue(item.eventDate) : "");
    setLocation(item.location ?? "");
    setImageUrl(item.imageUrl ?? "");
    setIsPublished(item.isPublished);
    setSendPush(false);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const payload = {
      title,
      description,
      type,
      dayOfWeek: dayOfWeek || null,
      eventDate: eventDate ? new Date(eventDate).toISOString() : null,
      location: location || null,
      imageUrl: imageUrl || null,
      isPublished,
      ...(editingId ? {} : { sendPush })
    };

    try {
      setSaving(true);
      if (editingId) {
        await apiFetch(`/api/v1/admin/events/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        });
        setFeedback("Evento actualizado correctamente.");
      } else {
        const res = await apiFetch<{ pushSentCount?: number; pushWarning?: string }>(
          "/api/v1/admin/events",
          {
            method: "POST",
            body: JSON.stringify(payload)
          }
        );
        if (res.pushWarning) {
          setFeedback(`Publicado. Aviso: ${res.pushWarning}`);
        } else if (res.pushSentCount !== undefined) {
          setFeedback(`Evento publicado y notificación enviada a ${res.pushSentCount} dispositivos.`);
        } else {
          setFeedback("Evento creado correctamente.");
        }
      }
      resetForm();
      await loadEvents();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "No se pudo guardar el evento.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("¿Seguro que deseas eliminar este registro?")) {
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      await apiFetch(`/api/v1/admin/events/${id}`, { method: "DELETE" });
      if (editingId === id) {
        resetForm();
      }
      setFeedback("Evento eliminado.");
      await loadEvents();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "No se pudo eliminar.");
    }
  };

  const filtered =
    filterType === "ALL" ? events : events.filter((evt) => evt.type === filterType);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-micapa-navy">Eventos, Actividades y Avisos</h1>
        <p className="mt-1 text-sm text-slate-600">
          Publica actividades semanales, eventos especiales y avisos visibles en la aplicación móvil.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-micapa-navy">
            {editingId ? "Editar publicación" : "Nueva publicación"}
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
            <label htmlFor="evt-title" className="block text-sm font-semibold text-micapa-navy">
              Título
            </label>
            <input
              id="evt-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Culto de Oración y Palabra"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="evt-type" className="block text-sm font-semibold text-micapa-navy">
              Tipo
            </label>
            <select
              id="evt-type"
              value={type}
              onChange={(e) => setType(e.target.value as EventType)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              <option value="EVENT">Evento</option>
              <option value="WEEKLY_ACTIVITY">Actividad semanal</option>
              <option value="NOTICE">Aviso</option>
            </select>
          </div>

          <div>
            <label htmlFor="evt-day" className="block text-sm font-semibold text-micapa-navy">
              Día de la semana (opcional)
            </label>
            <input
              id="evt-day"
              type="text"
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(e.target.value)}
              placeholder="Ej. Miércoles 7:00 PM"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="evt-date" className="block text-sm font-semibold text-micapa-navy">
              Fecha y hora (opcional)
            </label>
            <input
              id="evt-date"
              type="datetime-local"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="evt-location" className="block text-sm font-semibold text-micapa-navy">
            Lugar (opcional)
          </label>
          <input
            id="evt-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Templo Central MICAPA, Comayagua"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="evt-desc" className="block text-sm font-semibold text-micapa-navy">
            Descripción
          </label>
          <textarea
            id="evt-desc"
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detalles del evento o aviso para la congregación..."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <FileUploadField
          id="evt-image"
          label="Imagen (opcional)"
          folder="images"
          value={imageUrl}
          onChange={setImageUrl}
        />

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="flex items-center gap-2 text-sm font-medium text-micapa-navy cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Publicado (visible para oyentes)
          </label>

          {!editingId ? (
            <label className="flex items-center gap-2 text-sm font-medium text-micapa-blue cursor-pointer">
              <input
                type="checkbox"
                checked={sendPush}
                onChange={(e) => setSendPush(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Enviar notificación push al publicar
            </label>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] items-center rounded-xl bg-micapa-blue px-6 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? "Guardando..." : editingId ? "Guardar cambios" : "Publicar"}
        </button>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-micapa-navy">Publicaciones registradas</h2>
          <div className="flex flex-wrap gap-2">
            {(["ALL", "EVENT", "WEEKLY_ACTIVITY", "NOTICE"] as const).map((tab) => {
              const active = filterType === tab;
              const style = tab === "ALL" ? null : CONTENT_CATEGORY_STYLES[tab];
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterType(tab)}
                  style={
                    active && style
                      ? { backgroundColor: style.accent, borderColor: style.accent, color: "#FFFFFF" }
                      : !active && style
                        ? { borderColor: style.border, color: style.text, backgroundColor: style.bg }
                        : undefined
                  }
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition ${
                    tab === "ALL"
                      ? active
                        ? "border-micapa-navy bg-micapa-navy text-white"
                        : "border-slate-300 text-slate-700 hover:bg-slate-50"
                      : ""
                  }`}
                >
                  <FilterTabIcon type={tab} />
                  <span>{tab === "ALL" ? "Todos" : EVENT_TYPE_LABELS[tab]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-slate-600">Cargando eventos...</p>
        ) : filtered.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">
            No hay publicaciones en esta categoría. Usa el formulario superior para crear una nueva.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-200">
            {filtered.map((evt) => (
              <div
                key={evt.id}
                className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-micapa-blue">
                      {EVENT_TYPE_LABELS[evt.type]}
                    </span>
                    <span className="text-slate-500">
                      {evt.eventDate ? formatShortDate(evt.eventDate) : evt.dayOfWeek || "Sin fecha"}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        evt.isPublished
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {evt.isPublished ? "Publicado" : "Borrador"}
                    </span>
                  </div>
                  <h3 className="mt-1 font-bold text-micapa-navy">{evt.title}</h3>
                  <p className="mt-0.5 text-sm text-slate-600 line-clamp-2">
                    {evt.description}
                  </p>
                </div>

                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(evt)}
                    className="min-h-[40px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-micapa-navy hover:bg-slate-50"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(evt.id)}
                    className="min-h-[40px] rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
