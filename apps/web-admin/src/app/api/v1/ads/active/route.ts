import { AdPlacementSchema } from "@micapa/shared";
import { ApiError, handleRouteError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const placementParam = url.searchParams.get("placement");
    let placementFilter: "PLAYER_BANNER" | "FEED_CARD" | undefined;

    if (placementParam !== null && placementParam !== "") {
      const parsed = AdPlacementSchema.safeParse(placementParam);
      if (!parsed.success) {
        throw new ApiError(400, "INVALID_PLACEMENT", "Ubicación de anuncio inválida");
      }
      placementFilter = parsed.data;
    }

    const now = new Date();
    const ads = await prisma.ad.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        endsAt: { gte: now },
        ...(placementFilter ? { placement: placementFilter } : {})
      },
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        sponsorName: true,
        title: true,
        imageUrl: true,
        placement: true,
        actionType: true,
        actionValue: true,
        startsAt: true,
        endsAt: true
      }
    });

    return jsonOk({ ads });
  } catch (error) {
    return handleRouteError(error);
  }
}
