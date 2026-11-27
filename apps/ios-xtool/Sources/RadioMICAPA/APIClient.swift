import Foundation

enum APIClientError: LocalizedError, Sendable {
    case invalidURL
    case serverError(status: Int, message: String)

    var errorDescription: String? {
        switch self {
        case .invalidURL:
            return "Dirección de servidor inválida."
        case let .serverError(_, message):
            return message
        }
    }
}

@MainActor
final class APIClient {
    static let shared = APIClient()
    private static let baseURLKey = "micapa_api_base_url"
    static let defaultBaseURL = "http://10.0.1.16:3000"

    var baseURLString: String {
        get {
            let stored = UserDefaults.standard.string(forKey: Self.baseURLKey)?
                .trimmingCharacters(in: .whitespacesAndNewlines)
            if let stored, !stored.isEmpty {
                return stored.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
            }
            return Self.defaultBaseURL
        }
        set {
            let cleaned = newValue
                .trimmingCharacters(in: .whitespacesAndNewlines)
                .trimmingCharacters(in: CharacterSet(charactersIn: "/"))
            UserDefaults.standard.set(cleaned.isEmpty ? Self.defaultBaseURL : cleaned, forKey: Self.baseURLKey)
        }
    }

    func resolveMediaURL(_ path: String?) -> URL? {
        guard let raw = path?.trimmingCharacters(in: .whitespacesAndNewlines), !raw.isEmpty else {
            return nil
        }
        if raw.lowercased().hasPrefix("http://") || raw.lowercased().hasPrefix("https://") {
            return URL(string: raw)
        }
        let normalized = raw.hasPrefix("/") ? raw : "/\(raw)"
        return URL(string: "\(baseURLString)\(normalized)")
    }

    private func request<T: Decodable>(
        path: String,
        method: String = "GET",
        body: Data? = nil,
        timeout: TimeInterval = 12
    ) async throws -> T {
        guard let url = URL(string: "\(baseURLString)\(path)") else {
            throw APIClientError.invalidURL
        }

        var req = URLRequest(url: url, timeoutInterval: timeout)
        req.httpMethod = method
        if body != nil {
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.httpBody = body
        }
        if let token = KeychainStore.loadToken() {
            req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        let (data, response) = try await URLSession.shared.data(for: req)
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard (200...299).contains(status) else {
            let envelope = try? JSONDecoder().decode(APIErrorEnvelope.self, from: data)
            let message = envelope?.error?.message ?? "Error \(status) del servidor."
            throw APIClientError.serverError(status: status, message: message)
        }
        return try JSONDecoder().decode(T.self, from: data)
    }

    func checkHealth() async -> Bool {
        guard let url = URL(string: "\(baseURLString)/api/v1/health") else { return false }
        var req = URLRequest(url: url, timeoutInterval: 5)
        req.httpMethod = "GET"
        do {
            let (_, response) = try await URLSession.shared.data(for: req)
            let code = (response as? HTTPURLResponse)?.statusCode ?? 0
            return (200...299).contains(code)
        } catch {
            return false
        }
    }

    func fetchStation() async throws -> StationSettings {
        let res: StationEnvelope = try await request(path: "/api/v1/station", timeout: 6)
        return res.station
    }

    func fetchNowPlaying(from urlString: String, fallbackStationName: String) async throws -> ParsedNowPlaying {
        guard let url = URL(string: urlString) else {
            throw APIClientError.invalidURL
        }
        var req = URLRequest(url: url, timeoutInterval: 8)
        req.cachePolicy = .reloadIgnoringLocalCacheData
        let (data, _) = try await URLSession.shared.data(for: req)
        return AzuraCastParser.parse(data: data, fallbackStationName: fallbackStationName)
    }

    func fetchActiveAds(placement: String) async throws -> [ActiveAd] {
        let encoded = placement.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? placement
        let res: ActiveAdsEnvelope = try await request(path: "/api/v1/ads/active?placement=\(encoded)")
        return res.ads
    }

    func trackAd(id: String, type: String) async {
        struct TrackBody: Encodable { let type: String }
        guard let data = try? JSONEncoder().encode(TrackBody(type: type)),
              let url = URL(string: "\(baseURLString)/api/v1/ads/\(id)/track") else {
            return
        }
        var req = URLRequest(url: url, timeoutInterval: 6)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = data
        _ = try? await URLSession.shared.data(for: req)
    }

    func fetchEvents(type: String? = nil) async throws -> [EventItem] {
        let query = type.map { "?type=\($0)&limit=50" } ?? "?limit=50"
        let res: EventsEnvelope = try await request(path: "/api/v1/events\(query)")
        return res.events
    }

    func fetchMessages() async throws -> [PastorMessageItem] {
        let res: MessagesEnvelope = try await request(path: "/api/v1/messages?limit=50")
        return res.messages
    }

    func login(email: String, password: String) async throws -> AuthResponse {
        struct LoginBody: Encodable {
            let email: String
            let password: String
            let client: String
        }
        let body = try JSONEncoder().encode(LoginBody(email: email, password: password, client: "mobile"))
        return try await request(path: "/api/v1/auth/login", method: "POST", body: body)
    }

    func register(name: String, email: String, password: String, phone: String?) async throws -> AuthResponse {
        struct RegisterBody: Encodable {
            let name: String
            let email: String
            let password: String
            let phone: String?
            let client: String
        }
        let body = try JSONEncoder().encode(
            RegisterBody(name: name, email: email, password: password, phone: phone, client: "mobile")
        )
        return try await request(path: "/api/v1/auth/register", method: "POST", body: body)
    }

    func fetchMe() async throws -> PublicUser {
        let res: MeEnvelope = try await request(path: "/api/v1/auth/me")
        return res.user
    }

    func deleteMe() async throws {
        struct OkResponse: Decodable { let ok: Bool }
        let _: OkResponse = try await request(path: "/api/v1/auth/me", method: "DELETE")
    }

    func registerDevice(token: String, platform: String = "ios") async throws -> DeviceRegisterResponse.Device {
        struct Body: Encodable {
            let expoPushToken: String
            let platform: String
        }
        let body = try JSONEncoder().encode(Body(expoPushToken: token, platform: platform))
        let res: DeviceRegisterResponse = try await request(
            path: "/api/v1/devices/register",
            method: "POST",
            body: body
        )
        return res.device
    }

    func fetchRecentNotifications(since: String? = nil) async throws -> [PushNotificationItem] {
        var path = "/api/v1/notifications/recent"
        if let since, !since.isEmpty,
           let encoded = since.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) {
            path += "?since=\(encoded)"
        }
        let res: NotificationsEnvelope = try await request(path: path, timeout: 8)
        return res.notifications
    }

    func sendAdminPush(
        title: String,
        body: String,
        category: String = "PUSH",
        targetScreen: String? = nil
    ) async throws -> AdminPushResponse.Result {
        struct Body: Encodable {
            let title: String
            let body: String
            let category: String
            let targetScreen: String?
        }
        let payload = try JSONEncoder().encode(
            Body(title: title, body: body, category: category, targetScreen: targetScreen)
        )
        let res: AdminPushResponse = try await request(
            path: "/api/v1/admin/push",
            method: "POST",
            body: payload
        )
        return res.result
    }
}
