import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function jsonOk<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json(data, { status: 200, ...init });
}

export function jsonCreated<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json(data, { status: 201, ...init });
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  details?: unknown
): NextResponse {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {})
      }
    },
    { status }
  );
}

/**
 * Parses and validates a JSON request body against a Zod schema.
 */
export async function parseJsonBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError(400, "INVALID_JSON", "El cuerpo de la solicitud no es JSON válido");
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Datos de entrada inválidos",
      parsed.error.flatten()
    );
  }
  return parsed.data;
}

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export function parsePagination(
  url: string | URL,
  defaultLimit: number = 20,
  maxLimit: number = 100
): PaginationParams {
  const parsedUrl = typeof url === "string" ? new URL(url) : url;
  const pageRaw = Number.parseInt(parsedUrl.searchParams.get("page") ?? "1", 10);
  const limitRaw = Number.parseInt(
    parsedUrl.searchParams.get("limit") ?? String(defaultLimit),
    10
  );

  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? pageRaw : 1;
  const limit =
    Number.isFinite(limitRaw) && limitRaw >= 1 ? Math.min(limitRaw, maxLimit) : defaultLimit;

  return {
    page,
    limit,
    skip: (page - 1) * limit
  };
}

interface PrismaKnownErrorLike {
  code?: unknown;
  meta?: unknown;
}

export function handleRouteError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return jsonError(error.status, error.code, error.message, error.details);
  }

  if (error instanceof ZodError) {
    return jsonError(
      400,
      "VALIDATION_ERROR",
      error.issues[0]?.message ?? "Datos inválidos",
      error.flatten()
    );
  }

  const maybePrisma = error as PrismaKnownErrorLike;
  if (typeof maybePrisma?.code === "string") {
    if (maybePrisma.code === "P2002") {
      return jsonError(409, "CONFLICT", "Ya existe un registro con ese identificador o correo");
    }
    if (maybePrisma.code === "P2025") {
      return jsonError(404, "NOT_FOUND", "Recurso no encontrado");
    }
  }

  console.error("Unhandled API route error:", error);
  return jsonError(500, "INTERNAL_ERROR", "Error interno del servidor");
}
