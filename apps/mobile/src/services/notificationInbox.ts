import * as SecureStore from "expo-secure-store";
import type { RecentNotificationItem } from "./api";

const DISMISSED_KEY = "micapa_dismissed_notifications";
const READ_KEY = "micapa_read_notifications";
const MAX_STORED_IDS = 40;

async function loadIdList(key: string): Promise<string[]> {
  try {
    const raw = await SecureStore.getItemAsync(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((v): v is string => typeof v === "string");
  } catch {
    return [];
  }
}

async function saveIdList(key: string, ids: string[]): Promise<void> {
  try {
    const unique = Array.from(new Set(ids)).slice(-MAX_STORED_IDS);
    await SecureStore.setItemAsync(key, JSON.stringify(unique));
  } catch {
    // Ignore storage failures on unsupported environments
  }
}

export function filterVisibleNotifications(
  items: RecentNotificationItem[],
  dismissedIds: ReadonlySet<string>
): RecentNotificationItem[] {
  return items.filter((item) => !dismissedIds.has(item.id));
}

export function countUnreadNotifications(
  items: RecentNotificationItem[],
  dismissedIds: ReadonlySet<string>,
  readIds: ReadonlySet<string>
): number {
  return items.filter((item) => !dismissedIds.has(item.id) && !readIds.has(item.id)).length;
}

export async function loadDismissedIds(): Promise<Set<string>> {
  return new Set(await loadIdList(DISMISSED_KEY));
}

export async function loadReadIds(): Promise<Set<string>> {
  return new Set(await loadIdList(READ_KEY));
}

export async function dismissNotificationId(id: string): Promise<Set<string>> {
  const existing = await loadIdList(DISMISSED_KEY);
  const next = [...existing, id];
  await saveIdList(DISMISSED_KEY, next);
  return new Set(next.slice(-MAX_STORED_IDS));
}

export async function dismissAllNotificationIds(ids: string[]): Promise<Set<string>> {
  const existing = await loadIdList(DISMISSED_KEY);
  const next = [...existing, ...ids];
  await saveIdList(DISMISSED_KEY, next);
  return new Set(next.slice(-MAX_STORED_IDS));
}

export async function markNotificationIdsRead(ids: string[]): Promise<Set<string>> {
  const existing = await loadIdList(READ_KEY);
  const next = [...existing, ...ids];
  await saveIdList(READ_KEY, next);
  return new Set(next.slice(-MAX_STORED_IDS));
}
