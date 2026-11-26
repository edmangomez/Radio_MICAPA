import { RegisterSchema } from "@micapa/shared";
import { Role } from "@prisma/client";
import {
  hashPassword,
  setSessionCookie,
  signSessionToken,
  toPublicUser
} from "@/lib/auth";
import { ApiError, handleRouteError, jsonCreated, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const input = await parseJsonBody(request, RegisterSchema);

    const existing = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true }
    });
    if (existing) {
      throw new ApiError(409, "EMAIL_EXISTS", "Ya existe una cuenta con este correo");
    }

    const passwordHash = await hashPassword(input.password);
    const created = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        phone: input.phone ?? null,
        role: Role.LISTENER
      }
    });

    const token = await signSessionToken({
      userId: created.id,
      email: created.email,
      name: created.name,
      role: created.role
    });

    const response = jsonCreated({
      token,
      user: toPublicUser(created)
    });

    if (input.client === "web") {
      setSessionCookie(response, token);
    }

    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
