import { describe, expect, it, vi } from "vitest";

vi.mock("expo-constants", () => ({
  default: {
    expoConfig: {
      extra: {
        apiUrl: "https://api.micapa.net"
      }
    }
  }
}));

import { resolveMediaUrl } from "./env";

describe("mobile env helpers", () => {
  it("resolves internal media paths against API base URL and keeps external URLs intact", () => {
    expect(resolveMediaUrl("/api/v1/media/images/logo.png", "https://api.micapa.net/")).toBe(
      "https://api.micapa.net/api/v1/media/images/logo.png"
    );
    expect(resolveMediaUrl("https://cdn.micapa.net/audio.mp3", "https://api.micapa.net")).toBe(
      "https://cdn.micapa.net/audio.mp3"
    );
    expect(resolveMediaUrl(null)).toBeNull();
    expect(resolveMediaUrl("   ")).toBeNull();
  });
});
