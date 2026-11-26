import { z } from "zod";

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

export const StationConfigSchema = z.object({
  stationName: z.string().min(1),
  slogan: z.string().min(1),
  streamUrl: z.string().url(),
  nowPlayingUrl: z.string().url(),
  phone: z.string().nullable().optional(),
  whatsapp: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  showListenerCount: z.boolean()
});

export type StationConfig = z.infer<typeof StationConfigSchema>;
