"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { DEFAULT_STATION_CONFIG, type StationConfig } from "@micapa/shared";
import { apiFetch, ClientApiError } from "@/lib/admin-client";

export function SettingsManager() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [stationName, setStationName] = useState<string>(DEFAULT_STATION_CONFIG.stationName);
  const [slogan, setSlogan] = useState<string>(DEFAULT_STATION_CONFIG.slogan);
  const [streamUrl, setStreamUrl] = useState<string>(DEFAULT_STATION_CONFIG.streamUrl);
  const [nowPlayingUrl, setNowPlayingUrl] = useState<string>(
    DEFAULT_STATION_CONFIG.nowPlayingUrl
  );
  const [phone, setPhone] = useState<string>(DEFAULT_STATION_CONFIG.phone ?? "");
  const [whatsapp, setWhatsapp] = useState<string>(DEFAULT_STATION_CONFIG.whatsapp ?? "");
  const [address, setAddress] = useState<string>(DEFAULT_STATION_CONFIG.address ?? "");
  const [showListenerCount, setShowListenerCount] = useState<boolean>(
    DEFAULT_STATION_CONFIG.showListenerCount
  );

  const loadSettings = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ station: StationConfig }>("/api/v1/station");
      setStationName(res.station.stationName);
      setSlogan(res.station.slogan);
      setStreamUrl(res.station.streamUrl);
      setNowPlayingUrl(res.station.nowPlayingUrl);
      setPhone(res.station.phone ?? "");
      setWhatsapp(res.station.whatsapp ?? "");
      setAddress(res.station.address ?? "");
      setShowListenerCount(res.station.showListenerCount);
    } catch (err) {
      setError(
        err instanceof ClientApiError
          ? err.message
          : "No se pudo cargar la configuración de la radio."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    try {
      setSaving(true);
      await apiFetch("/api/v1/admin/station", {
        method: "PUT",
        body: JSON.stringify({
          stationName,
          slogan,
          streamUrl,
          nowPlayingUrl,
          phone: phone || null,
          whatsapp: whatsapp || null,
          address: address || null,
          showListenerCount
        })
      });
      setFeedback("Configuración de estación guardada correctamente.");
    } catch (err) {
      setError(
        err instanceof ClientApiError
          ? err.message
          : "No se pudieron guardar los cambios."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
        Cargando configuración de Radio MICAPA...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-micapa-navy">Configuración de la Estación</h1>
        <p className="mt-1 text-sm text-slate-600">
          Ajusta las URLs de AzuraCast, datos de contacto de la iglesia y visibilidad de oyentes conectados.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
      >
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
            <label htmlFor="st-name" className="block text-sm font-semibold text-micapa-navy">
              Nombre de la estación
            </label>
            <input
              id="st-name"
              type="text"
              required
              value={stationName}
              onChange={(e) => setStationName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="st-slogan" className="block text-sm font-semibold text-micapa-navy">
              Eslogan
            </label>
            <input
              id="st-slogan"
              type="text"
              required
              value={slogan}
              onChange={(e) => setSlogan(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="st-stream" className="block text-sm font-semibold text-micapa-navy">
              URL del Stream MP3 (AzuraCast)
            </label>
            <input
              id="st-stream"
              type="url"
              required
              value={streamUrl}
              onChange={(e) => setStreamUrl(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="st-nowplaying" className="block text-sm font-semibold text-micapa-navy">
              URL API NowPlaying (AzuraCast)
            </label>
            <input
              id="st-nowplaying"
              type="url"
              required
              value={nowPlayingUrl}
              onChange={(e) => setNowPlayingUrl(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="st-phone" className="block text-sm font-semibold text-micapa-navy">
              Teléfono
            </label>
            <input
              id="st-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="st-whatsapp" className="block text-sm font-semibold text-micapa-navy">
              WhatsApp de contacto
            </label>
            <input
              id="st-whatsapp"
              type="text"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="st-address" className="block text-sm font-semibold text-micapa-navy">
            Dirección de la iglesia
          </label>
          <input
            id="st-address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-sm font-medium text-micapa-navy cursor-pointer">
          <input
            type="checkbox"
            checked={showListenerCount}
            onChange={(e) => setShowListenerCount(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          Mostrar contador de oyentes conectados en vivo
        </label>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] items-center rounded-xl bg-micapa-blue px-6 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? "Guardando..." : "Guardar configuración"}
        </button>
      </form>
    </div>
  );
}
