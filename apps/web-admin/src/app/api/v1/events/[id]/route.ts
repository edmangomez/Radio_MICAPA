import { ApiError, handleRouteError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const event = await prisma.event.findFirst({
      where: { id, isPublished: true }
    });

    if (!event) {
      throw new ApiError(404, "EVENT_NOT_FOUND", "Evento no encontrado");
    }

    return jsonOk({ event });
  } catch (error) {
    return handleRouteError(error);
  }
}
