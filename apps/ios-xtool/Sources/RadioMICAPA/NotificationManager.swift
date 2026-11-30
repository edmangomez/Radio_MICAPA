@preconcurrency import BackgroundTasks
import Foundation
import Observation
import UIKit
@preconcurrency import UserNotifications

private struct UncheckedSendableTask: @unchecked Sendable {
    let value: BGAppRefreshTask
}

private final class ForegroundNotificationDelegate: NSObject, UNUserNotificationCenterDelegate, Sendable {
    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification
    ) async -> UNNotificationPresentationOptions {
        [.banner, .sound, .list]
    }
}

@MainActor
@Observable
final class NotificationManager {
    static let shared = NotificationManager()
    static let backgroundRefreshTaskId = "net.micapa.radio.notifications.refresh"

    var notifications: [PushNotificationItem] = []
    var unreadCount: Int = 0
    var isRegistered: Bool = false
    var isSyncing: Bool = false
    var authorizationStatus: UNAuthorizationStatus = .notDetermined
    var lastError: String?

    private let tokenDefaultsKey = "micapa_native_push_token"
    private let seenIdsKey = "micapa_seen_notification_ids"
    private let readIdsKey = "micapa_read_notification_ids"
    private let dismissedIdsKey = "micapa_dismissed_notification_ids"
    private let initializedKey = "micapa_notifications_initialized"

    private let delegate = ForegroundNotificationDelegate()
    private var hasStarted = false
    private var backgroundTaskRegistered = false
    private var backgroundTaskId: UIBackgroundTaskIdentifier = .invalid
    private var pollingTask: Task<Void, Never>?

    var deviceToken: String {
        if let existing = UserDefaults.standard.string(forKey: tokenDefaultsKey),
           existing.hasPrefix("micapa-ios:"),
           existing.count >= 16 {
            return existing
        }
        let created = "micapa-ios:\(UUID().uuidString.lowercased())"
        UserDefaults.standard.set(created, forKey: tokenDefaultsKey)
        return created
    }

    func registerBackgroundRefresh() {
        guard !backgroundTaskRegistered else { return }
        backgroundTaskRegistered = true

        BGTaskScheduler.shared.register(
            forTaskWithIdentifier: Self.backgroundRefreshTaskId,
            using: nil
        ) { task in
            guard let refreshTask = task as? BGAppRefreshTask else {
                task.setTaskCompleted(success: false)
                return
            }
            let wrapped = UncheckedSendableTask(value: refreshTask)
            Task { @MainActor in
                await NotificationManager.shared.handleBackgroundRefresh(task: wrapped.value)
            }
        }
    }

    func scheduleBackgroundRefresh() {
        let request = BGAppRefreshTaskRequest(identifier: Self.backgroundRefreshTaskId)
        request.earliestBeginDate = Date(timeIntervalSinceNow: 15 * 60)
        try? BGTaskScheduler.shared.submit(request)
    }

    func handleEnteredBackground() {
        scheduleBackgroundRefresh()
        endActiveBackgroundTask()
        backgroundTaskId = UIApplication.shared.beginBackgroundTask(withName: "micapa-notif-sync") {
            Task { @MainActor in
                NotificationManager.shared.endActiveBackgroundTask()
            }
        }
        Task { @MainActor in
            _ = await self.syncNotifications(showLocalBannersForNew: true)
            self.endActiveBackgroundTask()
        }
    }

    private func endActiveBackgroundTask() {
        guard backgroundTaskId != .invalid else { return }
        let taskId = backgroundTaskId
        backgroundTaskId = .invalid
        UIApplication.shared.endBackgroundTask(taskId)
    }

    private func handleBackgroundRefresh(task: BGAppRefreshTask) async {
        scheduleBackgroundRefresh()
        let syncTask = Task { @MainActor in
            await self.syncNotifications(showLocalBannersForNew: true)
        }
        task.expirationHandler = {
            syncTask.cancel()
        }
        let ok = await syncTask.value
        task.setTaskCompleted(success: ok)
    }

    func start() async {
        guard !hasStarted else { return }
        hasStarted = true

        let center = UNUserNotificationCenter.current()
        center.delegate = delegate
        await refreshAuthorizationStatus()
        await requestPermissionIfNeeded()
        await registerCurrentDevice()
        _ = await syncNotifications(showLocalBannersForNew: false)
        scheduleBackgroundRefresh()

        pollingTask?.cancel()
        pollingTask = Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(10))
                guard !Task.isCancelled, let self else { break }
                _ = await self.syncNotifications(showLocalBannersForNew: true)
            }
        }
    }

    func refreshAuthorizationStatus() async {
        let settings = await UNUserNotificationCenter.current().notificationSettings()
        authorizationStatus = settings.authorizationStatus
    }

    func requestPermissionIfNeeded() async {
        let center = UNUserNotificationCenter.current()
        let settings = await center.notificationSettings()
        authorizationStatus = settings.authorizationStatus
        guard settings.authorizationStatus == .notDetermined else { return }
        _ = try? await center.requestAuthorization(options: [.alert, .sound, .badge])
        await refreshAuthorizationStatus()
    }

    func registerCurrentDevice() async {
        do {
            _ = try await APIClient.shared.registerDevice(token: deviceToken, platform: "ios")
            isRegistered = true
            lastError = nil
        } catch {
            isRegistered = false
            lastError = error.localizedDescription
        }
    }

    @discardableResult
    func syncNotifications(showLocalBannersForNew: Bool = true) async -> Bool {
        guard !isSyncing else { return true }
        isSyncing = true
        defer { isSyncing = false }

        UNUserNotificationCenter.current().delegate = delegate

        do {
            let fetched = try await APIClient.shared.fetchRecentNotifications()
            let dismissedSet = loadIdSet(forKey: dismissedIdsKey)
            let visible = fetched.filter { !dismissedSet.contains($0.id) }
            notifications = visible
            lastError = nil

            var seenSet = loadIdSet(forKey: seenIdsKey)
            let readSet = loadIdSet(forKey: readIdsKey)
            let wasInitialized = UserDefaults.standard.bool(forKey: initializedKey)

            unreadCount = visible.filter { !readSet.contains($0.id) }.count

            if !wasInitialized {
                for item in visible {
                    seenSet.insert(item.id)
                }
                saveIdSet(seenSet, forKey: seenIdsKey)
                UserDefaults.standard.set(true, forKey: initializedKey)
            } else {
                let unseen = visible.filter { !seenSet.contains($0.id) }
                if showLocalBannersForNew && !unseen.isEmpty {
                    for item in unseen.reversed() {
                        await scheduleLocalNotification(for: item)
                        seenSet.insert(item.id)
                    }
                    saveIdSet(seenSet, forKey: seenIdsKey)
                } else if !unseen.isEmpty {
                    for item in unseen {
                        seenSet.insert(item.id)
                    }
                    saveIdSet(seenSet, forKey: seenIdsKey)
                }
            }

            try? await UNUserNotificationCenter.current().setBadgeCount(unreadCount)
            return true
        } catch {
            lastError = error.localizedDescription
            return false
        }
    }

    func markAllRead() {
        var readSet = loadIdSet(forKey: readIdsKey)
        for item in notifications {
            readSet.insert(item.id)
        }
        saveIdSet(readSet, forKey: readIdsKey)
        unreadCount = 0
        Task {
            try? await UNUserNotificationCenter.current().setBadgeCount(0)
        }
    }

    func deleteNotification(id: String) {
        var dismissedSet = loadIdSet(forKey: dismissedIdsKey)
        dismissedSet.insert(id)
        saveIdSet(dismissedSet, forKey: dismissedIdsKey)

        notifications.removeAll { $0.id == id }
        let readSet = loadIdSet(forKey: readIdsKey)
        unreadCount = notifications.filter { !readSet.contains($0.id) }.count

        UNUserNotificationCenter.current()
            .removeDeliveredNotifications(withIdentifiers: ["micapa-push-\(id)"])
        let updatedUnread = unreadCount
        Task {
            try? await UNUserNotificationCenter.current().setBadgeCount(updatedUnread)
        }
    }

    func deleteAllNotifications() {
        var dismissedSet = loadIdSet(forKey: dismissedIdsKey)
        for item in notifications {
            dismissedSet.insert(item.id)
        }
        saveIdSet(dismissedSet, forKey: dismissedIdsKey)

        notifications = []
        unreadCount = 0
        UNUserNotificationCenter.current().removeAllDeliveredNotifications()
        Task {
            try? await UNUserNotificationCenter.current().setBadgeCount(0)
        }
    }

    private func scheduleLocalNotification(for item: PushNotificationItem) async {
        let center = UNUserNotificationCenter.current()
        let settings = await center.notificationSettings()
        guard settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional else {
            return
        }

        let content = UNMutableNotificationContent()
        content.title = item.title
        content.subtitle = CategoryStyle.forKey(item.resolvedCategory).label
        content.body = item.body
        content.sound = .default
        content.badge = NSNumber(value: max(1, unreadCount))
        content.threadIdentifier = "micapa-\(item.resolvedCategory.lowercased())"
        if let screen = item.targetScreen {
            content.userInfo = ["targetScreen": screen]
        }

        let request = UNNotificationRequest(
            identifier: "micapa-push-\(item.id)",
            content: content,
            trigger: nil
        )
        try? await center.add(request)
    }

    private func loadIdSet(forKey key: String) -> Set<String> {
        Set(UserDefaults.standard.stringArray(forKey: key) ?? [])
    }

    private func saveIdSet(_ set: Set<String>, forKey key: String) {
        let trimmed = Array(set.prefix(200))
        UserDefaults.standard.set(trimmed, forKey: key)
    }
}
