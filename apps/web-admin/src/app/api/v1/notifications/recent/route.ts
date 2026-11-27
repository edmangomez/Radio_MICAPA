import { ApiError, handleRouteError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const sinceParam = url.searchParams.get("since")?.trim();

    let sinceDate: Date | undefined;
    if (sinceParam) {
      const parsed = new Date(sinceParam);
      if (Number.isNaN(parsed.getTime())) {
        throw new ApiError(400, "INVALID_SINCE_DATE", "Parámetro 'since' inválido");
      }
      sinceDate = parsed;
    }

    const notifications = await prisma.pushNotification.findMany({
      where: sinceDate ? { sentAt: { gt: sinceDate } } : undefined,
      orderBy: { sentAt: "desc" },
      take: 30,
      select: {
        id: true,
        title: true,
        body: true,
        category: true,
        targetScreen: true,
        targetId: true,
        sentCount: true,
        sentAt: true
      }
    });

    return jsonOk({ notifications });
  } catch (error) {
    return handleRouteError(error);
  }
}
