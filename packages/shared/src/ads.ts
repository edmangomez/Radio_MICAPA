import { DEFAULT_WHATSAPP_AD_MESSAGE } from "./constants";
import type { AdActionType } from "./schemas";

export type AdLifecycleStatus = "ACTIVE" | "SCHEDULED" | "EXPIRED" | "PAUSED";

/**
 * Builds an executable deep link / external URL for a sponsor ad action.
 */
export function buildAdActionUrl(
  actionType: AdActionType,
  actionValue: string,
  whatsappMessage: string = DEFAULT_WHATSAPP_AD_MESSAGE
): string {
  const trimmed = actionValue.trim();

  if (actionType === "WHATSAPP") {
    if (/^https?:\/\//i.test(trimmed)) {
      const url = new URL(trimmed);
      if (!url.searchParams.has("text") && whatsappMessage.trim().length > 0) {
        url.searchParams.set("text", whatsappMessage);
      }
      return url.toString();
    }
    const digits = trimmed.replace(/\D+/g, "");
    const base = `https://wa.me/${digits}`;
    return whatsappMessage.trim().length > 0
      ? `${base}?text=${encodeURIComponent(whatsappMessage)}`
      : base;
  }

  if (actionType === "PHONE") {
    const hasPlus = trimmed.startsWith("+");
    const digits = trimmed.replace(/\D+/g, "");
    return `tel:${hasPlus ? "+" : ""}${digits}`;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

/**
 * Calculates Click-Through Rate percentage rounded to 2 decimals.
 */
export function calculateCtr(impressions: number, clicks: number): number {
  if (!Number.isFinite(impressions) || impressions <= 0 || !Number.isFinite(clicks) || clicks <= 0) {
    return 0;
  }
  return Number(((clicks / impressions) * 100).toFixed(2));
}

export interface AdWindowInput {
  isActive: boolean;
  startsAt: Date | string;
  endsAt: Date | string;
}

export function isAdCurrentlyActive(ad: AdWindowInput, now: Date = new Date()): boolean {
  if (!ad.isActive) {
    return false;
  }
  const start = ad.startsAt instanceof Date ? ad.startsAt : new Date(ad.startsAt);
  const end = ad.endsAt instanceof Date ? ad.endsAt : new Date(ad.endsAt);
  return start <= now && now <= end;
}

export function getAdLifecycleStatus(
  ad: AdWindowInput,
  now: Date = new Date()
): AdLifecycleStatus {
  if (!ad.isActive) {
    return "PAUSED";
  }
  const start = ad.startsAt instanceof Date ? ad.startsAt : new Date(ad.startsAt);
  const end = ad.endsAt instanceof Date ? ad.endsAt : new Date(ad.endsAt);
  if (now < start) {
    return "SCHEDULED";
  }
  if (now > end) {
    return "EXPIRED";
  }
  return "ACTIVE";
}

/**
 * Generates a URL-safe slug from Spanish or English titles.
 */
export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
