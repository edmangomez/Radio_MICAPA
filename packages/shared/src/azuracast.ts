import { DEFAULT_STATION_CONFIG } from "./constants";

export interface ParsedNowPlaying {
  stationName: string;
  isOnline: boolean;
  isLive: boolean;
  streamerName: string | null;
  listenersCurrent: number;
  title: string;
  artist: string;
  artworkUrl: string | null;
  playlist: string | null;
  elapsed: number;
  duration: number;
}

interface RawAzuraCastPayload {
  station?: {
    name?: unknown;
  };
  listeners?: {
    current?: unknown;
  };
  live?: {
    is_live?: unknown;
    streamer_name?: unknown;
    art?: unknown;
  };
  now_playing?: {
    playlist?: unknown;
    elapsed?: unknown;
    duration?: unknown;
    song?: {
      title?: unknown;
      artist?: unknown;
      text?: unknown;
      art?: unknown;
    };
  };
  is_online?: unknown;
}

function cleanText(value: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.normalize("NFC").replace(/\s+/g, " ").trim();
}

function stripLeadingDash(value: string): string {
  return value.replace(/^-\s*/, "").trim();
}

function nonNegativeInt(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.floor(value);
}

/**
 * Normalizes AzuraCast `/api/nowplaying/*` responses into clean display metadata.
 * Handles empty `artist` fields, leading `" - "` prefixes in `song.text`, and NFD accents.
 */
export function parseAzuraCastNowPlaying(
  raw: unknown,
  fallbackStationName: string = DEFAULT_STATION_CONFIG.stationName
): ParsedNowPlaying {
  const data = (typeof raw === "object" && raw !== null ? raw : {}) as RawAzuraCastPayload;

  const stationName = cleanText(data.station?.name) || fallbackStationName;
  const isOnline = typeof data.is_online === "boolean" ? data.is_online : false;
  const isLive = typeof data.live?.is_live === "boolean" ? data.live.is_live : false;
  const streamerName = cleanText(data.live?.streamer_name) || null;
  const listenersCurrent = nonNegativeInt(data.listeners?.current);

  const song = data.now_playing?.song;
  let artist = cleanText(song?.artist);
  let title = stripLeadingDash(cleanText(song?.title));
  const rawText = stripLeadingDash(cleanText(song?.text));

  if (!artist && rawText.includes(" - ")) {
    const separatorIndex = rawText.indexOf(" - ");
    const candidateArtist = rawText.slice(0, separatorIndex).trim();
    const candidateTitle = rawText.slice(separatorIndex + 3).trim();
    if (candidateArtist && candidateTitle) {
      artist = candidateArtist;
      title = candidateTitle;
    }
  }

  if (!title) {
    title = rawText || stationName;
  }

  if (!artist) {
    artist = isLive && streamerName ? streamerName : stationName;
  }

  const songArt = cleanText(song?.art);
  const liveArt = cleanText(data.live?.art);
  const artworkUrl = (isLive && liveArt) || songArt || null;

  return {
    stationName,
    isOnline,
    isLive,
    streamerName,
    listenersCurrent,
    title,
    artist,
    artworkUrl,
    playlist: cleanText(data.now_playing?.playlist) || null,
    elapsed: nonNegativeInt(data.now_playing?.elapsed),
    duration: nonNegativeInt(data.now_playing?.duration)
  };
}
