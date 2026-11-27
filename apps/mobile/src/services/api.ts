import type {
  AdActionType,
  AdPlacement,
  EventType,
  PublicUser,
  PushCategory,
  PushTargetScreen,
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

// ---- Devices & Push ----

export async function registerDeviceToken(
  expoPushToken: string,
  platform: "ios" | "android"
): Promise<void> {
  await mobileFetch("/api/v1/devices/register", {
    method: "POST",
    body: JSON.stringify({ expoPushToken, platform })
  });
}

// ---- Admin API (EDITOR / SUPER_ADMIN) ----

export interface AdminAdItem extends ActiveAd {
  isActive: boolean;
  impressionsCount: number;
  clicksCount: number;
  ctr: number;
  status: "ACTIVE" | "SCHEDULED" | "EXPIRED" | "PAUSED";
}

export interface AdminStats {
  devices: {
    total: number;
    ios: number;
    android: number;
    active7d: number;
    active30d: number;
  };
  listenersCount: number;
  eventsCount: number;
  messagesCount: number;
  ads: {
    total: number;
    active: number;
    totalImpressions: number;
    totalClicks: number;
    overallCtr: number;
  };
}

export interface RecentNotificationItem {
  id: string;
  title: string;
  body: string;
  category?: PushCategory;
  targetScreen: string | null;
  targetId: string | null;
  sentCount: number;
  sentAt: string;
}

export async function fetchRecentNotifications(): Promise<RecentNotificationItem[]> {
  const res = await mobileFetch<{ notifications: RecentNotificationItem[] }>(
    "/api/v1/notifications/recent"
  );
  return res.notifications;
}

export interface PushHistoryItem {
  id: string;
  title: string;
  body: string;
  category?: PushCategory;
  targetScreen: string | null;
  targetId: string | null;
  sentCount: number;
  sentAt: string;
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const res = await mobileFetch<{ stats: AdminStats }>("/api/v1/admin/stats");
  return res.stats;
}

export async function fetchAdminEvents(): Promise<EventItem[]> {
  const res = await mobileFetch<{ events: EventItem[] }>("/api/v1/admin/events");
  return res.events;
}

export async function createAdminEvent(input: {
  title: string;
  description: string;
  type: EventType;
  dayOfWeek?: string | null;
  location?: string | null;
  imageUrl?: string | null;
  isPublished: boolean;
  sendPush: boolean;
}): Promise<{ event: EventItem; pushSentCount?: number; pushWarning?: string }> {
  return mobileFetch("/api/v1/admin/events", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function fetchAdminMessages(): Promise<PastorMessageItem[]> {
  const res = await mobileFetch<{ messages: PastorMessageItem[] }>(
    "/api/v1/admin/messages"
  );
  return res.messages;
}

export async function createAdminMessage(input: {
  title: string;
  category: string;
  author: string;
  body: string;
  coverImageUrl?: string | null;
  videoUrl?: string | null;
  isFeatured: boolean;
  isPublished: boolean;
  sendPush: boolean;
}): Promise<{
  message: PastorMessageItem;
  pushSentCount?: number;
  pushWarning?: string;
}> {
  return mobileFetch("/api/v1/admin/messages", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function fetchAdminAds(): Promise<AdminAdItem[]> {
  const res = await mobileFetch<{ ads: AdminAdItem[] }>("/api/v1/admin/ads");
  return res.ads;
}

export async function toggleAdminAdActive(
  id: string,
  isActive: boolean
): Promise<AdminAdItem> {
  const res = await mobileFetch<{ ad: AdminAdItem }>(
    `/api/v1/admin/ads/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ isActive })
    }
  );
  return res.ad;
}

export async function fetchAdminPushHistory(): Promise<PushHistoryItem[]> {
  const res = await mobileFetch<{ notifications: PushHistoryItem[] }>(
    "/api/v1/admin/push"
  );
  return res.notifications;
}

export async function sendAdminPush(input: {
  title: string;
  body: string;
  category?: PushCategory;
  targetScreen?: PushTargetScreen | null;
  targetId?: string | null;
}): Promise<{ notificationId: string; sentCount: number; removedTokensCount: number }> {
  const res = await mobileFetch<{
    result: { notificationId: string; sentCount: number; removedTokensCount: number };
  }>("/api/v1/admin/push", {
    method: "POST",
    body: JSON.stringify(input)
  });
  return res.result;
}

export async function uploadMobileImage(asset: {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
}): Promise<string> {
  const formData = new FormData();
  const fileName = asset.fileName || `upload-${Date.now()}.jpg`;
  const mimeType = asset.mimeType || "image/jpeg";

  formData.append("file", {
    uri: asset.uri,
    name: fileName,
    type: mimeType
  } as unknown as Blob);
  formData.append("folder", "images");

  const res = await mobileFetch<{ file: { url: string } }>(
    "/api/v1/admin/uploads",
    {
      method: "POST",
      body: formData
    }
  );
  return res.file.url;
}
