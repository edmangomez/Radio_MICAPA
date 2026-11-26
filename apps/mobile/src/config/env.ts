import Constants from "expo-constants";

const DEFAULT_API_URL = "https://api.micapa.net";

export function getApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  const fromExtra = (Constants.expoConfig?.extra as { apiUrl?: unknown } | undefined)?.apiUrl;
  const raw =
    (typeof fromEnv === "string" && fromEnv.trim()) ||
    (typeof fromExtra === "string" && fromExtra.trim()) ||
    DEFAULT_API_URL;

  return raw.replace(/\/+$/, "");
}

export function resolveMediaUrl(
  url: string | null | undefined,
  baseUrl: string = getApiBaseUrl()
): string | null {
  if (!url) {
    return null;
  }
  const trimmed = url.trim();
  if (!trimmed) {
    return null;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${normalizedBase}${normalizedPath}`;
}
