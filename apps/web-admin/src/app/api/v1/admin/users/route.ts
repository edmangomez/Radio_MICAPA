import { CreateAdminUserSchema } from "@micapa/shared";
import { Role } from "@prisma/client";
import { hashPassword, requireRole, toPublicUser } from "@/lib/auth";
import { ApiError, handleRouteError, jsonCreated, jsonOk, parseJsonBody } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const SUPER_ADMIN_ONLY = [Role.SUPER_ADMIN] as const;

export async function GET(request: Request) {
  try {
    await requireRole(request, SUPER_ADMIN_ONLY);
    const users = await prisma.user.findMany({
      orderBy: [{ role: "desc" }, { createdAt: "desc" }]
    });
    return jsonOk({ users: users.map(toPublicUser) });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireRole(request, SUPER_ADMIN_ONLY);
    const input = await parseJsonBody(request, CreateAdminUserSchema);

    const existing = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true }
    });
    if (existing) {
      throw new ApiError(409, "EMAIL_EXISTS", "Ya existe un usuario con ese correo");
    }

    const passwordHash = await hashPassword(input.password);
    const created = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        phone: input.phone ?? null,
        role: input.role
      }
    });

    return jsonCreated({ user: toPublicUser(created) });
  } catch (error) {
    return handleRouteError(error);
  }
}
