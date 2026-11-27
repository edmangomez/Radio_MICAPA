import { describe, expect, it, vi } from "vitest";
import { sendPushNotification } from "./push";

describe("sendPushNotification", () => {
  it("sends chunked notifications, prunes DeviceNotRegistered tokens and records campaign", async () => {
    const findMany = vi.fn().mockResolvedValue([
      { id: "d1", expoPushToken: "ExponentPushToken[valid-1]" },
      { id: "d2", expoPushToken: "ExponentPushToken[expired-2]" },
      { id: "d3", expoPushToken: "not-an-expo-token" },
      { id: "d4", expoPushToken: "micapa-ios:native-device-1" }
    ]);
    const deleteMany = vi.fn().mockResolvedValue({ count: 2 });
    const create = vi.fn().mockResolvedValue({ id: "push_123" });

    const chunkPushNotifications = vi.fn((msgs) => [msgs]);
    const sendPushNotificationsAsync = vi.fn().mockResolvedValue([
      { status: "ok", id: "ticket-1" },
      { status: "error", message: "expired", details: { error: "DeviceNotRegistered" } }
    ]);

    const result = await sendPushNotification(
      {
        title: "Culto Especial",
        body: "Hoy a las 7:00 PM en MICAPA",
        category: "EVENT",
        targetScreen: "event",
        targetId: "evt_1",
        sentById: "admin_1"
      },
      {
        prisma: {
          device: { findMany, deleteMany } as never,
          pushNotification: { create } as never
        },
        expo: {
          chunkPushNotifications,
          sendPushNotificationsAsync
        }
      }
    );

    expect(result).toEqual({
      notificationId: "push_123",
      sentCount: 2,
      removedTokensCount: 2
    });
    expect(deleteMany).toHaveBeenCalledWith({
      where: {
        expoPushToken: {
          in: ["not-an-expo-token", "ExponentPushToken[expired-2]"]
        }
      }
    });
    expect(create).toHaveBeenCalledWith({
      data: {
        title: "Culto Especial",
        body: "Hoy a las 7:00 PM en MICAPA",
        category: "EVENT",
        targetScreen: "event",
        targetId: "evt_1",
        sentCount: 2,
        sentById: "admin_1"
      }
    });
  });
});
