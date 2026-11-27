import { CreateEventSchema } from "@micapa/shared";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { handleRouteError, jsonCreated, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { sendPushNotification } from "@/lib/push";

const ADMIN_ROLES = [Role.EDITOR, Role.SUPER_ADMIN] as const;

export async function GET(request: Request) {
  try {
    await requireRole(request, ADMIN_ROLES);
    const events = await prisma.event.findMany({
      orderBy: [{ createdAt: "desc" }]
    });
    return jsonOk({ events });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole(request, ADMIN_ROLES);
    const input = await parseJsonBody(request, CreateEventSchema);

    const event = await prisma.event.create({
      data: {
        title: input.title,
        description: input.description,
        type: input.type,
        dayOfWeek: input.dayOfWeek ?? null,
        eventDate: input.eventDate ?? null,
        location: input.location ?? null,
        imageUrl: input.imageUrl ?? null,
        isPublished: input.isPublished,
        createdById: session.userId
      }
    });

    let pushSentCount: number | undefined;
    let pushWarning: string | undefined;

    if (input.sendPush && event.isPublished) {
      try {
        const pushResult = await sendPushNotification({
          title: event.title,
          body: event.description.slice(0, 140),
          category: event.type,
          targetScreen: "event",
          targetId: event.id,
          sentById: session.userId
        });
        pushSentCount = pushResult.sentCount;
      } catch (pushError) {
        console.error("Error enviando push de evento:", pushError);
        pushWarning = "Evento creado, pero falló el envío de notificación push";
      }
    }

    return jsonCreated({
      event,
      ...(pushSentCount !== undefined ? { pushSentCount } : {}),
      ...(pushWarning ? { pushWarning } : {})
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
