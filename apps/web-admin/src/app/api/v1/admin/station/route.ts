import { DEFAULT_STATION_CONFIG, UpdateStationSettingsSchema } from "@micapa/shared";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { handleRouteError, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const SUPER_ADMIN_ONLY = [Role.SUPER_ADMIN] as const;

export async function PUT(request: Request) {
  try {
    await requireRole(request, SUPER_ADMIN_ONLY);
    const input = await parseJsonBody(request, UpdateStationSettingsSchema);

    const station = await prisma.stationSettings.upsert({
      where: { id: DEFAULT_STATION_CONFIG.id },
      update: {
        stationName: input.stationName,
        slogan: input.slogan,
        streamUrl: input.streamUrl,
        nowPlayingUrl: input.nowPlayingUrl,
        phone: input.phone ?? null,
        whatsapp: input.whatsapp ?? null,
        address: input.address ?? null,
        showListenerCount: input.showListenerCount
      },
      create: {
        id: DEFAULT_STATION_CONFIG.id,
        stationName: input.stationName,
        slogan: input.slogan,
        streamUrl: input.streamUrl,
        nowPlayingUrl: input.nowPlayingUrl,
        phone: input.phone ?? null,
        whatsapp: input.whatsapp ?? null,
        address: input.address ?? null,
        showListenerCount: input.showListenerCount
      }
    });

    return jsonOk({ station });
  } catch (error) {
    return handleRouteError(error);
  }
}
