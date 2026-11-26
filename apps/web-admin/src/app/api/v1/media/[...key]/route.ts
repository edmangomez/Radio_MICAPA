import { NextResponse } from "next/server";
import {
  getStorageService,
  parseByteRange,
  sanitizeStorageKey
} from "@/lib/storage";

async function serveMedia(
  request: Request,
  context: { params: Promise<{ key: string[] }> },
  headOnly: boolean
): Promise<NextResponse> {
  const { key: segments } = await context.params;
  const rawKey = segments.join("/");
  const safeKey = sanitizeStorageKey(rawKey);
  if (!safeKey) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Archivo no encontrado" } },
      { status: 404 }
    );
  }

  const storage = getStorageService();
  const stat = await storage.stat(safeKey);
  if (!stat) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Archivo no encontrado" } },
      { status: 404 }
    );
  }

  const baseHeaders: Record<string, string> = {
    "Content-Type": stat.mimeType,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable"
  };

  const rangeHeader = request.headers.get("range");
  if (rangeHeader) {
    const parsedRange = parseByteRange(rangeHeader, stat.size);
    if (parsedRange === "unsatisfiable") {
      return new NextResponse(null, {
        status: 416,
        headers: {
          ...baseHeaders,
          "Content-Range": `bytes */${stat.size}`
        }
      });
    }

    if (parsedRange !== null) {
      const { start, end } = parsedRange;
      const chunkLength = end - start + 1;
      const headers = {
        ...baseHeaders,
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Content-Length": String(chunkLength)
      };

      if (headOnly) {
        return new NextResponse(null, { status: 206, headers });
      }

      const slice = await storage.readRange(safeKey, start, end);
      return new NextResponse(new Uint8Array(slice), { status: 206, headers });
    }
  }

  const fullHeaders = {
    ...baseHeaders,
    "Content-Length": String(stat.size)
  };

  if (headOnly) {
    return new NextResponse(null, { status: 200, headers: fullHeaders });
  }

  const body =
    stat.size === 0 ? Buffer.alloc(0) : await storage.readRange(safeKey, 0, stat.size - 1);
  return new NextResponse(new Uint8Array(body), { status: 200, headers: fullHeaders });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ key: string[] }> }
): Promise<NextResponse> {
  return serveMedia(request, context, false);
}

export async function HEAD(
  request: Request,
  context: { params: Promise<{ key: string[] }> }
): Promise<NextResponse> {
  return serveMedia(request, context, true);
}
