import {
  fetchActiveAds,
  fetchEvents,
  fetchMessages,
  type ActiveAd,
  type EventItem,
  type PastorMessageItem
} from "./api";

interface ContentCacheState {
  events: EventItem[];
  feedAds: ActiveAd[];
  bannerAds: ActiveAd[];
  messages: PastorMessageItem[];
  hasLoadedEvents: boolean;
  hasLoadedMessages: boolean;
}

const cache: ContentCacheState = {
  events: [],
  feedAds: [],
  bannerAds: [],
  messages: [],
  hasLoadedEvents: false,
  hasLoadedMessages: false
};

let inFlightEventsPromise: Promise<{ events: EventItem[]; feedAds: ActiveAd[] }> | null = null;
let inFlightMessagesPromise: Promise<PastorMessageItem[]> | null = null;
let inFlightBannerAdsPromise: Promise<ActiveAd[]> | null = null;

export function getCachedEvents(): EventItem[] {
  return cache.events;
}

export function getCachedFeedAds(): ActiveAd[] {
  return cache.feedAds;
}

export function getCachedBannerAds(): ActiveAd[] {
  return cache.bannerAds;
}

export function getCachedMessages(): PastorMessageItem[] {
  return cache.messages;
}

export function hasLoadedEventsCache(): boolean {
  return cache.hasLoadedEvents;
}

export function hasLoadedMessagesCache(): boolean {
  return cache.hasLoadedMessages;
}

export async function refreshEventsAndFeedAds(): Promise<{
  events: EventItem[];
  feedAds: ActiveAd[];
}> {
  if (inFlightEventsPromise) {
    return inFlightEventsPromise;
  }

  inFlightEventsPromise = (async () => {
    const [events, feedAds] = await Promise.all([
      fetchEvents({ limit: 100 }),
      fetchActiveAds("FEED_CARD").catch(() => cache.feedAds)
    ]);
    cache.events = events;
    cache.feedAds = feedAds;
    cache.hasLoadedEvents = true;
    return { events, feedAds };
  })();

  try {
    return await inFlightEventsPromise;
  } finally {
    inFlightEventsPromise = null;
  }
}

export async function refreshMessagesCache(): Promise<PastorMessageItem[]> {
  if (inFlightMessagesPromise) {
    return inFlightMessagesPromise;
  }

  inFlightMessagesPromise = (async () => {
    const messages = await fetchMessages({ limit: 100 });
    cache.messages = messages;
    cache.hasLoadedMessages = true;
    return messages;
  })();

  try {
    return await inFlightMessagesPromise;
  } finally {
    inFlightMessagesPromise = null;
  }
}

export async function refreshBannerAdsCache(): Promise<ActiveAd[]> {
  if (inFlightBannerAdsPromise) {
    return inFlightBannerAdsPromise;
  }

  inFlightBannerAdsPromise = (async () => {
    const bannerAds = await fetchActiveAds("PLAYER_BANNER");
    cache.bannerAds = bannerAds;
    return bannerAds;
  })();

  try {
    return await inFlightBannerAdsPromise;
  } finally {
    inFlightBannerAdsPromise = null;
  }
}

export async function prefetchAppContent(): Promise<void> {
  await Promise.allSettled([
    refreshBannerAdsCache(),
    refreshEventsAndFeedAds(),
    refreshMessagesCache()
  ]);
}
