import Foundation
import Observation

@MainActor
@Observable
final class ContentStore {
    var allEvents: [EventItem] = []
    var feedAds: [ActiveAd] = []
    var bannerAds: [ActiveAd] = []
    var messages: [PastorMessageItem] = []

    var hasLoadedEvents = false
    var hasLoadedMessages = false
    var isRefreshingEvents = false
    var isRefreshingMessages = false
    var eventsError: String?
    var messagesError: String?

    private let eventsCacheKey = "micapa_cache_events_v1"
    private let feedAdsCacheKey = "micapa_cache_feed_ads_v1"
    private let bannerAdsCacheKey = "micapa_cache_banner_ads_v1"
    private let messagesCacheKey = "micapa_cache_messages_v1"

    init() {
        if let cachedEvents: [EventItem] = loadCached(forKey: eventsCacheKey) {
            allEvents = cachedEvents
            hasLoadedEvents = true
        }
        if let cachedFeedAds: [ActiveAd] = loadCached(forKey: feedAdsCacheKey) {
            feedAds = cachedFeedAds
        }
        if let cachedBannerAds: [ActiveAd] = loadCached(forKey: bannerAdsCacheKey) {
            bannerAds = cachedBannerAds
        }
        if let cachedMessages: [PastorMessageItem] = loadCached(forKey: messagesCacheKey) {
            messages = cachedMessages
            hasLoadedMessages = true
        }
    }

    func events(for filterRawValue: String) -> [EventItem] {
        guard filterRawValue != "ALL" else { return allEvents }
        return allEvents.filter { $0.type == filterRawValue }
    }

    func prefetchAll() async {
        await withTaskGroup(of: Void.self) { group in
            group.addTask { await self.refreshBannerAds() }
            group.addTask { await self.refreshEventsAndAds(forceError: false) }
            group.addTask { await self.refreshMessages(forceError: false) }
        }
    }

    func refreshBannerAds() async {
        if let ads = try? await APIClient.shared.fetchActiveAds(placement: "PLAYER_BANNER") {
            bannerAds = ads
            saveCached(ads, forKey: bannerAdsCacheKey)
        }
    }

    func refreshEventsAndAds(forceError: Bool = false) async {
        guard !isRefreshingEvents else { return }
        isRefreshingEvents = true
        defer { isRefreshingEvents = false }

        eventsError = nil
        do {
            async let evts = APIClient.shared.fetchEvents(type: nil)
            async let ads = APIClient.shared.fetchActiveAds(placement: "FEED_CARD")
            let fetchedEvents = try await evts
            let fetchedAds = (try? await ads) ?? feedAds
            allEvents = fetchedEvents
            feedAds = fetchedAds
            hasLoadedEvents = true
            saveCached(fetchedEvents, forKey: eventsCacheKey)
            saveCached(fetchedAds, forKey: feedAdsCacheKey)
        } catch {
            if forceError || (allEvents.isEmpty && feedAds.isEmpty) {
                eventsError = "No se pudo conectar al servidor (\(APIClient.shared.baseURLString))."
            }
        }
    }

    func refreshMessages(forceError: Bool = false) async {
        guard !isRefreshingMessages else { return }
        isRefreshingMessages = true
        defer { isRefreshingMessages = false }

        messagesError = nil
        do {
            let fetched = try await APIClient.shared.fetchMessages()
            messages = fetched
            hasLoadedMessages = true
            saveCached(fetched, forKey: messagesCacheKey)
        } catch {
            if forceError || messages.isEmpty {
                messagesError = "No se pudo conectar al servidor (\(APIClient.shared.baseURLString))."
            }
        }
    }

    private func loadCached<T: Decodable>(forKey key: String) -> T? {
        guard let data = UserDefaults.standard.data(forKey: key) else { return nil }
        return try? JSONDecoder().decode(T.self, from: data)
    }

    private func saveCached<T: Encodable>(_ value: T, forKey key: String) {
        guard let data = try? JSONEncoder().encode(value) else { return }
        UserDefaults.standard.set(data, forKey: key)
    }
}
