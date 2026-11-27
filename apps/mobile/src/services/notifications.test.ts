import { describe, expect, it } from "vitest";
import { resolveNotificationRoute } from "./notificationRoutes";

describe("resolveNotificationRoute", () => {
  it("maps event and message payloads with targetId to detail routes", () => {
    expect(
      resolveNotificationRoute({ targetScreen: "event", targetId: "evt_123" })
    ).toBe("/event/evt_123");
    expect(
      resolveNotificationRoute({ targetScreen: "message", targetId: "msg_456" })
    ).toBe("/message/msg_456");
  });

  it("maps feed and radio routes and rejects missing targetId or invalid screens", () => {
    expect(resolveNotificationRoute({ targetScreen: "feed" })).toBe("/(tabs)/feed");
    expect(resolveNotificationRoute({ targetScreen: "radio" })).toBe("/(tabs)");
    expect(resolveNotificationRoute({ targetScreen: "event" })).toBeNull();
    expect(resolveNotificationRoute({ targetScreen: "message", targetId: "   " })).toBeNull();
    expect(resolveNotificationRoute({ targetScreen: "unknown" })).toBeNull();
    expect(resolveNotificationRoute(null)).toBeNull();
  });
});
