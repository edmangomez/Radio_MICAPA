import { UpdateEventSchema } from "@micapa/shared";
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
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new ApiError(404, "EVENT_NOT_FOUND", "Evento no encontrado");
    }
    return jsonOk({ event });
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
    const input = await parseJsonBody(request, UpdateEventSchema);

    const event = await prisma.event.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.dayOfWeek !== undefined ? { dayOfWeek: input.dayOfWeek } : {}),
        ...(input.eventDate !== undefined ? { eventDate: input.eventDate } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        ...(input.isPublished !== undefined ? { isPublished: input.isPublished } : {})
      }
    });

    return jsonOk({ event });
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
    await prisma.event.delete({ where: { id } });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
