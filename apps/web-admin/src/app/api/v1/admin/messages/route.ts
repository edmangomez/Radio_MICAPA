import { randomUUID } from "node:crypto";
import { CreateMessageSchema, slugify } from "@micapa/shared";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { handleRouteError, jsonCreated, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { sendPushNotification } from "@/lib/push";

const ADMIN_ROLES = [Role.EDITOR, Role.SUPER_ADMIN] as const;

async function ensureUniqueSlug(rawTitleOrSlug: string): Promise<string> {
  const base = slugify(rawTitleOrSlug) || `mensaje-${randomUUID().slice(0, 6)}`;
  const existing = await prisma.pastorMessage.findUnique({
    where: { slug: base },
    select: { id: true }
  });
  if (!existing) {
    return base;
  }
  return `${base}-${randomUUID().slice(0, 6)}`;
}

export async function GET(request: Request) {
  try {
    await requireRole(request, ADMIN_ROLES);
    const messages = await prisma.pastorMessage.findMany({
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }]
    });
    return jsonOk({ messages });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole(request, ADMIN_ROLES);
    const input = await parseJsonBody(request, CreateMessageSchema);
    const slug = await ensureUniqueSlug(input.slug ?? input.title);

    const message = await prisma.pastorMessage.create({
      data: {
        title: input.title,
        slug,
        category: input.category,
        author: input.author,
        body: input.body,
        coverImageUrl: input.coverImageUrl ?? null,
        audioUrl: input.audioUrl ?? null,
        videoUrl: input.videoUrl ?? null,
        isFeatured: input.isFeatured,
        isPublished: input.isPublished,
        publishedAt: input.publishedAt ?? new Date()
      }
    });

    let pushSentCount: number | undefined;
    let pushWarning: string | undefined;

    if (input.sendPush && message.isPublished) {
      try {
        const pushResult = await sendPushNotification({
          title: `Nuevo mensaje: ${message.title}`,
          body: `${message.category} — ${message.author}`,
          category: "MESSAGE",
          targetScreen: "message",
          targetId: message.id,
          sentById: session.userId
        });
        pushSentCount = pushResult.sentCount;
      } catch (pushError) {
        console.error("Error enviando push de mensaje:", pushError);
        pushWarning = "Mensaje creado, pero falló el envío de notificación push";
      }
    }

    return jsonCreated({
      message,
      ...(pushSentCount !== undefined ? { pushSentCount } : {}),
      ...(pushWarning ? { pushWarning } : {})
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
