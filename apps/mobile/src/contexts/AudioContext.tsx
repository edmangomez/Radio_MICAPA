import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode
} from "react";
import { AppState, type AppStateStatus } from "react-native";
import {
  DEFAULT_STATION_CONFIG,
  parseAzuraCastNowPlaying,
  type ParsedNowPlaying,
  type StationConfig
} from "@micapa/shared";
import {
  State,
  usePlaybackState,
  useProgress
} from "react-native-track-player";
import { resolveMediaUrl } from "../config/env";
import {
  fetchStationSettings,
  type PastorMessageItem
} from "../services/api";
import {
  loadAndPlayLiveRadio,
  loadAndPlayMessageAudio,
  pausePlayback,
  resumePlayback,
  seekPlayback,
  setPlayerVolume,
  stopPlayback,
  updateLiveTrackMetadata
} from "../services/audioController";

export type AudioMode = "idle" | "live" | "message";

interface AudioContextValue {
  station: StationConfig;
  nowPlaying: ParsedNowPlaying | null;
  mode: AudioMode;
  activeMessage: PastorMessageItem | null;
  isPlaying: boolean;
  isBuffering: boolean;
  volume: number;
  position: number;
  duration: number;
  error: string | null;
  toggleLiveRadio: () => Promise<void>;
  restartLiveRadio: () => Promise<void>;
  playMessageAudio: (message: PastorMessageItem) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  stopAll: () => Promise<void>;
  setVolumeLevel: (nextVolume: number) => Promise<void>;
  seekTo: (seconds: number) => Promise<void>;
  refreshStationAndMetadata: () => Promise<void>;
}

const AudioContext = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const [station, setStation] = useState<StationConfig>({
    ...DEFAULT_STATION_CONFIG
  });
  const [nowPlaying, setNowPlaying] = useState<ParsedNowPlaying | null>(null);
  const [mode, setMode] = useState<AudioMode>("idle");
  const modeRef = useRef<AudioMode>("idle");
  modeRef.current = mode;
  const [activeMessage, setActiveMessage] = useState<PastorMessageItem | null>(null);
  const [volume, setVolume] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);
  const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);

  const playback = usePlaybackState();
  const progress = useProgress(500);

  const isPlaying = playback.state === State.Playing;
  const isBuffering =
    playback.state === State.Buffering || playback.state === State.Loading;

  const fetchNowPlayingMetadata = useCallback(
    async (stationData: StationConfig) => {
      try {
        const response = await fetch(stationData.nowPlayingUrl, {
          headers: { "Cache-Control": "no-cache" }
        });
        if (!response.ok) {
          return;
        }
        const raw: unknown = await response.json();
        const parsed = parseAzuraCastNowPlaying(raw, stationData.stationName);
        setNowPlaying(parsed);
        if (modeRef.current === "live") {
          await updateLiveTrackMetadata({
            title: parsed.title,
            artist: parsed.artist,
            artwork: parsed.artworkUrl
          });
        }
      } catch {
        // Ignorar errores transitorios de red en polling
      }
    },
    []
  );

  const refreshStationAndMetadata = useCallback(async () => {
    let currentStation = station;
    try {
      const fetched = await fetchStationSettings();
      currentStation = fetched;
      setStation(fetched);
    } catch {
      // Mantener configuracion por defecto si el backend aun no responde
    }
    await fetchNowPlayingMetadata(currentStation);
  }, [fetchNowPlayingMetadata, station]);

  useEffect(() => {
    let active = true;
    (async () => {
      let currentStation: StationConfig = { ...DEFAULT_STATION_CONFIG };
      try {
        const fetched = await fetchStationSettings();
        if (!active) return;
        currentStation = fetched;
        setStation(fetched);
      } catch {
        // Mantener configuracion por defecto si el backend aun no responde
      }
      if (active) {
        await fetchNowPlayingMetadata(currentStation);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchNowPlayingMetadata]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState) => {
      setAppState(nextState);
      if (nextState === "active") {
        void fetchNowPlayingMetadata(station);
      }
    });
    return () => sub.remove();
  }, [fetchNowPlayingMetadata, station]);

  useEffect(() => {
    if (appState !== "active" && mode !== "live") {
      return;
    }
    const interval = setInterval(() => {
      void fetchNowPlayingMetadata(station);
    }, 15000);
    return () => clearInterval(interval);
  }, [appState, mode, fetchNowPlayingMetadata, station]);

  const toggleLiveRadio = useCallback(async () => {
    setError(null);
    try {
      if (mode === "live") {
        if (isPlaying || isBuffering) {
          await pausePlayback();
        } else {
          await resumePlayback();
        }
        return;
      }

      setActiveMessage(null);
      setMode("live");
      await loadAndPlayLiveRadio(station.streamUrl, {
        title: nowPlaying?.title || station.stationName,
        artist: nowPlaying?.artist || station.slogan,
        artwork: nowPlaying?.artworkUrl
      });
      await setPlayerVolume(volume);
    } catch {
      setError("No se pudo iniciar la transmisión en vivo. Verifica tu conexión.");
    }
  }, [isBuffering, isPlaying, mode, nowPlaying, station, volume]);

  const restartLiveRadio = useCallback(async () => {
    setError(null);
    try {
      await stopPlayback();
      setActiveMessage(null);
      setMode("live");
      await loadAndPlayLiveRadio(station.streamUrl, {
        title: nowPlaying?.title || station.stationName,
        artist: nowPlaying?.artist || station.slogan,
        artwork: nowPlaying?.artworkUrl
      });
      await setPlayerVolume(volume);
    } catch {
      setError("No se pudo reiniciar la transmisión en vivo. Verifica tu conexión.");
    }
  }, [nowPlaying, station, volume]);

  const playMessageAudio = useCallback(
    async (message: PastorMessageItem) => {
      setError(null);
      const resolvedAudio = resolveMediaUrl(message.audioUrl);
      if (!resolvedAudio) {
        setError("Este mensaje no tiene un audio disponible.");
        return;
      }

      try {
        if (mode === "message" && activeMessage?.id === message.id) {
          if (isPlaying || isBuffering) {
            await pausePlayback();
          } else {
            await resumePlayback();
          }
          return;
        }

        // Pausa/reemplaza automaticamente la radio en vivo al reproducir un mensaje
        setActiveMessage(message);
        setMode("message");
        await loadAndPlayMessageAudio(resolvedAudio, {
          id: message.id,
          title: message.title,
          artist: message.author,
          artwork: resolveMediaUrl(message.coverImageUrl)
        });
        await setPlayerVolume(volume);
      } catch {
        setError("No se pudo reproducir el audio del mensaje.");
      }
    },
    [activeMessage?.id, isBuffering, isPlaying, mode, volume]
  );

  const togglePlayPause = useCallback(async () => {
    if (mode === "idle") {
      await toggleLiveRadio();
      return;
    }
    if (isPlaying || isBuffering) {
      await pausePlayback();
    } else {
      await resumePlayback();
    }
  }, [isBuffering, isPlaying, mode, toggleLiveRadio]);

  const stopAll = useCallback(async () => {
    await stopPlayback();
    setMode("idle");
    setActiveMessage(null);
  }, []);

  const setVolumeLevel = useCallback(async (nextVolume: number) => {
    const clamped = Math.max(0, Math.min(1, nextVolume));
    setVolume(clamped);
    await setPlayerVolume(clamped);
  }, []);

  const seekTo = useCallback(async (seconds: number) => {
    await seekPlayback(seconds);
  }, []);

  return (
    <AudioContext.Provider
      value={{
        station,
        nowPlaying,
        mode,
        activeMessage,
        isPlaying,
        isBuffering,
        volume,
        position: progress.position,
        duration: progress.duration,
        error,
        toggleLiveRadio,
        restartLiveRadio,
        playMessageAudio,
        togglePlayPause,
        stopAll,
        setVolumeLevel,
        seekTo,
        refreshStationAndMetadata
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error("useAudio debe usarse dentro de AudioProvider");
  }
  return ctx;
}
