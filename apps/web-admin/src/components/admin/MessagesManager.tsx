"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { FileUploadField } from "@/components/admin/FileUploadField";
import {
  apiFetch,
  ClientApiError,
  formatShortDate,
  getCachedAdminData,
  setCachedAdminData
} from "@/lib/admin-client";

interface MessageItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  author: string;
  body: string;
  coverImageUrl: string | null;
  audioUrl: string | null;
  videoUrl: string | null;
  isFeatured: boolean;
  isPublished: boolean;
  publishedAt: string;
}

export function MessagesManager() {
  const initialMessages = getCachedAdminData<MessageItem[]>("/api/v1/admin/messages");
  const [messages, setMessages] = useState<MessageItem[]>(initialMessages ?? []);
  const [loading, setLoading] = useState(initialMessages === null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Devocional");
  const [author, setAuthor] = useState("Pastor Principal MICAPA");
  const [body, setBody] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [sendPush, setSendPush] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadMessages = useCallback(async () => {
    setError(null);
    if (getCachedAdminData("/api/v1/admin/messages") === null) {
      setLoading(true);
    }
    try {
      const res = await apiFetch<{ messages: MessageItem[] }>("/api/v1/admin/messages");
      setCachedAdminData("/api/v1/admin/messages", res.messages);
      setMessages(res.messages);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Error cargando mensajes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setCategory("Devocional");
    setAuthor("Pastor Principal MICAPA");
    setBody("");
    setCoverImageUrl("");
    setAudioUrl("");
    setVideoUrl("");
    setIsFeatured(false);
    setIsPublished(true);
    setSendPush(false);
  };

  const startEdit = (item: MessageItem) => {
    setError(null);
    setFeedback(null);
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setAuthor(item.author);
    setBody(item.body);
    setCoverImageUrl(item.coverImageUrl ?? "");
    setAudioUrl(item.audioUrl ?? "");
    setVideoUrl(item.videoUrl ?? "");
    setIsFeatured(item.isFeatured);
    setIsPublished(item.isPublished);
    setSendPush(false);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const payload = {
      title,
      category,
      author,
      body,
      coverImageUrl: coverImageUrl || null,
      audioUrl: audioUrl || null,
      videoUrl: videoUrl || null,
      isFeatured,
      isPublished,
      ...(editingId ? {} : { sendPush })
    };

    try {
      setSaving(true);
      if (editingId) {
        await apiFetch(`/api/v1/admin/messages/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        });
        setFeedback("Mensaje actualizado correctamente.");
      } else {
        const res = await apiFetch<{ pushSentCount?: number; pushWarning?: string }>(
          "/api/v1/admin/messages",
          {
            method: "POST",
            body: JSON.stringify(payload)
          }
        );
        if (res.pushWarning) {
          setFeedback(`Mensaje publicado. Aviso: ${res.pushWarning}`);
        } else if (res.pushSentCount !== undefined) {
          setFeedback(`Mensaje publicado y notificación enviada a ${res.pushSentCount} dispositivos.`);
        } else {
          setFeedback("Mensaje publicado correctamente.");
        }
      }
      resetForm();
      await loadMessages();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "No se pudo guardar el mensaje.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("¿Eliminar este mensaje del pastor?")) {
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      await apiFetch(`/api/v1/admin/messages/${id}`, { method: "DELETE" });
      if (editingId === id) {
        resetForm();
      }
      setFeedback("Mensaje eliminado.");
      await loadMessages();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "No se pudo eliminar.");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-micapa-navy">Mensajes del Pastor</h1>
        <p className="mt-1 text-sm text-slate-600">
          Publica devocionales escritos, audios MP3 y enlaces de video para la congregación.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-micapa-navy">
            {editingId ? "Editar mensaje" : "Nuevo mensaje"}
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

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="msg-title" className="block text-sm font-semibold text-micapa-navy">
              Título
            </label>
            <input
              id="msg-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Caminando por fe en tiempos de prueba"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="msg-category" className="block text-sm font-semibold text-micapa-navy">
              Categoría
            </label>
            <input
              id="msg-category"
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Devocional, Prédica, Familia..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="msg-author" className="block text-sm font-semibold text-micapa-navy">
              Autor
            </label>
            <input
              id="msg-author"
              type="text"
              required
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="msg-video" className="block text-sm font-semibold text-micapa-navy">
              Enlace de video YouTube o Facebook (opcional)
            </label>
            <input
              id="msg-video"
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="msg-body" className="block text-sm font-semibold text-micapa-navy">
            Texto o devocional
          </label>
          <textarea
            id="msg-body"
            required
            rows={6}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Escribe el mensaje pastoral completo..."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <FileUploadField
            id="msg-cover"
            label="Imagen de portada (opcional)"
            folder="images"
            value={coverImageUrl}
            onChange={setCoverImageUrl}
          />
          <FileUploadField
            id="msg-audio"
            label="Audio MP3 / M4A (opcional)"
            folder="audio"
            value={audioUrl}
            onChange={setAudioUrl}
          />
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="flex items-center gap-2 text-sm font-medium text-micapa-navy cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Destacar al inicio
          </label>

          <label className="flex items-center gap-2 text-sm font-medium text-micapa-navy cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Publicado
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
          {saving ? "Guardando..." : editingId ? "Guardar cambios" : "Publicar mensaje"}
        </button>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-micapa-navy">Mensajes publicados</h2>

        {loading ? (
          <p className="mt-4 text-sm text-slate-600">Cargando mensajes...</p>
        ) : messages.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">
            Aún no hay mensajes del pastor registrados. Crea el primero usando el formulario superior.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-200">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-micapa-blue">{msg.category}</span>
                    <span className="text-slate-500">{formatShortDate(msg.publishedAt)}</span>
                    {msg.isFeatured ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                        Destacado
                      </span>
                    ) : null}
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        msg.isPublished
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {msg.isPublished ? "Publicado" : "Borrador"}
                    </span>
                  </div>
                  <h3 className="mt-1 font-bold text-micapa-navy">{msg.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {msg.author}
                    {msg.audioUrl ? " · Con audio MP3" : ""}
                    {msg.videoUrl ? " · Con video" : ""}
                  </p>
                </div>

                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(msg)}
                    className="min-h-[40px] rounded-lg border border-slate-300 px-3 text-xs font-semibold text-micapa-navy hover:bg-slate-50"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(msg.id)}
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
