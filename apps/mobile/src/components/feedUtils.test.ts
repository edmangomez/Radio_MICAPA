import { describe, expect, it } from "vitest";
import type { ActiveAd } from "../services/api";
import { interleaveAdsIntoFeed } from "./feedUtils";

const sampleAds: ActiveAd[] = [
  {
    id: "ad_1",
    sponsorName: "Sponsor 1",
    title: "Promo 1",
    imageUrl: "/api/v1/media/images/1.png",
    placement: "FEED_CARD",
    actionType: "WHATSAPP",
    actionValue: "+50499887766",
    startsAt: "2026-11-01T00:00:00Z",
    endsAt: "2026-12-30T00:00:00Z"
  },
  {
    id: "ad_2",
    sponsorName: "Sponsor 2",
    title: "Promo 2",
    imageUrl: "/api/v1/media/images/2.png",
    placement: "FEED_CARD",
    actionType: "URL",
    actionValue: "https://micapa.net",
    startsAt: "2026-11-01T00:00:00Z",
    endsAt: "2026-12-30T00:00:00Z"
  }
];

describe("interleaveAdsIntoFeed", () => {
  it("interleaves a FEED_CARD ad after every 4 feed items cycling through ads", () => {
    const events = Array.from({ length: 9 }, (_, i) => ({ id: `e_${i + 1}` }));
    const result = interleaveAdsIntoFeed(events, sampleAds, 4);

    expect(result).toHaveLength(11);
    expect(result[4]).toMatchObject({ kind: "ad", ad: { id: "ad_1" } });
    expect(result[9]).toMatchObject({ kind: "ad", ad: { id: "ad_2" } });
  });

  it("still appends first FEED_CARD ad when fewer than 4 items exist", () => {
    const oneEvent = [{ id: "e_1" }];
    const withOne = interleaveAdsIntoFeed(oneEvent, sampleAds, 4);
    expect(withOne).toHaveLength(2);
    expect(withOne[1]).toMatchObject({ kind: "ad", ad: { id: "ad_1" } });

    const withZero = interleaveAdsIntoFeed([], sampleAds, 4);
    expect(withZero).toHaveLength(1);
    expect(withZero[0]).toMatchObject({ kind: "ad", ad: { id: "ad_1" } });
  });

  it("returns only items when ads list is empty", () => {
    const events = [{ id: "e_1" }, { id: "e_2" }];
    const result = interleaveAdsIntoFeed(events, [], 4);
    expect(result).toHaveLength(2);
    expect(result.every((entry) => entry.kind === "item")).toBe(true);
  });
});
