import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import type { NextResponse } from "next/server";
import type { PublicUser, Role } from "@micapa/shared";
import { ApiError } from "./http";

export const AUTH_COOKIE_NAME = "micapa_session";

const DEV_JWT_FALLBACK = "micapa-dev-jwt-secret-change-in-production-32ch";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: Role;
}

function getJwtSecretBytes(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim() || DEV_JWT_FALLBACK;
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plainText: string): Promise<string> {
  return bcrypt.hash(plainText, 12);
}

export async function verifyPassword(plainText: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plainText, hash);
}

export async function signSessionToken(
  payload: SessionPayload,
  expiresIn: string = "30d"
): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    role: payload.role
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getJwtSecretBytes());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes(), {
      algorithms: ["HS256"]
    });
    const userId = typeof payload.sub === "string" ? payload.sub : "";
    const email = typeof payload.email === "string" ? payload.email : "";
    const name = typeof payload.name === "string" ? payload.name : "";
    const role = payload.role;

    if (
      !userId ||
      !email ||
      (role !== "LISTENER" && role !== "EDITOR" && role !== "SUPER_ADMIN")
    ) {
      return null;
    }

    return { userId, email, name, role };
  } catch {
    return null;
  }
}

function parseCookieHeader(cookieHeader: string, cookieName: string): string | null {
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const eqIndex = pair.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }
    const key = pair.slice(0, eqIndex).trim();
    if (key === cookieName) {
      const value = pair.slice(eqIndex + 1).trim();
      return decodeURIComponent(value);
    }
  }
  return null;
}

export function extractToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token.length > 0) {
      return token;
    }
  }

  const cookieHeader = request.headers.get("cookie");
  if (cookieHeader) {
    return parseCookieHeader(cookieHeader, AUTH_COOKIE_NAME);
  }

  return null;
}

export async function getSession(request: Request): Promise<SessionPayload | null> {
  const token = extractToken(request);
  if (!token) {
    return null;
  }
  return verifySessionToken(token);
}

export async function requireAuth(request: Request): Promise<SessionPayload> {
  const session = await getSession(request);
  if (!session) {
    throw new ApiError(401, "UNAUTHORIZED", "Debes iniciar sesión para continuar");
  }
  return session;
}

export async function requireRole(
  request: Request,
  allowedRoles: readonly Role[]
): Promise<SessionPayload> {
  const session = await requireAuth(request);
  if (!allowedRoles.includes(session.role)) {
    throw new ApiError(403, "FORBIDDEN", "No tienes permisos para realizar esta acción");
  }
  return session;
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}

export function toPublicUser(user: {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString()
  };
}
