import { handleRouteError, jsonOk, parsePagination } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const category = url.searchParams.get("category")?.trim();
    const featured = url.searchParams.get("featured");
    const q = url.searchParams.get("q")?.trim();
    const { page, limit, skip } = parsePagination(url, 20, 100);

    const where = {
      isPublished: true,
      ...(category ? { category } : {}),
      ...(featured === "true" ? { isFeatured: true } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" as const } },
              { body: { contains: q, mode: "insensitive" as const } },
              { category: { contains: q, mode: "insensitive" as const } }
            ]
          }
        : {})
    };

    const [messages, total] = await Promise.all([
      prisma.pastorMessage.findMany({
        where,
        orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
        skip,
        take: limit
      }),
      prisma.pastorMessage.count({ where })
    ]);

    return jsonOk({
      messages,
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
