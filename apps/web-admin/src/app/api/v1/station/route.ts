import { DEFAULT_STATION_CONFIG } from "@micapa/shared";
import { handleRouteError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const settings = await prisma.stationSettings.findUnique({
      where: { id: DEFAULT_STATION_CONFIG.id }
    });

    return jsonOk({
      station: settings ?? {
        ...DEFAULT_STATION_CONFIG,
        updatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
