import { EventTypeSchema } from "@micapa/shared";
import { ApiError, handleRouteError, jsonOk, parsePagination } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const typeParam = url.searchParams.get("type");
    const dayOfWeek = url.searchParams.get("dayOfWeek")?.trim();
    const { page, limit, skip } = parsePagination(url, 20, 100);

    let typeFilter: "EVENT" | "WEEKLY_ACTIVITY" | "NOTICE" | undefined;
    if (typeParam !== null && typeParam !== "") {
      const parsed = EventTypeSchema.safeParse(typeParam);
      if (!parsed.success) {
        throw new ApiError(400, "INVALID_EVENT_TYPE", "Tipo de evento inválido");
      }
      typeFilter = parsed.data;
    }

    const where = {
      isPublished: true,
      ...(typeFilter ? { type: typeFilter } : {}),
      ...(dayOfWeek ? { dayOfWeek } : {})
    };

    const [items, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: [{ eventDate: "asc" }, { createdAt: "desc" }],
        skip,
        take: limit
      }),
      prisma.event.count({ where })
    ]);

    return jsonOk({
      events: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
