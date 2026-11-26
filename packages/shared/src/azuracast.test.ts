import { describe, expect, it } from "vitest";
import { parseAzuraCastNowPlaying } from "./azuracast";

describe("parseAzuraCastNowPlaying", () => {
  it("normalizes hoststream.micapa.net payload with empty artist, leading dash and NFD accents", () => {
    const raw = {
      station: { name: "Radio MICAPA" },
      listeners: { current: 14 },
      live: { is_live: false, streamer_name: "", art: null },
      now_playing: {
        playlist: "NOVIEMBRE",
        elapsed: 472,
        duration: 858,
        song: {
          art: "https://hoststream.micapa.net/api/station/radiomicapa/art/8d2e648d",
          text: " - hillsong united  aqui\u0301  estoy",
          artist: "",
          title: "hillsong united  aqui\u0301  estoy"
        }
      },
      is_online: true
    };

    const parsed = parseAzuraCastNowPlaying(raw);
    expect(parsed.stationName).toBe("Radio MICAPA");
    expect(parsed.isOnline).toBe(true);
    expect(parsed.isLive).toBe(false);
    expect(parsed.listenersCurrent).toBe(14);
    expect(parsed.title).toBe("hillsong united aquí estoy");
    expect(parsed.artist).toBe("Radio MICAPA");
    expect(parsed.artworkUrl).toBe(
      "https://hoststream.micapa.net/api/station/radiomicapa/art/8d2e648d"
    );
    expect(parsed.elapsed).toBe(472);
    expect(parsed.duration).toBe(858);
  });

  it("extracts artist and title from combined song.text when artist is empty", () => {
    const parsed = parseAzuraCastNowPlaying({
      is_online: true,
      now_playing: {
        song: {
          artist: "",
          title: "",
          text: "Alvaro Lo\u0301pez Resqband - Jerico\u0301"
        }
      }
    });

    expect(parsed.artist).toBe("Alvaro López Resqband");
    expect(parsed.title).toBe("Jericó");
  });

  it("uses live streamer name as artist when broadcasting live", () => {
    const parsed = parseAzuraCastNowPlaying({
      station: { name: "Radio MICAPA" },
      is_online: true,
      live: {
        is_live: true,
        streamer_name: "Pastor Carlos",
        art: "https://hoststream.micapa.net/live.jpg"
      },
      now_playing: {
        song: {
          artist: "",
          title: "Culto Dominical"
        }
      }
    });

    expect(parsed.isLive).toBe(true);
    expect(parsed.artist).toBe("Pastor Carlos");
    expect(parsed.title).toBe("Culto Dominical");
    expect(parsed.artworkUrl).toBe("https://hoststream.micapa.net/live.jpg");
  });

  it("handles malformed or empty payloads gracefully", () => {
    const parsed = parseAzuraCastNowPlaying(null);
    expect(parsed.isOnline).toBe(false);
    expect(parsed.stationName).toBe("Radio del Camino — MICAPA");
    expect(parsed.title).toBe("Radio del Camino — MICAPA");
    expect(parsed.artist).toBe("Radio del Camino — MICAPA");
    expect(parsed.listenersCurrent).toBe(0);
  });
});
