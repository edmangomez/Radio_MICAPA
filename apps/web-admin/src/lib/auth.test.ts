import { describe, expect, it } from "vitest";
import {
  AUTH_COOKIE_NAME,
  extractToken,
  hashPassword,
  requireRole,
  signSessionToken,
  verifyPassword,
  verifySessionToken
} from "./auth";
import { ApiError } from "./http";

describe("auth helpers & RBAC", () => {
  it("hashes and verifies passwords", async () => {
    const hash = await hashPassword("MicapaSecret123!");
    expect(await verifyPassword("MicapaSecret123!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs, verifies and extracts JWT tokens from Bearer header and HttpOnly cookie", async () => {
    const token = await signSessionToken({
      userId: "user_1",
      email: "editor@micapa.net",
      name: "Editor MICAPA",
      role: "EDITOR"
    });

    const verified = await verifySessionToken(token);
    expect(verified).toEqual({
      userId: "user_1",
      email: "editor@micapa.net",
      name: "Editor MICAPA",
      role: "EDITOR"
    });

    const bearerReq = new Request("http://localhost/api/v1/auth/me", {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(extractToken(bearerReq)).toBe(token);

    const cookieReq = new Request("http://localhost/api/v1/auth/me", {
      headers: { Cookie: `other=1; ${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}` }
    });
    expect(extractToken(cookieReq)).toBe(token);
  });

  it("enforces RBAC role matrix in requireRole", async () => {
    const listenerToken = await signSessionToken({
      userId: "u_listener",
      email: "oyente@micapa.net",
      name: "Oyente",
      role: "LISTENER"
    });
    const editorToken = await signSessionToken({
      userId: "u_editor",
      email: "editor@micapa.net",
      name: "Editor",
      role: "EDITOR"
    });
    const superToken = await signSessionToken({
      userId: "u_super",
      email: "super@micapa.net",
      name: "Super Admin",
      role: "SUPER_ADMIN"
    });

    const anonReq = new Request("http://localhost/api/v1/admin/events");
    await expect(requireRole(anonReq, ["EDITOR", "SUPER_ADMIN"])).rejects.toMatchObject({
      status: 401
    } satisfies Partial<ApiError>);

    const listenerReq = new Request("http://localhost/api/v1/admin/events", {
      headers: { Authorization: `Bearer ${listenerToken}` }
    });
    await expect(requireRole(listenerReq, ["EDITOR", "SUPER_ADMIN"])).rejects.toMatchObject({
      status: 403
    } satisfies Partial<ApiError>);

    const editorReq = new Request("http://localhost/api/v1/admin/events", {
      headers: { Authorization: `Bearer ${editorToken}` }
    });
    await expect(requireRole(editorReq, ["EDITOR", "SUPER_ADMIN"])).resolves.toMatchObject({
      role: "EDITOR"
    });
    await expect(requireRole(editorReq, ["SUPER_ADMIN"])).rejects.toMatchObject({
      status: 403
    } satisfies Partial<ApiError>);

    const superReq = new Request("http://localhost/api/v1/admin/users", {
      headers: { Authorization: `Bearer ${superToken}` }
    });
    await expect(requireRole(superReq, ["SUPER_ADMIN"])).resolves.toMatchObject({
      role: "SUPER_ADMIN"
    });
  });
});
