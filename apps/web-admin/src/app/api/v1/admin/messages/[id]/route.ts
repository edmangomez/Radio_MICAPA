import { UpdateMessageSchema } from "@micapa/shared";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { ApiError, handleRouteError, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const ADMIN_ROLES = [Role.EDITOR, Role.SUPER_ADMIN] as const;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(request, ADMIN_ROLES);
    const { id } = await context.params;
    const message = await prisma.pastorMessage.findUnique({ where: { id } });
    if (!message) {
      throw new ApiError(404, "MESSAGE_NOT_FOUND", "Mensaje no encontrado");
    }
    return jsonOk({ message });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(request, ADMIN_ROLES);
    const { id } = await context.params;
    const input = await parseJsonBody(request, UpdateMessageSchema);

    const message = await prisma.pastorMessage.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.author !== undefined ? { author: input.author } : {}),
        ...(input.body !== undefined ? { body: input.body } : {}),
        ...(input.coverImageUrl !== undefined ? { coverImageUrl: input.coverImageUrl } : {}),
        ...(input.audioUrl !== undefined ? { audioUrl: input.audioUrl } : {}),
        ...(input.videoUrl !== undefined ? { videoUrl: input.videoUrl } : {}),
        ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
        ...(input.isPublished !== undefined ? { isPublished: input.isPublished } : {}),
        ...(input.publishedAt !== undefined ? { publishedAt: input.publishedAt } : {})
      }
    });

    return jsonOk({ message });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(request, ADMIN_ROLES);
    const { id } = await context.params;
    await prisma.pastorMessage.delete({ where: { id } });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
