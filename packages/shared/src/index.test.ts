import { describe, expect, it } from "vitest";
import {
  DEFAULT_STATION_CONFIG,
  DEFAULT_WHATSAPP_AD_MESSAGE,
  MICAPA_COLORS,
  StationConfigSchema
} from "./index";

describe("@micapa/shared phase 1 constants", () => {
  it("exposes valid MICAPA brand palette", () => {
    expect(MICAPA_COLORS).toEqual({
      navy: "#0B1426",
      blue: "#0055A4",
      amber: "#F59E0B",
      cream: "#FDFBF7",
      white: "#FFFFFF"
    });
  });

  it("validates default AzuraCast station configuration", () => {
    const parsed = StationConfigSchema.parse(DEFAULT_STATION_CONFIG);
    expect(parsed.streamUrl).toBe("https://hoststream.micapa.net/listen/radiomicapa/radio.mp3");
    expect(parsed.nowPlayingUrl).toBe("https://hoststream.micapa.net/api/nowplaying/radiomicapa");
    expect(parsed.showListenerCount).toBe(true);
    expect(DEFAULT_WHATSAPP_AD_MESSAGE).toBe("Hola, vi su anuncio en Radio MICAPA");
  });
});
