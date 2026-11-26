import { RegisterDeviceSchema } from "@micapa/shared";
import { getSession } from "@/lib/auth";
import { handleRouteError, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await parseJsonBody(request, RegisterDeviceSchema);
    const session = await getSession(request);
    const now = new Date();

    const device = await prisma.device.upsert({
      where: { expoPushToken: body.expoPushToken },
      update: {
        platform: body.platform,
        lastActiveAt: now,
        ...(session ? { userId: session.userId } : {})
      },
      create: {
        expoPushToken: body.expoPushToken,
        platform: body.platform,
        userId: session?.userId ?? null,
        lastActiveAt: now
      },
      select: {
        id: true,
        platform: true,
        userId: true,
        lastActiveAt: true
      }
    });

    return jsonOk({ device });
  } catch (error) {
    return handleRouteError(error);
  }
}
