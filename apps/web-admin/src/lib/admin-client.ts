export class ClientApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ClientApiError";
    this.status = status;
  }
}

interface ErrorEnvelope {
  error?: {
    message?: string;
  };
}

export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...init,
    credentials: "include",
    headers
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errBody = parsed as ErrorEnvelope | null;
    const message =
      errBody?.error?.message ||
      `Error ${response.status} al procesar la solicitud`;
    throw new ClientApiError(response.status, message);
  }

  return parsed as T;
}

export interface UploadedFileResponse {
  file: {
    key: string;
    url: string;
    size: number;
    mimeType: string;
  };
}

export async function uploadMediaFile(
  file: File,
  folder: "images" | "audio"
): Promise<UploadedFileResponse["file"]> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);

  const res = await apiFetch<UploadedFileResponse>("/api/v1/admin/uploads", {
    method: "POST",
    body: formData
  });
  return res.file;
}

export function toDatetimeLocalValue(input: string | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatShortDate(input: string | Date | null | undefined): string {
  if (!input) {
    return "Sin fecha";
  }
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return "Fecha inválida";
  }
  return new Intl.DateTimeFormat("es-HN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
}
