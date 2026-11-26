export const AD_IMPRESSION_COOLDOWN_MS = 5 * 60 * 1000;

export interface AdImpressionTracker {
  shouldTrack: (adId: string, now?: number) => boolean;
  reset: () => void;
}

export function createAdImpressionTracker(
  cooldownMs: number = AD_IMPRESSION_COOLDOWN_MS
): AdImpressionTracker {
  const lastTrackedByAd = new Map<string, number>();

  return {
    shouldTrack(adId: string, now: number = Date.now()): boolean {
      const previous = lastTrackedByAd.get(adId);
      if (previous !== undefined && now - previous < cooldownMs) {
        return false;
      }
      lastTrackedByAd.set(adId, now);
      return true;
    },
    reset(): void {
      lastTrackedByAd.clear();
    }
  };
}

export const adImpressionTracker = createAdImpressionTracker();
