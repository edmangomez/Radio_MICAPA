import { afterEach, describe, expect, it, vi } from "vitest";
import {
  apiFetch,
  ClientApiError,
  formatShortDate,
  toDatetimeLocalValue
} from "./admin-client";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("admin-client helpers", () => {
  it("parses JSON response on success and throws ClientApiError on failure", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      })
    );

    const okResult = await apiFetch<{ ok: boolean }>("/api/v1/health");
    expect(okResult).toEqual({ ok: true });

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "No autorizado" } }), {
        status: 403,
        headers: { "Content-Type": "application/json" }
      })
    );

    await expect(apiFetch("/api/v1/admin/users")).rejects.toEqual(
      new ClientApiError(403, "No autorizado")
    );
  });

  it("formats dates for datetime-local inputs and display tables", () => {
    const dt = new Date(2026, 10, 26, 14, 5);
    expect(toDatetimeLocalValue(dt)).toBe("2026-11-26T14:05");
    expect(formatShortDate(null)).toBe("Sin fecha");
    expect(formatShortDate("not-a-date")).toBe("Fecha inválida");
    expect(formatShortDate(dt)).toContain("2026");
  });
});
