import SwiftUI
import UIKit

@main
struct RadioMICAPAApp: App {
    @Environment(\.scenePhase) private var scenePhase
    @State private var audio = RadioAudioManager()
    @State private var auth = AuthManager()
    @State private var notifications = NotificationManager()
    @State private var content = ContentStore()

    init() {
        MainActor.assumeIsolated {
            Self.configureNavigationAndTabAppearance()
        }
    }

    var body: some Scene {
        WindowGroup {
            RootTabView()
                .environment(audio)
                .environment(auth)
                .environment(notifications)
                .environment(content)
                .preferredColorScheme(.light)
                .onChange(of: scenePhase) { _, newPhase in
                    if newPhase == .active {
                        Task {
                            await notifications.syncNotifications(showLocalBannersForNew: true)
                        }
                    }
                }
        }
    }

    @MainActor
    private static func configureNavigationAndTabAppearance() {
        let navy = UIColor(red: 11 / 255, green: 20 / 255, blue: 38 / 255, alpha: 1)
        let amber = UIColor(red: 245 / 255, green: 158 / 255, blue: 11 / 255, alpha: 1)
        let slate = UIColor(red: 203 / 255, green: 213 / 255, blue: 225 / 255, alpha: 1)

        let navAppearance = UINavigationBarAppearance()
        navAppearance.configureWithOpaqueBackground()
        navAppearance.backgroundColor = navy
        navAppearance.shadowColor = UIColor.white.withAlphaComponent(0.12)
        navAppearance.titleTextAttributes = [.foregroundColor: UIColor.white]
        navAppearance.largeTitleTextAttributes = [.foregroundColor: UIColor.white]

        let navProxy = UINavigationBar.appearance()
        navProxy.standardAppearance = navAppearance
        navProxy.scrollEdgeAppearance = navAppearance
        navProxy.compactAppearance = navAppearance
        navProxy.tintColor = amber

        let tabAppearance = UITabBarAppearance()
        tabAppearance.configureWithOpaqueBackground()
        tabAppearance.backgroundColor = navy
        tabAppearance.shadowColor = UIColor.white.withAlphaComponent(0.14)

        let normalAttrs: [NSAttributedString.Key: Any] = [.foregroundColor: slate]
        let selectedAttrs: [NSAttributedString.Key: Any] = [.foregroundColor: amber]
        for layout in [
            tabAppearance.stackedLayoutAppearance,
            tabAppearance.inlineLayoutAppearance,
            tabAppearance.compactInlineLayoutAppearance
        ] {
            layout.normal.iconColor = slate
            layout.normal.titleTextAttributes = normalAttrs
            layout.selected.iconColor = amber
            layout.selected.titleTextAttributes = selectedAttrs
        }

        let tabProxy = UITabBar.appearance()
        tabProxy.standardAppearance = tabAppearance
        tabProxy.scrollEdgeAppearance = tabAppearance
    }
}
