import { calculateCtr, getAdLifecycleStatus } from "@micapa/shared";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { handleRouteError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const SUPER_ADMIN_ONLY = [Role.SUPER_ADMIN] as const;

export async function GET(request: Request) {
  try {
    await requireRole(request, SUPER_ADMIN_ONLY);
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalDevices,
      iosDevices,
      androidDevices,
      active7d,
      active30d,
      listenersCount,
      eventsCount,
      messagesCount,
      ads
    ] = await Promise.all([
      prisma.device.count(),
      prisma.device.count({ where: { platform: "ios" } }),
      prisma.device.count({ where: { platform: "android" } }),
      prisma.device.count({ where: { lastActiveAt: { gte: sevenDaysAgo } } }),
      prisma.device.count({ where: { lastActiveAt: { gte: thirtyDaysAgo } } }),
      prisma.user.count({ where: { role: Role.LISTENER } }),
      prisma.event.count({ where: { isPublished: true } }),
      prisma.pastorMessage.count({ where: { isPublished: true } }),
      prisma.ad.findMany({
        orderBy: [{ impressionsCount: "desc" }]
      })
    ]);

    let activeAdsCount = 0;
    let totalImpressions = 0;
    let totalClicks = 0;

    const adsBreakdown = ads.map((ad) => {
      const status = getAdLifecycleStatus(ad, now);
      if (status === "ACTIVE") {
        activeAdsCount += 1;
      }
      totalImpressions += ad.impressionsCount;
      totalClicks += ad.clicksCount;

      return {
        id: ad.id,
        sponsorName: ad.sponsorName,
        title: ad.title,
        placement: ad.placement,
        status,
        impressionsCount: ad.impressionsCount,
        clicksCount: ad.clicksCount,
        ctr: calculateCtr(ad.impressionsCount, ad.clicksCount)
      };
    });

    return jsonOk({
      stats: {
        devices: {
          total: totalDevices,
          ios: iosDevices,
          android: androidDevices,
          active7d,
          active30d
        },
        listenersCount,
        eventsCount,
        messagesCount,
        ads: {
          total: ads.length,
          active: activeAdsCount,
          totalImpressions,
          totalClicks,
          overallCtr: calculateCtr(totalImpressions, totalClicks),
          breakdown: adsBreakdown
        }
      }
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
