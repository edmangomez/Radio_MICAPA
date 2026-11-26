import type { Role } from "@micapa/shared";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  AUTH_COOKIE_NAME,
  type SessionPayload,
  verifySessionToken
} from "./auth";

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  return verifySessionToken(token);
}

export async function requireAdminPageSession(
  allowedRoles: readonly Role[] = ["EDITOR", "SUPER_ADMIN"]
): Promise<SessionPayload> {
  const session = await getServerSession();
  if (!session) {
    redirect("/admin/login");
  }

  if (!allowedRoles.includes(session.role)) {
    if (session.role === "EDITOR") {
      redirect("/admin");
    }
    redirect("/admin/login?error=forbidden");
  }

  return session;
}
