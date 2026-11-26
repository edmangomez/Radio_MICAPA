import { LoginSchema } from "@micapa/shared";
import {
  setSessionCookie,
  signSessionToken,
  toPublicUser,
  verifyPassword
} from "@/lib/auth";
import { ApiError, handleRouteError, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const input = await parseJsonBody(request, LoginSchema);

    const user = await prisma.user.findUnique({
      where: { email: input.email }
    });
    if (!user) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos");
    }

    const isValid = await verifyPassword(input.password, user.passwordHash);
    if (!isValid) {
      throw new ApiError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos");
    }

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    });

    const response = jsonOk({
      token,
      user: toPublicUser(user)
    });

    if (input.client === "web") {
      setSessionCookie(response, token);
    }

    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
