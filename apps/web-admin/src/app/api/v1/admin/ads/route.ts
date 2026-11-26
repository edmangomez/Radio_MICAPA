import {
  CreateAdSchema,
  calculateCtr,
  getAdLifecycleStatus
} from "@micapa/shared";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { handleRouteError, jsonCreated, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const ADMIN_ROLES = [Role.EDITOR, Role.SUPER_ADMIN] as const;

function serializeAdminAd<
  T extends {
    isActive: boolean;
    startsAt: Date;
    endsAt: Date;
    impressionsCount: number;
    clicksCount: number;
  }
>(ad: T) {
  return {
    ...ad,
    ctr: calculateCtr(ad.impressionsCount, ad.clicksCount),
    status: getAdLifecycleStatus(ad)
  };
}

export async function GET(request: Request) {
  try {
    await requireRole(request, ADMIN_ROLES);
    const ads = await prisma.ad.findMany({
      orderBy: [{ createdAt: "desc" }]
    });
    return jsonOk({ ads: ads.map(serializeAdminAd) });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireRole(request, ADMIN_ROLES);
    const input = await parseJsonBody(request, CreateAdSchema);

    const ad = await prisma.ad.create({
      data: {
        sponsorName: input.sponsorName,
        title: input.title,
        imageUrl: input.imageUrl,
        placement: input.placement,
        actionType: input.actionType,
        actionValue: input.actionValue,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        isActive: input.isActive
      }
    });

    return jsonCreated({ ad: serializeAdminAd(ad) });
  } catch (error) {
    return handleRouteError(error);
  }
}
