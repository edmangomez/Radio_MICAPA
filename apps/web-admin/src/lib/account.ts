import { Role } from "@prisma/client";
import { ApiError } from "./http";
import { prisma } from "./prisma";

/**
 * Deletes a user account while preventing removal of the last SUPER_ADMIN.
 */
export async function deleteUserAccountSafely(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true }
  });

  if (!user) {
    throw new ApiError(404, "USER_NOT_FOUND", "Usuario no encontrado");
  }

  if (user.role === Role.SUPER_ADMIN) {
    const superAdminCount = await prisma.user.count({
      where: { role: Role.SUPER_ADMIN }
    });
    if (superAdminCount <= 1) {
      throw new ApiError(
        409,
        "LAST_SUPER_ADMIN",
        "No se puede eliminar el último Super Administrador"
      );
    }
  }

  await prisma.user.delete({ where: { id: userId } });
}
