import Foundation

struct StationSettings: Codable, Sendable, Equatable {
    let id: String
    let stationName: String
    let slogan: String
    let streamUrl: String
    let nowPlayingUrl: String
    let phone: String?
    let whatsapp: String?
    let address: String?
    let showListenerCount: Bool

    static let `default` = StationSettings(
        id: "default",
        stationName: "Radio del Camino | MICAPA",
        slogan: "Conectándote Con El Cielo",
        streamUrl: "https://hoststream.micapa.net/listen/radiomicapa/radio.mp3",
        nowPlayingUrl: "https://hoststream.micapa.net/api/nowplaying/radiomicapa",
        phone: "+504 2772-0872",
        whatsapp: "+504 2772-0872",
        address: "Comayagua, Honduras",
        showListenerCount: true
    )
}

struct StationEnvelope: Codable, Sendable {
    let station: StationSettings
}

struct ParsedNowPlaying: Sendable, Equatable {
    let stationName: String
    let isOnline: Bool
    let isLive: Bool
    let streamerName: String?
    let listenersCurrent: Int
    let title: String
    let artist: String
    let artworkUrl: String?
}

struct ActiveAd: Codable, Identifiable, Sendable, Equatable {
    let id: String
    let sponsorName: String
    let title: String
    let imageUrl: String
    let placement: String
    let actionType: String
    let actionValue: String
    let startsAt: String
    let endsAt: String
}

struct ActiveAdsEnvelope: Codable, Sendable {
    let ads: [ActiveAd]
}

struct EventItem: Codable, Identifiable, Sendable, Equatable {
    let id: String
    let title: String
    let description: String
    let type: String
    let dayOfWeek: String?
    let eventDate: String?
    let location: String?
    let imageUrl: String?
    let isPublished: Bool
    let createdAt: String
}

struct EventsEnvelope: Codable, Sendable {
    let events: [EventItem]
}

struct PastorMessageItem: Codable, Identifiable, Sendable, Equatable {
    let id: String
    let title: String
    let slug: String
    let category: String
    let author: String
    let body: String
    let coverImageUrl: String?
    let audioUrl: String?
    let videoUrl: String?
    let isFeatured: Bool
    let isPublished: Bool
    let publishedAt: String
}

struct MessagesEnvelope: Codable, Sendable {
    let messages: [PastorMessageItem]
}

struct PublicUser: Codable, Identifiable, Sendable, Equatable {
    let id: String
    let email: String
    let name: String
    let phone: String?
    let role: String
    let createdAt: String
    let updatedAt: String
}

struct AuthResponse: Codable, Sendable {
    let token: String
    let user: PublicUser
}

struct MeEnvelope: Codable, Sendable {
    let user: PublicUser
}

struct PushNotificationItem: Codable, Identifiable, Sendable, Equatable {
    let id: String
    let title: String
    let body: String
    let category: String?
    let targetScreen: String?
    let targetId: String?
    let sentCount: Int
    let sentAt: String

    var resolvedCategory: String {
        guard let category, !category.isEmpty else { return "PUSH" }
        return category
    }
}

struct NotificationsEnvelope: Codable, Sendable {
    let notifications: [PushNotificationItem]
}

struct DeviceRegisterResponse: Codable, Sendable {
    struct Device: Codable, Sendable {
        let id: String
        let platform: String
        let userId: String?
        let lastActiveAt: String
    }
    let device: Device
}

struct AdminPushResponse: Codable, Sendable {
    struct Result: Codable, Sendable {
        let notificationId: String
        let sentCount: Int
        let removedTokensCount: Int
    }
    let result: Result
}

struct APIErrorEnvelope: Codable, Sendable {
    struct Detail: Codable, Sendable {
        let code: String?
        let message: String?
    }
    let error: Detail?
}

enum AzuraCastParser {
    private struct RawPayload: Decodable {
        struct Station: Decodable { let name: String? }
        struct Listeners: Decodable { let current: Int? }
        struct Live: Decodable {
            let is_live: Bool?
            let streamer_name: String?
            let art: String?
        }
        struct Song: Decodable {
            let title: String?
            let artist: String?
            let text: String?
            let art: String?
        }
        struct NowPlaying: Decodable {
            let song: Song?
        }

        let station: Station?
        let listeners: Listeners?
        let live: Live?
        let now_playing: NowPlaying?
        let is_online: Bool?
    }

    static func parse(data: Data, fallbackStationName: String) -> ParsedNowPlaying {
        let raw = try? JSONDecoder().decode(RawPayload.self, from: data)
        let stationName = clean(raw?.station?.name) ?? fallbackStationName
        let isOnline = raw?.is_online ?? false
        let isLive = raw?.live?.is_live ?? false
        let streamerName = clean(raw?.live?.streamer_name)
        let listenersCurrent = max(0, raw?.listeners?.current ?? 0)

        var artist = clean(raw?.now_playing?.song?.artist)
        var title = stripLeadingDash(clean(raw?.now_playing?.song?.title) ?? "")
        let rawText = stripLeadingDash(clean(raw?.now_playing?.song?.text) ?? "")

        if artist == nil, let range = rawText.range(of: " - ") {
            let candidateArtist = String(rawText[..<range.lowerBound]).trimmingCharacters(in: .whitespaces)
            let candidateTitle = String(rawText[range.upperBound...]).trimmingCharacters(in: .whitespaces)
            if !candidateArtist.isEmpty && !candidateTitle.isEmpty {
                artist = candidateArtist
                title = candidateTitle
            }
        }

        if title.isEmpty {
            title = rawText.isEmpty ? stationName : rawText
        }
        if artist == nil {
            artist = (isLive ? streamerName : nil) ?? stationName
        }

        let liveArt = clean(raw?.live?.art)
        let songArt = clean(raw?.now_playing?.song?.art)
        let artworkUrl = (isLive ? liveArt : nil) ?? songArt

        return ParsedNowPlaying(
            stationName: stationName,
            isOnline: isOnline,
            isLive: isLive,
            streamerName: streamerName,
            listenersCurrent: listenersCurrent,
            title: title,
            artist: artist ?? stationName,
            artworkUrl: artworkUrl
        )
    }

    private static func clean(_ value: String?) -> String? {
        guard let value else { return nil }
        let normalized = value
            .precomposedStringWithCanonicalMapping
            .replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression)
            .trimmingCharacters(in: .whitespacesAndNewlines)
        return normalized.isEmpty ? nil : normalized
    }

    private static func stripLeadingDash(_ value: String) -> String {
        if value.hasPrefix("- ") {
            return String(value.dropFirst(2)).trimmingCharacters(in: .whitespaces)
        }
        if value.hasPrefix("-") {
            return String(value.dropFirst(1)).trimmingCharacters(in: .whitespaces)
        }
        return value
    }
}

enum AdActionHelper {
    static let defaultWhatsAppMessage = "Hola, vi su anuncio en Radio MICAPA"

    static func buildURL(actionType: String, actionValue: String, message: String = defaultWhatsAppMessage) -> URL? {
        let trimmed = actionValue.trimmingCharacters(in: .whitespacesAndNewlines)
        switch actionType {
        case "WHATSAPP":
            if trimmed.lowercased().hasPrefix("http://") || trimmed.lowercased().hasPrefix("https://") {
                return URL(string: trimmed)
            }
            let digits = trimmed.filter(\.isNumber)
            let encoded = message.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? ""
            return URL(string: "https://wa.me/\(digits)?text=\(encoded)")
        case "PHONE":
            let prefix = trimmed.hasPrefix("+") ? "+" : ""
            let digits = trimmed.filter(\.isNumber)
            return URL(string: "tel:\(prefix)\(digits)")
        default:
            if trimmed.lowercased().hasPrefix("http://") || trimmed.lowercased().hasPrefix("https://") {
                return URL(string: trimmed)
            }
            return URL(string: "https://\(trimmed)")
        }
    }

    static func actionLabel(for actionType: String) -> String {
        switch actionType {
        case "WHATSAPP": return "WhatsApp"
        case "PHONE": return "Llamar"
        default: return "Visitar"
        }
    }
}
