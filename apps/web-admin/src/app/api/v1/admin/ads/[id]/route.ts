import {
  UpdateAdSchema,
  calculateCtr,
  getAdLifecycleStatus
} from "@micapa/shared";
import { Role } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { ApiError, handleRouteError, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const ADMIN_ROLES = [Role.EDITOR, Role.SUPER_ADMIN] as const;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(request, ADMIN_ROLES);
    const { id } = await context.params;
    const ad = await prisma.ad.findUnique({ where: { id } });
    if (!ad) {
      throw new ApiError(404, "AD_NOT_FOUND", "Anuncio no encontrado");
    }

    return jsonOk({
      ad: {
        ...ad,
        ctr: calculateCtr(ad.impressionsCount, ad.clicksCount),
        status: getAdLifecycleStatus(ad)
      }
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(request, ADMIN_ROLES);
    const { id } = await context.params;
    const input = await parseJsonBody(request, UpdateAdSchema);

    if (input.startsAt !== undefined || input.endsAt !== undefined) {
      const existing = await prisma.ad.findUnique({
        where: { id },
        select: { startsAt: true, endsAt: true }
      });
      if (!existing) {
        throw new ApiError(404, "AD_NOT_FOUND", "Anuncio no encontrado");
      }
      const nextStartsAt = input.startsAt ?? existing.startsAt;
      const nextEndsAt = input.endsAt ?? existing.endsAt;
      if (nextEndsAt <= nextStartsAt) {
        throw new ApiError(
          400,
          "INVALID_AD_WINDOW",
          "La fecha de fin debe ser posterior a la fecha de inicio"
        );
      }
    }

    const ad = await prisma.ad.update({
      where: { id },
      data: {
        ...(input.sponsorName !== undefined ? { sponsorName: input.sponsorName } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        ...(input.placement !== undefined ? { placement: input.placement } : {}),
        ...(input.actionType !== undefined ? { actionType: input.actionType } : {}),
        ...(input.actionValue !== undefined ? { actionValue: input.actionValue } : {}),
        ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
        ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {})
      }
    });

    return jsonOk({
      ad: {
        ...ad,
        ctr: calculateCtr(ad.impressionsCount, ad.clicksCount),
        status: getAdLifecycleStatus(ad)
      }
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(request, ADMIN_ROLES);
    const { id } = await context.params;
    await prisma.ad.delete({ where: { id } });
    return jsonOk({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
