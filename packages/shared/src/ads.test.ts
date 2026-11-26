import { describe, expect, it } from "vitest";
import {
  buildAdActionUrl,
  calculateCtr,
  getAdLifecycleStatus,
  isAdCurrentlyActive,
  slugify
} from "./ads";

describe("ads & slug helpers", () => {
  it("builds prefilled WhatsApp, Phone and URL action links", () => {
    expect(buildAdActionUrl("WHATSAPP", "+504 9988-7766")).toBe(
      "https://wa.me/50499887766?text=Hola%2C%20vi%20su%20anuncio%20en%20Radio%20MICAPA"
    );
    expect(buildAdActionUrl("WHATSAPP", "https://wa.me/50499887766")).toBe(
      "https://wa.me/50499887766?text=Hola%2C+vi+su+anuncio+en+Radio+MICAPA"
    );
    expect(buildAdActionUrl("PHONE", "+504 2772-0872")).toBe("tel:+50427720872");
    expect(buildAdActionUrl("URL", "micapa.net")).toBe("https://micapa.net");
  });

  it("calculates CTR safely", () => {
    expect(calculateCtr(0, 0)).toBe(0);
    expect(calculateCtr(0, 5)).toBe(0);
    expect(calculateCtr(250, 13)).toBe(5.2);
  });

  it("evaluates ad lifecycle and active date windows", () => {
    const now = new Date("2026-11-26T12:00:00Z");
    const activeAd = {
      isActive: true,
      startsAt: "2026-11-20T00:00:00Z",
      endsAt: "2026-11-30T23:59:59Z"
    };
    expect(isAdCurrentlyActive(activeAd, now)).toBe(true);
    expect(getAdLifecycleStatus(activeAd, now)).toBe("ACTIVE");

    expect(
      getAdLifecycleStatus(
        { isActive: false, startsAt: activeAd.startsAt, endsAt: activeAd.endsAt },
        now
      )
    ).toBe("PAUSED");

    expect(
      getAdLifecycleStatus(
        { isActive: true, startsAt: "2026-12-01T00:00:00Z", endsAt: "2026-12-10T00:00:00Z" },
        now
      )
    ).toBe("SCHEDULED");

    expect(
      getAdLifecycleStatus(
        { isActive: true, startsAt: "2026-11-01T00:00:00Z", endsAt: "2026-11-10T00:00:00Z" },
        now
      )
    ).toBe("EXPIRED");
  });

  it("slugifies Spanish titles cleanly", () => {
    expect(slugify("La Oración que Transforma — Edición 2026!")).toBe(
      "la-oracion-que-transforma-edicion-2026"
    );
  });
});
