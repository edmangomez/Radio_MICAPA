"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseAzuraCastNowPlaying, type ParsedNowPlaying } from "@micapa/shared";

interface WebRadioPlayerProps {
  stationName: string;
  slogan: string;
  streamUrl: string;
  nowPlayingUrl: string;
  showListenerCount: boolean;
}

type PlayerStatus = "idle" | "loading" | "playing" | "error";

export function WebRadioPlayer({
  stationName,
  slogan,
  streamUrl,
  nowPlayingUrl,
  showListenerCount
}: WebRadioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [status, setStatus] = useState<PlayerStatus>("idle");
  const [volume, setVolume] = useState<number>(0.85);
  const [muted, setMuted] = useState<boolean>(false);
  const [nowPlaying, setNowPlaying] = useState<ParsedNowPlaying | null>(null);

  const fetchNowPlaying = useCallback(async () => {
    try {
      const response = await fetch(nowPlayingUrl, { cache: "no-store" });
      if (!response.ok) {
        return;
      }
      const json: unknown = await response.json();
      setNowPlaying(parseAzuraCastNowPlaying(json, stationName));
    } catch {
      // Silencioso para evitar ruido si AzuraCast tarda en responder
    }
  }, [nowPlayingUrl, stationName]);

  useEffect(() => {
    void fetchNowPlaying();
    const timer = window.setInterval(() => {
      void fetchNowPlaying();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [fetchNowPlaying]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    if (status === "playing" || status === "loading") {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      setStatus("idle");
      return;
    }

    try {
      setStatus("loading");
      audio.src = streamUrl;
      audio.volume = muted ? 0 : volume;
      await audio.play();
      setStatus("playing");
    } catch {
      setStatus("error");
    }
  };

  const trackTitle = nowPlaying?.title || stationName;
  const trackArtist = nowPlaying?.artist || slogan;
  const statusLabel =
    status === "playing"
      ? "Reproduciendo en vivo"
      : status === "loading"
        ? "Conectando con la transmisión..."
        : status === "error"
          ? "No se pudo conectar al stream. Intenta nuevamente."
          : "Listo para escuchar";

  return (
    <div className="rounded-2xl border border-white/15 bg-white/5 p-6 shadow-2xl">
      <audio
        ref={audioRef}
        preload="none"
        onPlaying={() => setStatus("playing")}
        onPause={() => setStatus((prev) => (prev === "error" ? "error" : "idle"))}
        onError={() => setStatus("error")}
      />

      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#0f1d38] flex items-center justify-center">
          {nowPlaying?.artworkUrl ? (
            <img
              src={nowPlaying.artworkUrl}
              alt={`Portada de ${trackTitle}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-xl font-bold tracking-wider text-micapa-amber">
              MICAPA
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-micapa-amber/20 px-3 py-1 text-xs font-semibold text-micapa-amber">
              <span
                className={`h-2 w-2 rounded-full ${
                  nowPlaying?.isOnline ? "bg-micapa-amber" : "bg-slate-400"
                }`}
              />
              {nowPlaying?.isLive && nowPlaying.streamerName
                ? `En vivo: ${nowPlaying.streamerName}`
                : nowPlaying?.isOnline
                  ? "Señal en línea"
                  : "Radio en línea"}
            </span>

            {showListenerCount && nowPlaying?.isOnline ? (
              <span className="text-xs text-slate-300">
                {nowPlaying.listenersCurrent} oyentes conectados
              </span>
            ) : null}
          </div>

          <h2 className="mt-2 truncate text-xl font-bold text-white">
            {trackTitle}
          </h2>
          <p className="truncate text-sm text-slate-300">{trackArtist}</p>
          <p className="mt-1 text-xs text-slate-400" aria-live="polite">
            {statusLabel}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
        <button
          type="button"
          onClick={() => void togglePlayback()}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-micapa-amber px-6 py-2.5 text-sm font-bold text-micapa-navy transition hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-micapa-navy"
        >
          {status === "playing" || status === "loading"
            ? "Pausar radio"
            : "Escuchar en vivo"}
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMuted((prev) => !prev)}
            className="min-h-[44px] rounded-lg border border-white/20 px-3 text-xs font-medium text-slate-200 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-micapa-amber"
          >
            {muted || volume === 0 ? "Activar sonido" : "Silenciar"}
          </button>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="sr-only">Volumen</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const next = Number.parseFloat(e.target.value);
                setMuted(next === 0);
                setVolume(next);
              }}
              className="h-2 w-24 cursor-pointer accent-amber-500"
              aria-label="Volumen de la radio"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
