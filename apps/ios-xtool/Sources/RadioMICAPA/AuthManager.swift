import Foundation
import Observation

@MainActor
@Observable
final class AuthManager {
    var user: PublicUser?
    var isLoading = true

    init() {
        Task {
            await hydrateSession()
        }
    }

    func hydrateSession() async {
        isLoading = true
        defer { isLoading = false }
        guard KeychainStore.loadToken() != nil else {
            user = nil
            return
        }
        do {
            user = try await APIClient.shared.fetchMe()
        } catch {
            KeychainStore.clearToken()
            user = nil
        }
    }

    func signIn(email: String, password: String) async throws {
        let res = try await APIClient.shared.login(email: email, password: password)
        KeychainStore.saveToken(res.token)
        user = res.user
    }

    func signUp(name: String, email: String, password: String, phone: String?) async throws {
        let res = try await APIClient.shared.register(name: name, email: email, password: password, phone: phone)
        KeychainStore.saveToken(res.token)
        user = res.user
    }

    func signOut() {
        KeychainStore.clearToken()
        user = nil
    }

    func deleteAccount() async throws {
        try await APIClient.shared.deleteMe()
        KeychainStore.clearToken()
        user = nil
    }
}
