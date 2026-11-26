import { DeleteByCredentialsSchema } from "@micapa/shared";
import { deleteUserAccountSafely } from "@/lib/account";
import { clearSessionCookie, verifyPassword } from "@/lib/auth";
import { ApiError, handleRouteError, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const input = await parseJsonBody(request, DeleteByCredentialsSchema);
    const user = await prisma.user.findUnique({
      where: { email: input.email }
    });

    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos");
    }

    await deleteUserAccountSafely(user.id);

    const response = jsonOk({ ok: true });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
