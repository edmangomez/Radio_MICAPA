import { ChangePasswordSchema } from "@micapa/shared";
import { hashPassword, requireAuth, verifyPassword } from "@/lib/auth";
import { ApiError, handleRouteError, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const session = await requireAuth(request);
    const input = await parseJsonBody(request, ChangePasswordSchema);

    const user = await prisma.user.findUnique({
      where: { id: session.userId }
    });
    if (!user) {
      throw new ApiError(404, "USER_NOT_FOUND", "Usuario no encontrado");
    }

    const matches = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!matches) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "La contraseña actual es incorrecta");
    }

    const newHash = await hashPassword(input.newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash }
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
