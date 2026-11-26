import { UpdateAdminUserSchema } from "@micapa/shared";
import { Role } from "@prisma/client";
import { deleteUserAccountSafely } from "@/lib/account";
import { hashPassword, requireRole, toPublicUser } from "@/lib/auth";
import { ApiError, handleRouteError, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const SUPER_ADMIN_ONLY = [Role.SUPER_ADMIN] as const;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(request, SUPER_ADMIN_ONLY);
    const { id } = await context.params;
    const input = await parseJsonBody(request, UpdateAdminUserSchema);

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) {
      throw new ApiError(404, "USER_NOT_FOUND", "Usuario no encontrado");
    }

    if (
      target.role === Role.SUPER_ADMIN &&
      input.role !== undefined &&
      input.role !== Role.SUPER_ADMIN
    ) {
      const superAdminCount = await prisma.user.count({
        where: { role: Role.SUPER_ADMIN }
      });
      if (superAdminCount <= 1) {
        throw new ApiError(
          409,
          "LAST_SUPER_ADMIN",
          "No se puede quitar el rol al último Super Administrador"
        );
      }
    }

    const passwordHash =
      input.password !== undefined ? await hashPassword(input.password) : undefined;

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(passwordHash !== undefined ? { passwordHash } : {})
      }
    });

    return jsonOk({ user: toPublicUser(updated) });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(request, SUPER_ADMIN_ONLY);
    const { id } = await context.params;
    await deleteUserAccountSafely(id);
    return jsonOk({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
