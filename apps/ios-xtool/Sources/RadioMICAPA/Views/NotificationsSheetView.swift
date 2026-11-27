import SwiftUI

struct NotificationBellButton: View {
    @Environment(NotificationManager.self) private var notifications
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            ZStack(alignment: .topTrailing) {
                Image(systemName: notifications.unreadCount > 0 ? "bell.badge.fill" : "bell.fill")
                    .font(.system(size: 17, weight: .semibold))
                    .foregroundStyle(MICAPAColor.white)
                    .frame(width: 34, height: 34)

                if notifications.unreadCount > 0 {
                    Text(notifications.unreadCount > 9 ? "9+" : "\(notifications.unreadCount)")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(MICAPAColor.navy)
                        .padding(.horizontal, 5)
                        .padding(.vertical, 1)
                        .background(MICAPAColor.amber)
                        .clipShape(Capsule())
                        .offset(x: 4, y: -2)
                }
            }
        }
        .accessibilityLabel("Notificaciones")
    }
}

struct NotificationsSheetView: View {
    @Environment(NotificationManager.self) private var notifications
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 12) {
                    statusBanner

                    if notifications.notifications.isEmpty {
                        emptyState
                    } else {
                        ForEach(notifications.notifications) { item in
                            notificationCard(item)
                        }
                    }
                }
                .padding(16)
            }
            .background(MICAPAColor.cream)
            .navigationTitle("Notificaciones")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Cerrar") {
                        dismiss()
                    }
                    .fontWeight(.semibold)
                    .foregroundStyle(MICAPAColor.amber)
                }
            }
            .refreshable {
                await notifications.registerCurrentDevice()
                await notifications.syncNotifications(showLocalBannersForNew: false)
                notifications.markAllRead()
            }
        }
        .preferredColorScheme(.light)
        .task {
            await notifications.syncNotifications(showLocalBannersForNew: false)
            notifications.markAllRead()
        }
    }

    private var statusBanner: some View {
        HStack(spacing: 10) {
            Circle()
                .fill(notifications.isRegistered ? Color.green : MICAPAColor.amber)
                .frame(width: 9, height: 9)

            VStack(alignment: .leading, spacing: 2) {
                Text(notifications.isRegistered ? "Dispositivo sincronizado para avisos" : "Sincronizando registro de avisos...")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(MICAPAColor.navy)

                if notifications.authorizationStatus == .denied {
                    Text("Activa los permisos de notificación en Ajustes de iPhone para ver banners.")
                        .font(.caption2)
                        .foregroundStyle(MICAPAColor.mutedText)
                } else if let error = notifications.lastError, !error.isEmpty {
                    Text(error)
                        .font(.caption2)
                        .foregroundStyle(Color.red)
                }
            }

            Spacer()

            Button("Actualizar") {
                Task {
                    await notifications.registerCurrentDevice()
                    await notifications.syncNotifications(showLocalBannersForNew: false)
                    notifications.markAllRead()
                }
            }
            .font(.caption.weight(.semibold))
            .foregroundStyle(MICAPAColor.blue)
        }
        .padding(12)
        .background(MICAPAColor.white)
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .overlay(
            RoundedRectangle(cornerRadius: 12)
                .stroke(MICAPAColor.border, lineWidth: 1)
        )
    }

    private var emptyState: some View {
        VStack(spacing: 8) {
            Image(systemName: "bell.slash")
                .font(.largeTitle)
                .foregroundStyle(MICAPAColor.mutedText)
            Text("Sin notificaciones recientes")
                .font(.headline)
                .foregroundStyle(MICAPAColor.navy)
            Text("Los avisos y mensajes urgentes enviados desde el panel aparecerán aquí.")
                .font(.subheadline)
                .foregroundStyle(MICAPAColor.mutedText)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 48)
    }

    private func notificationCard(_ item: PushNotificationItem) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .top) {
                Text(item.title)
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(MICAPAColor.navy)
                Spacer()
                Text(formatSentDate(item.sentAt))
                    .font(.caption2)
                    .foregroundStyle(MICAPAColor.mutedText)
            }

            Text(item.body)
                .font(.subheadline)
                .foregroundStyle(Color(red: 30 / 255, green: 41 / 255, blue: 59 / 255))
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(MICAPAColor.white)
        .clipShape(RoundedRectangle(cornerRadius: 14))
        .overlay(
            RoundedRectangle(cornerRadius: 14)
                .stroke(MICAPAColor.border, lineWidth: 1)
        )
    }

    private func formatSentDate(_ iso: String) -> String {
        let isoFormatter = ISO8601DateFormatter()
        isoFormatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let date = isoFormatter.date(from: iso) ?? ISO8601DateFormatter().date(from: iso)
        guard let date else { return "" }
        let display = DateFormatter()
        display.locale = Locale(identifier: "es_HN")
        display.dateStyle = .short
        display.timeStyle = .short
        return display.string(from: date)
    }
}
