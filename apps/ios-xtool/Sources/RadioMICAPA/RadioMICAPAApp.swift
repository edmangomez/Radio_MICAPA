import SwiftUI
import UIKit

@MainActor
final class AppDelegate: NSObject, UIApplicationDelegate {
    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
        NotificationManager.shared.registerBackgroundRefresh()
        return true
    }
}

@main
struct RadioMICAPAApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) private var appDelegate
    @Environment(\.scenePhase) private var scenePhase
    @AppStorage("micapa_dark_mode") private var isDarkMode = false
    @State private var audio = RadioAudioManager()
    @State private var auth = AuthManager()
    @State private var notifications = NotificationManager.shared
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
                .preferredColorScheme(isDarkMode ? .dark : .light)
                .onAppear {
                    Self.applyWindowColorScheme(isDark: isDarkMode)
                }
                .onChange(of: isDarkMode) { _, newValue in
                    Self.applyWindowColorScheme(isDark: newValue)
                }
                .onChange(of: scenePhase) { _, newPhase in
                    switch newPhase {
                    case .active:
                        Self.applyWindowColorScheme(isDark: isDarkMode)
                        notifications.scheduleBackgroundRefresh()
                        Task {
                            await notifications.syncNotifications(showLocalBannersForNew: true)
                        }
                    case .background:
                        notifications.handleEnteredBackground()
                    default:
                        break
                    }
                }
        }
    }

    @MainActor
    private static func applyWindowColorScheme(isDark: Bool) {
        let style: UIUserInterfaceStyle = isDark ? .dark : .light
        for scene in UIApplication.shared.connectedScenes {
            guard let windowScene = scene as? UIWindowScene else { continue }
            for window in windowScene.windows {
                window.overrideUserInterfaceStyle = style
            }
        }
    }

    @MainActor
    private static func configureNavigationAndTabAppearance() {
        let royalBlue = UIColor(red: 11 / 255, green: 59 / 255, blue: 140 / 255, alpha: 1)
        let orange = UIColor(red: 240 / 255, green: 110 / 255, blue: 0 / 255, alpha: 1)
        let slate = UIColor(red: 203 / 255, green: 213 / 255, blue: 225 / 255, alpha: 1)

        let navAppearance = UINavigationBarAppearance()
        navAppearance.configureWithOpaqueBackground()
        navAppearance.backgroundColor = royalBlue
        navAppearance.shadowColor = UIColor.white.withAlphaComponent(0.12)
        navAppearance.titleTextAttributes = [.foregroundColor: UIColor.white]
        navAppearance.largeTitleTextAttributes = [.foregroundColor: UIColor.white]

        let navProxy = UINavigationBar.appearance()
        navProxy.standardAppearance = navAppearance
        navProxy.scrollEdgeAppearance = navAppearance
        navProxy.compactAppearance = navAppearance
        navProxy.tintColor = orange

        let tabAppearance = UITabBarAppearance()
        tabAppearance.configureWithOpaqueBackground()
        tabAppearance.backgroundColor = royalBlue
        tabAppearance.shadowColor = UIColor.white.withAlphaComponent(0.14)

        let normalAttrs: [NSAttributedString.Key: Any] = [.foregroundColor: slate]
        let selectedAttrs: [NSAttributedString.Key: Any] = [.foregroundColor: orange]
        for layout in [
            tabAppearance.stackedLayoutAppearance,
            tabAppearance.inlineLayoutAppearance,
            tabAppearance.compactInlineLayoutAppearance
        ] {
            layout.normal.iconColor = slate
            layout.normal.titleTextAttributes = normalAttrs
            layout.selected.iconColor = orange
            layout.selected.titleTextAttributes = selectedAttrs
        }

        let tabProxy = UITabBar.appearance()
        tabProxy.standardAppearance = tabAppearance
        tabProxy.scrollEdgeAppearance = tabAppearance
    }
}
