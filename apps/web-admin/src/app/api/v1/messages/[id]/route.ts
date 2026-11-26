import { ApiError, handleRouteError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const message = await prisma.pastorMessage.findFirst({
      where: {
        isPublished: true,
        OR: [{ id }, { slug: id }]
      }
    });

    if (!message) {
      throw new ApiError(404, "MESSAGE_NOT_FOUND", "Mensaje no encontrado");
    }

    return jsonOk({ message });
  } catch (error) {
    return handleRouteError(error);
  }
}
