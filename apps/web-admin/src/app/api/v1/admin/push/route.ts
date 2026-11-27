import { SendPushSchema } from "@micapa/shared";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { handleRouteError, jsonCreated, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { sendPushNotification } from "@/lib/push";

const ADMIN_ROLES = [Role.EDITOR, Role.SUPER_ADMIN] as const;

export async function GET(request: Request) {
  try {
    await requireRole(request, ADMIN_ROLES);
    const notifications = await prisma.pushNotification.findMany({
      orderBy: [{ sentAt: "desc" }],
      take: 50
    });
    return jsonOk({ notifications });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole(request, ADMIN_ROLES);
    const input = await parseJsonBody(request, SendPushSchema);

    const result = await sendPushNotification({
      title: input.title,
      body: input.body,
      category: input.category ?? "PUSH",
      targetScreen: input.targetScreen ?? null,
      targetId: input.targetId ?? null,
      sentById: session.userId
    });

    return jsonCreated({ result });
  } catch (error) {
    return handleRouteError(error);
  }
}
