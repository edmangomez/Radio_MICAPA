import { Expo, type ExpoPushMessage, type ExpoPushTicket } from "expo-server-sdk";
import { CONTENT_CATEGORY_STYLES, type PushCategory } from "@micapa/shared";
import { prisma as defaultPrisma } from "./prisma";

export interface SendPushInput {
  title: string;
  body: string;
  category?: PushCategory;
  targetScreen?: string | null;
  targetId?: string | null;
  sentById?: string | null;
}

export interface SendPushResult {
  notificationId: string;
  sentCount: number;
  removedTokensCount: number;
}

interface PushDeps {
  prisma?: {
    device: {
      findMany: typeof defaultPrisma.device.findMany;
      deleteMany: typeof defaultPrisma.device.deleteMany;
    };
    pushNotification: {
      create: typeof defaultPrisma.pushNotification.create;
    };
  };
  expo?: {
    chunkPushNotifications: (messages: ExpoPushMessage[]) => ExpoPushMessage[][];
    sendPushNotificationsAsync: (chunk: ExpoPushMessage[]) => Promise<ExpoPushTicket[]>;
  };
}

/**
 * Broadcasts a push notification to all registered Expo devices, pruning invalid tokens.
 */
export async function sendPushNotification(
  input: SendPushInput,
  deps: PushDeps = {}
): Promise<SendPushResult> {
  const db = deps.prisma ?? defaultPrisma;
  const expo = deps.expo ?? new Expo();
  const category: PushCategory = input.category ?? "PUSH";

  const devices = await db.device.findMany({
    select: { id: true, expoPushToken: true }
  });

  const validMessages: ExpoPushMessage[] = [];
  const invalidTokens: string[] = [];
  let nativeSentCount = 0;

  for (const device of devices) {
    if (device.expoPushToken.startsWith("micapa-ios:")) {
      // Native iOS clients built with xtool poll /api/v1/notifications/recent for local banners.
      nativeSentCount += 1;
      continue;
    }
    if (!Expo.isExpoPushToken(device.expoPushToken)) {
      invalidTokens.push(device.expoPushToken);
      continue;
    }
    validMessages.push({
      to: device.expoPushToken,
      sound: "default",
      title: input.title,
      subtitle: CONTENT_CATEGORY_STYLES[category].label,
      body: input.body,
      data: {
        category,
        ...(input.targetScreen ? { targetScreen: input.targetScreen } : {}),
        ...(input.targetId ? { targetId: input.targetId } : {})
      }
    });
  }

  let sentCount = nativeSentCount;
  const chunks = expo.chunkPushNotifications(validMessages);

  for (const chunk of chunks) {
    const tickets = await expo.sendPushNotificationsAsync(chunk);
    tickets.forEach((ticket, index) => {
      if (ticket.status === "ok") {
        sentCount += 1;
        return;
      }
      if (ticket.details?.error === "DeviceNotRegistered") {
        const target = chunk[index]?.to;
        if (typeof target === "string") {
          invalidTokens.push(target);
        }
      }
    });
  }

  if (invalidTokens.length > 0) {
    await db.device.deleteMany({
      where: { expoPushToken: { in: Array.from(new Set(invalidTokens)) } }
    });
  }

  const record = await db.pushNotification.create({
    data: {
      title: input.title,
      body: input.body,
      category,
      targetScreen: input.targetScreen ?? null,
      targetId: input.targetId ?? null,
      sentCount,
      sentById: input.sentById ?? null
    }
  });

  return {
    notificationId: record.id,
    sentCount,
    removedTokensCount: invalidTokens.length
  };
}
