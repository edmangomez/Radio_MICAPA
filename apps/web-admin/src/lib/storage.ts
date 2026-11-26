import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { MEDIA_LIMITS } from "@micapa/shared";
import { ApiError } from "./http";

export type StorageFolder = "images" | "audio";

export interface StoredFileMeta {
  key: string;
  url: string;
  size: number;
  mimeType: string;
}

export interface StorageStat {
  key: string;
  size: number;
  mimeType: string;
}

export interface StorageService {
  save(input: {
    buffer: Buffer;
    mimeType: string;
    originalName: string;
    folder?: StorageFolder;
  }): Promise<StoredFileMeta>;
  stat(key: string): Promise<StorageStat | null>;
  readRange(key: string, start: number, end: number): Promise<Buffer>;
  delete(key: string): Promise<void>;
  getPublicUrl(key: string): string;
}

const MIME_TO_EXT: Record<string, { ext: string; folder: StorageFolder; canonicalMime: string }> = {
  "image/jpeg": { ext: "jpg", folder: "images", canonicalMime: "image/jpeg" },
  "image/png": { ext: "png", folder: "images", canonicalMime: "image/png" },
  "image/webp": { ext: "webp", folder: "images", canonicalMime: "image/webp" },
  "audio/mpeg": { ext: "mp3", folder: "audio", canonicalMime: "audio/mpeg" },
  "audio/mp3": { ext: "mp3", folder: "audio", canonicalMime: "audio/mpeg" },
  "audio/mp4": { ext: "m4a", folder: "audio", canonicalMime: "audio/mp4" },
  "audio/x-m4a": { ext: "m4a", folder: "audio", canonicalMime: "audio/mp4" }
};

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4"
};

const SAFE_KEY_REGEX = /^(images|audio)\/[a-zA-Z0-9._-]+$/;

/**
 * Validates and normalizes storage keys to prevent path traversal.
 */
export function sanitizeStorageKey(key: string): string | null {
  const normalized = key.replace(/^\/+/, "");
  if (normalized.includes("..") || normalized.includes("\\")) {
    return null;
  }
  if (!SAFE_KEY_REGEX.test(normalized)) {
    return null;
  }
  return normalized;
}

export type ParsedByteRange =
  | { start: number; end: number }
  | "unsatisfiable"
  | null;

/**
 * Parses an HTTP `Range: bytes=...` header for a known file size.
 */
export function parseByteRange(rangeHeader: string, totalSize: number): ParsedByteRange {
  if (totalSize <= 0 || !rangeHeader.toLowerCase().startsWith("bytes=")) {
    return null;
  }

  const spec = rangeHeader.slice(6).split(",")[0]?.trim() ?? "";
  const dashIndex = spec.indexOf("-");
  if (dashIndex === -1) {
    return null;
  }

  const startPart = spec.slice(0, dashIndex).trim();
  const endPart = spec.slice(dashIndex + 1).trim();

  if (startPart === "" && endPart === "") {
    return null;
  }

  // Suffix range: bytes=-500
  if (startPart === "") {
    const suffixLength = Number.parseInt(endPart, 10);
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) {
      return "unsatisfiable";
    }
    const start = Math.max(0, totalSize - suffixLength);
    return { start, end: totalSize - 1 };
  }

  const start = Number.parseInt(startPart, 10);
  if (!Number.isFinite(start) || start < 0 || start >= totalSize) {
    return "unsatisfiable";
  }

  if (endPart === "") {
    return { start, end: totalSize - 1 };
  }

  const parsedEnd = Number.parseInt(endPart, 10);
  if (!Number.isFinite(parsedEnd) || parsedEnd < start) {
    return "unsatisfiable";
  }

  return { start, end: Math.min(parsedEnd, totalSize - 1) };
}

export class LocalDiskStorage implements StorageService {
  private readonly rootDir: string;

  constructor(rootDir: string) {
    this.rootDir = path.resolve(rootDir);
  }

  private resolveSafePath(key: string): string {
    const sanitized = sanitizeStorageKey(key);
    if (!sanitized) {
      throw new ApiError(400, "INVALID_MEDIA_KEY", "Clave de archivo inválida");
    }
    const resolved = path.resolve(this.rootDir, sanitized);
    if (!resolved.startsWith(this.rootDir + path.sep)) {
      throw new ApiError(400, "INVALID_MEDIA_KEY", "Ruta fuera de almacenamiento permitido");
    }
    return resolved;
  }

  getPublicUrl(key: string): string {
    return `/api/v1/media/${key}`;
  }

  async save(input: {
    buffer: Buffer;
    mimeType: string;
    originalName: string;
    folder?: StorageFolder;
  }): Promise<StoredFileMeta> {
    const normalizedMime = input.mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
    const spec = MIME_TO_EXT[normalizedMime];
    if (!spec) {
      throw new ApiError(
        400,
        "UNSUPPORTED_MEDIA_TYPE",
        `Tipo de archivo no permitido (${input.mimeType}). Solo JPG, PNG, WebP, MP3 o M4A.`
      );
    }

    const folder = input.folder ?? spec.folder;
    if (folder !== spec.folder) {
      throw new ApiError(
        400,
        "INVALID_FOLDER",
        `El archivo ${spec.canonicalMime} no corresponde a la carpeta ${folder}`
      );
    }

    const originalExt = path.extname(input.originalName).toLowerCase();
    if (originalExt && !EXT_TO_MIME[originalExt]) {
      throw new ApiError(400, "INVALID_EXTENSION", "Extensión de archivo no permitida");
    }

    const maxBytes =
      folder === "images" ? MEDIA_LIMITS.maxImageBytes : MEDIA_LIMITS.maxAudioBytes;
    if (input.buffer.byteLength === 0 || input.buffer.byteLength > maxBytes) {
      const limitMb = Math.round(maxBytes / (1024 * 1024));
      throw new ApiError(
        400,
        "FILE_TOO_LARGE",
        `El archivo debe pesar entre 1 byte y ${limitMb} MB`
      );
    }

    const key = `${folder}/${randomUUID()}.${spec.ext}`;
    const targetPath = this.resolveSafePath(key);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, input.buffer);

    return {
      key,
      url: this.getPublicUrl(key),
      size: input.buffer.byteLength,
      mimeType: spec.canonicalMime
    };
  }

  async stat(key: string): Promise<StorageStat | null> {
    const sanitized = sanitizeStorageKey(key);
    if (!sanitized) {
      return null;
    }
    const targetPath = this.resolveSafePath(sanitized);
    try {
      const info = await fs.stat(targetPath);
      if (!info.isFile()) {
        return null;
      }
      const ext = path.extname(sanitized).toLowerCase();
      return {
        key: sanitized,
        size: info.size,
        mimeType: EXT_TO_MIME[ext] ?? "application/octet-stream"
      };
    } catch {
      return null;
    }
  }

  async readRange(key: string, start: number, end: number): Promise<Buffer> {
    const targetPath = this.resolveSafePath(key);
    const length = Math.max(0, end - start + 1);
    const handle = await fs.open(targetPath, "r");
    try {
      const buffer = Buffer.alloc(length);
      const { bytesRead } = await handle.read(buffer, 0, length, start);
      return bytesRead === length ? buffer : buffer.subarray(0, bytesRead);
    } finally {
      await handle.close();
    }
  }

  async delete(key: string): Promise<void> {
    const sanitized = sanitizeStorageKey(key);
    if (!sanitized) {
      return;
    }
    const targetPath = this.resolveSafePath(sanitized);
    await fs.rm(targetPath, { force: true });
  }
}

export function getStorageService(overrideDir?: string): StorageService {
  const dir = overrideDir || process.env.UPLOAD_DIR || "./uploads";
  return new LocalDiskStorage(dir);
}
