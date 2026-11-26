import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  LocalDiskStorage,
  parseByteRange,
  sanitizeStorageKey
} from "./storage";

const tempDirs: string[] = [];

async function createTempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "micapa-storage-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true }))
  );
});

describe("LocalDiskStorage & HTTP Range parsing", () => {
  it("prevents path traversal in storage keys", () => {
    expect(sanitizeStorageKey("images/banner.png")).toBe("images/banner.png");
    expect(sanitizeStorageKey("audio/sermon-01.mp3")).toBe("audio/sermon-01.mp3");
    expect(sanitizeStorageKey("../.env")).toBeNull();
    expect(sanitizeStorageKey("images/../../secret.txt")).toBeNull();
    expect(sanitizeStorageKey("images\\evil.png")).toBeNull();
    expect(sanitizeStorageKey("other/file.txt")).toBeNull();
  });

  it("parses byte ranges for full, open-ended, suffix and unsatisfiable headers", () => {
    expect(parseByteRange("bytes=0-9", 100)).toEqual({ start: 0, end: 9 });
    expect(parseByteRange("bytes=50-", 100)).toEqual({ start: 50, end: 99 });
    expect(parseByteRange("bytes=-20", 100)).toEqual({ start: 80, end: 99 });
    expect(parseByteRange("bytes=0-500", 100)).toEqual({ start: 0, end: 99 });
    expect(parseByteRange("bytes=100-120", 100)).toBe("unsatisfiable");
    expect(parseByteRange("bytes=50-10", 100)).toBe("unsatisfiable");
  });

  it("saves, stats, reads exact byte ranges and deletes files", async () => {
    const dir = await createTempDir();
    const storage = new LocalDiskStorage(dir);
    const payload = Buffer.from("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ");

    const saved = await storage.save({
      buffer: payload,
      mimeType: "audio/mpeg",
      originalName: "devocional.mp3"
    });

    expect(saved.key).toMatch(/^audio\/[a-f0-9-]+\.mp3$/);
    expect(saved.url).toBe(`/api/v1/media/${saved.key}`);

    const stat = await storage.stat(saved.key);
    expect(stat).toEqual({
      key: saved.key,
      size: payload.byteLength,
      mimeType: "audio/mpeg"
    });

    const chunk = await storage.readRange(saved.key, 10, 15);
    expect(chunk.toString("utf8")).toBe("ABCDEF");

    await storage.delete(saved.key);
    expect(await storage.stat(saved.key)).toBeNull();
  });

  it("rejects unsupported MIME types and oversized images", async () => {
    const dir = await createTempDir();
    const storage = new LocalDiskStorage(dir);

    await expect(
      storage.save({
        buffer: Buffer.from("malicious"),
        mimeType: "application/x-msdownload",
        originalName: "virus.exe"
      })
    ).rejects.toMatchObject({ status: 400, code: "UNSUPPORTED_MEDIA_TYPE" });

    const oversizedImage = Buffer.alloc(5 * 1024 * 1024 + 10);
    await expect(
      storage.save({
        buffer: oversizedImage,
        mimeType: "image/png",
        originalName: "huge.png"
      })
    ).rejects.toMatchObject({ status: 400, code: "FILE_TOO_LARGE" });
  });
});
