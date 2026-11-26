import { describe, expect, it } from "vitest";
import {
  AD_IMPRESSION_COOLDOWN_MS,
  createAdImpressionTracker
} from "./adDeduplication";

describe("createAdImpressionTracker", () => {
  it("deduplicates impressions within 5-minute cooldown per ad", () => {
    const tracker = createAdImpressionTracker(AD_IMPRESSION_COOLDOWN_MS);
    const t0 = 1_000_000;

    expect(tracker.shouldTrack("ad_1", t0)).toBe(true);
    expect(tracker.shouldTrack("ad_1", t0 + 60_000)).toBe(false);
    expect(tracker.shouldTrack("ad_2", t0 + 60_000)).toBe(true);
    expect(tracker.shouldTrack("ad_1", t0 + AD_IMPRESSION_COOLDOWN_MS)).toBe(true);

    tracker.reset();
    expect(tracker.shouldTrack("ad_1", t0 + 60_000)).toBe(true);
  });
});
