import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signSessionToken } from "@/lib/auth";
import { LocalDiskStorage } from "@/lib/storage";

const mockPrisma = vi.hoisted(() => ({
  ad: {
    findMany: vi.fn(),
    update: vi.fn()
  },
  event: {
    findMany: vi.fn(),
    create: vi.fn()
  },
  user: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    delete: vi.fn()
  },
  device: {
    count: vi.fn()
  },
  pastorMessage: {
    count: vi.fn()
  }
}));

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma
}));

import { GET as getActiveAds } from "./ads/active/route";
import { POST as trackAd } from "./ads/[id]/track/route";
import { POST as createAdminEvent } from "./admin/events/route";
import { GET as getAdminStats } from "./admin/stats/route";
import { GET as getAdminUsers } from "./admin/users/route";
import { DELETE as deleteMe } from "./auth/me/route";
import { GET as getMedia } from "./media/[...key]/route";

const tempDirs: string[] = [];
const originalUploadDir = process.env.UPLOAD_DIR;

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(async () => {
  process.env.UPLOAD_DIR = originalUploadDir;
  await Promise.all(
    tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true }))
  );
});

describe("/api/v1 route handlers", () => {
  it("blocks LISTENER on /admin/events and EDITOR on /admin/users & /admin/stats", async () => {
    const listenerToken = await signSessionToken({
      userId: "u1",
      email: "oyente@micapa.net",
      name: "Oyente",
      role: "LISTENER"
    });
    const editorToken = await signSessionToken({
      userId: "u2",
      email: "editor@micapa.net",
      name: "Editor",
      role: "EDITOR"
    });

    const listenerRes = await createAdminEvent(
      new Request("http://localhost/api/v1/admin/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${listenerToken}`
        },
        body: JSON.stringify({
          title: "Culto",
          description: "Descripción"
        })
      })
    );
    expect(listenerRes.status).toBe(403);

    const editorUsersRes = await getAdminUsers(
      new Request("http://localhost/api/v1/admin/users", {
        headers: { Authorization: `Bearer ${editorToken}` }
      })
    );
    expect(editorUsersRes.status).toBe(403);

    const editorStatsRes = await getAdminStats(
      new Request("http://localhost/api/v1/admin/stats", {
        headers: { Authorization: `Bearer ${editorToken}` }
      })
    );
    expect(editorStatsRes.status).toBe(403);
  });

  it("filters active ads by current date window and tracks impressions/clicks atomically", async () => {
    mockPrisma.ad.findMany.mockResolvedValue([
      {
        id: "ad_1",
        sponsorName: "Cafetería Betel",
        title: "2x1 en café",
        imageUrl: "/api/v1/media/images/betel.jpg",
        placement: "PLAYER_BANNER",
        actionType: "WHATSAPP",
        actionValue: "+50499887766",
        startsAt: new Date("2026-11-01T00:00:00Z"),
        endsAt: new Date("2026-12-01T00:00:00Z")
      }
    ]);

    const res = await getActiveAds(
      new Request("http://localhost/api/v1/ads/active?placement=PLAYER_BANNER")
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ads: Array<{ id: string }> };
    expect(body.ads).toHaveLength(1);
    expect(mockPrisma.ad.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isActive: true,
          placement: "PLAYER_BANNER",
          startsAt: { lte: expect.any(Date) },
          endsAt: { gte: expect.any(Date) }
        })
      })
    );

    mockPrisma.ad.update.mockResolvedValue({
      id: "ad_1",
      impressionsCount: 1,
      clicksCount: 0
    });
    const trackRes = await trackAd(
      new Request("http://localhost/api/v1/ads/ad_1/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "impression" })
      }),
      { params: Promise.resolve({ id: "ad_1" }) }
    );
    expect(trackRes.status).toBe(200);
    expect(mockPrisma.ad.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ad_1" },
        data: { impressionsCount: { increment: 1 } }
      })
    );
  });

  it("serves media with 200, HTTP Range 206 Partial Content, 416 and 404 on traversal", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "micapa-media-api-"));
    tempDirs.push(dir);
    process.env.UPLOAD_DIR = dir;

    const storage = new LocalDiskStorage(dir);
    const saved = await storage.save({
      buffer: Buffer.from("ABCDEFGHIJKLMNOPQRST"),
      mimeType: "audio/mpeg",
      originalName: "mensaje.mp3"
    });
    const segments = saved.key.split("/");

    const fullRes = await getMedia(
      new Request(`http://localhost/api/v1/media/${saved.key}`),
      { params: Promise.resolve({ key: segments }) }
    );
    expect(fullRes.status).toBe(200);
    expect(fullRes.headers.get("Accept-Ranges")).toBe("bytes");
    expect(await fullRes.text()).toBe("ABCDEFGHIJKLMNOPQRST");

    const rangeRes = await getMedia(
      new Request(`http://localhost/api/v1/media/${saved.key}`, {
        headers: { Range: "bytes=2-6" }
      }),
      { params: Promise.resolve({ key: segments }) }
    );
    expect(rangeRes.status).toBe(206);
    expect(rangeRes.headers.get("Content-Range")).toBe("bytes 2-6/20");
    expect(rangeRes.headers.get("Content-Length")).toBe("5");
    expect(await rangeRes.text()).toBe("CDEFG");

    const badRangeRes = await getMedia(
      new Request(`http://localhost/api/v1/media/${saved.key}`, {
        headers: { Range: "bytes=50-60" }
      }),
      { params: Promise.resolve({ key: segments }) }
    );
    expect(badRangeRes.status).toBe(416);

    const traversalRes = await getMedia(
      new Request("http://localhost/api/v1/media/images/../../secret"),
      { params: Promise.resolve({ key: ["images", "..", "..", "secret"] }) }
    );
    expect(traversalRes.status).toBe(404);
  });

  it("allows listener self-deletion via DELETE /auth/me and protects last SUPER_ADMIN", async () => {
    const listenerToken = await signSessionToken({
      userId: "u_listener",
      email: "oyente@micapa.net",
      name: "Oyente",
      role: "LISTENER"
    });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "u_listener",
      role: "LISTENER"
    });
    mockPrisma.user.delete.mockResolvedValue({ id: "u_listener" });

    const okRes = await deleteMe(
      new Request("http://localhost/api/v1/auth/me", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${listenerToken}` }
      })
    );
    expect(okRes.status).toBe(200);
    expect(mockPrisma.user.delete).toHaveBeenCalledWith({
      where: { id: "u_listener" }
    });

    const superToken = await signSessionToken({
      userId: "u_super",
      email: "admin@micapa.net",
      name: "Super",
      role: "SUPER_ADMIN"
    });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "u_super",
      role: "SUPER_ADMIN"
    });
    mockPrisma.user.count.mockResolvedValue(1);

    const conflictRes = await deleteMe(
      new Request("http://localhost/api/v1/auth/me", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${superToken}` }
      })
    );
    expect(conflictRes.status).toBe(409);
  });
});
