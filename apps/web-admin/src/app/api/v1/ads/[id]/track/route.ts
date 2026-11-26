import { TrackAdSchema } from "@micapa/shared";
import { handleRouteError, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { type } = await parseJsonBody(request, TrackAdSchema);

    const updated = await prisma.ad.update({
      where: { id },
      data:
        type === "impression"
          ? { impressionsCount: { increment: 1 } }
          : { clicksCount: { increment: 1 } },
      select: {
        id: true,
        impressionsCount: true,
        clicksCount: true
      }
    });

    return jsonOk(updated);
  } catch (error) {
    return handleRouteError(error);
  }
}
