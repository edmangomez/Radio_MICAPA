export const MICAPA_COLORS = {
  navy: "#0B1426",
  blue: "#0055A4",
  amber: "#F59E0B",
  cream: "#FDFBF7",
  white: "#FFFFFF"
} as const;

export const DEFAULT_STATION_CONFIG = {
  id: "default",
  stationName: "Radio del Camino — MICAPA",
  slogan: "Conectándote Con El Cielo",
  streamUrl: "https://hoststream.micapa.net/listen/radiomicapa/radio.mp3",
  nowPlayingUrl: "https://hoststream.micapa.net/api/nowplaying/radiomicapa",
  phone: "+504 2772-0872",
  whatsapp: "+504 2772-0872",
  address: "Comayagua, Honduras",
  showListenerCount: true
} as const;

export const DEFAULT_WHATSAPP_AD_MESSAGE = "Hola, vi su anuncio en Radio MICAPA";

export const MEDIA_LIMITS = {
  maxImageBytes: 5 * 1024 * 1024,
  maxAudioBytes: 50 * 1024 * 1024,
  allowedImageMimes: ["image/jpeg", "image/png", "image/webp"] as const,
  allowedAudioMimes: [
    "audio/mpeg",
    "audio/mp3",
    "audio/mp4",
    "audio/x-m4a"
  ] as const
} as const;
