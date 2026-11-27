import type { ActiveAd } from "../services/api";

export type FeedListItem<T> =
  | { kind: "item"; key: string; item: T }
  | { kind: "ad"; key: string; ad: ActiveAd };

export function interleaveAdsIntoFeed<T extends { id: string }>(
  items: T[],
  ads: ActiveAd[],
  every: number = 4
): FeedListItem<T>[] {
  const result: FeedListItem<T>[] = [];
  const interval = every >= 1 ? every : 4;
  let adIndex = 0;

  items.forEach((item, index) => {
    result.push({
      kind: "item",
      key: `item-${item.id}`,
      item
    });

    if (ads.length > 0 && (index + 1) % interval === 0) {
      const ad = ads[adIndex % ads.length];
      if (ad) {
        result.push({
          kind: "ad",
          key: `ad-${ad.id}-${index}`,
          ad
        });
        adIndex += 1;
      }
    }
  });

  if (ads.length > 0 && adIndex === 0) {
    const ad = ads[0];
    if (ad) {
      result.push({
        kind: "ad",
        key: `ad-${ad.id}-tail`,
        ad
      });
    }
  }

  return result;
}
