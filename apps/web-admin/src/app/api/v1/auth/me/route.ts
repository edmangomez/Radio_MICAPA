import { deleteUserAccountSafely } from "@/lib/account";
import { clearSessionCookie, requireAuth, toPublicUser } from "@/lib/auth";
import { ApiError, handleRouteError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const session = await requireAuth(request);
    const user = await prisma.user.findUnique({
      where: { id: session.userId }
    });
    if (!user) {
      throw new ApiError(404, "USER_NOT_FOUND", "Usuario no encontrado");
    }

    return jsonOk({ user: toPublicUser(user) });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await requireAuth(request);
    await deleteUserAccountSafely(session.userId);

    const response = jsonOk({ ok: true });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
