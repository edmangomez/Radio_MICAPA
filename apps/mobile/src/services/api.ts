import type {
  AdActionType,
  AdPlacement,
  EventType,
  PublicUser,
  StationConfig
} from "@micapa/shared";
import { getApiBaseUrl } from "../config/env";
import { getStoredToken } from "./tokenStore";

export class MobileApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "MobileApiError";
    this.status = status;
  }
}

export interface ActiveAd {
  id: string;
  sponsorName: string;
  title: string;
  imageUrl: string;
  placement: AdPlacement;
  actionType: AdActionType;
  actionValue: string;
  startsAt: string;
  endsAt: string;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  type: EventType;
  dayOfWeek: string | null;
  eventDate: string | null;
  location: string | null;
  imageUrl: string | null;
  isPublished: boolean;
  createdAt: string;
}

export interface PastorMessageItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  author: string;
  body: string;
  coverImageUrl: string | null;
  audioUrl: string | null;
  videoUrl: string | null;
  isFeatured: boolean;
  isPublished: boolean;
  publishedAt: string;
}

interface ErrorPayload {
  error?: {
    message?: string;
  };
}

export async function mobileFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const token = await getStoredToken();
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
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
    const errPayload = parsed as ErrorPayload | null;
    throw new MobileApiError(
      response.status,
      errPayload?.error?.message || `Error ${response.status} de conexión`
    );
  }

  return parsed as T;
}

export async function fetchStationSettings(): Promise<StationConfig> {
  const res = await mobileFetch<{ station: StationConfig }>("/api/v1/station");
  return res.station;
}

export async function fetchActiveAds(placement?: AdPlacement): Promise<ActiveAd[]> {
  const query = placement ? `?placement=${encodeURIComponent(placement)}` : "";
  const res = await mobileFetch<{ ads: ActiveAd[] }>(`/api/v1/ads/active${query}`);
  return res.ads;
}

export async function trackAdEvent(
  adId: string,
  type: "impression" | "click"
): Promise<void> {
  await mobileFetch(`/api/v1/ads/${encodeURIComponent(adId)}/track`, {
    method: "POST",
    body: JSON.stringify({ type })
  });
}

export async function fetchEvents(params?: {
  type?: EventType;
  dayOfWeek?: string;
  limit?: number;
}): Promise<EventItem[]> {
  const search = new URLSearchParams();
  if (params?.type) search.set("type", params.type);
  if (params?.dayOfWeek) search.set("dayOfWeek", params.dayOfWeek);
  if (params?.limit) search.set("limit", String(params.limit));
  const qs = search.toString();
  const res = await mobileFetch<{ events: EventItem[] }>(
    `/api/v1/events${qs ? `?${qs}` : ""}`
  );
  return res.events;
}

export async function fetchEventById(id: string): Promise<EventItem> {
  const res = await mobileFetch<{ event: EventItem }>(
    `/api/v1/events/${encodeURIComponent(id)}`
  );
  return res.event;
}

export async function fetchMessages(params?: {
  category?: string;
  q?: string;
  limit?: number;
}): Promise<PastorMessageItem[]> {
  const search = new URLSearchParams();
  if (params?.category) search.set("category", params.category);
  if (params?.q) search.set("q", params.q);
  if (params?.limit) search.set("limit", String(params.limit));
  const qs = search.toString();
  const res = await mobileFetch<{ messages: PastorMessageItem[] }>(
    `/api/v1/messages${qs ? `?${qs}` : ""}`
  );
  return res.messages;
}

export async function fetchMessageById(id: string): Promise<PastorMessageItem> {
  const res = await mobileFetch<{ message: PastorMessageItem }>(
    `/api/v1/messages/${encodeURIComponent(id)}`
  );
  return res.message;
}

export async function loginListener(
  email: string,
  password: string
): Promise<{ token: string; user: PublicUser }> {
  return mobileFetch("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password, client: "mobile" })
  });
}

export async function registerListener(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<{ token: string; user: PublicUser }> {
  return mobileFetch("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({ ...input, client: "mobile" })
  });
}

export async function fetchCurrentUser(): Promise<PublicUser> {
  const res = await mobileFetch<{ user: PublicUser }>("/api/v1/auth/me");
  return res.user;
}

export async function changeListenerPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await mobileFetch("/api/v1/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword })
  });
}

export async function deleteListenerAccount(): Promise<void> {
  await mobileFetch("/api/v1/auth/me", {
    method: "DELETE"
  });
}
