import { describe, expect, it } from "vitest";
import { CreateAdSchema, MediaUrlSchema, RegisterSchema } from "./schemas";

describe("shared Zod schemas", () => {
  it("accepts internal /api/v1/media/ paths and https URLs, rejects traversal", () => {
    expect(MediaUrlSchema.safeParse("/api/v1/media/images/banner.png").success).toBe(true);
    expect(MediaUrlSchema.safeParse("https://cdn.micapa.net/logo.png").success).toBe(true);
    expect(MediaUrlSchema.safeParse("/api/v1/media/../secret").success).toBe(false);
    expect(MediaUrlSchema.safeParse("ftp://micapa.net/file").success).toBe(false);
  });

  it("validates ad date windows so endsAt must be after startsAt", () => {
    const valid = CreateAdSchema.safeParse({
      sponsorName: "Ferretería El Camino",
      title: "Descuento del 15%",
      imageUrl: "/api/v1/media/images/promo.jpg",
      placement: "PLAYER_BANNER",
      actionType: "WHATSAPP",
      actionValue: "+50499887766",
      startsAt: "2026-11-01T00:00:00Z",
      endsAt: "2026-11-30T23:59:59Z"
    });
    expect(valid.success).toBe(true);

    const invalid = CreateAdSchema.safeParse({
      sponsorName: "Ferretería El Camino",
      title: "Descuento del 15%",
      imageUrl: "/api/v1/media/images/promo.jpg",
      placement: "PLAYER_BANNER",
      actionType: "WHATSAPP",
      actionValue: "+50499887766",
      startsAt: "2026-11-30T00:00:00Z",
      endsAt: "2026-11-01T00:00:00Z"
    });
    expect(invalid.success).toBe(false);
  });

  it("normalizes email casing on registration", () => {
    const parsed = RegisterSchema.parse({
      email: "  Oyente@Micapa.Net ",
      password: "Password123",
      name: "María López"
    });
    expect(parsed.email).toBe("oyente@micapa.net");
    expect(parsed.client).toBe("mobile");
  });
});
