import SwiftUI

enum BellStyle {
    case lightCard
    case darkNav
}

struct NotificationBellButton: View {
    @Environment(NotificationManager.self) private var notifications
    var style: BellStyle = .lightCard
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            ZStack(alignment: .topTrailing) {
                if style == .lightCard {
                    Image(systemName: notifications.unreadCount > 0 ? "bell.badge.fill" : "bell.fill")
                        .font(.system(size: 16, weight: .bold))
                        .foregroundStyle(MICAPAColor.royalBlue)
                        .frame(width: 40, height: 40)
                        .background(MICAPAColor.softBlue, in: RoundedRectangle(cornerRadius: 12))
                } else {
                    Image(systemName: notifications.unreadCount > 0 ? "bell.badge.fill" : "bell.fill")
                        .font(.system(size: 17, weight: .semibold))
                        .foregroundStyle(MICAPAColor.white)
                        .frame(width: 34, height: 34)
                }

                if notifications.unreadCount > 0 {
                    Text(notifications.unreadCount > 9 ? "9+" : "\(notifications.unreadCount)")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(MICAPAColor.white)
                        .padding(.horizontal, 5)
                        .padding(.vertical, 1)
                        .background(MICAPAColor.orange)
                        .clipShape(Capsule())
                        .offset(x: 4, y: -3)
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
            List {
                statusBanner
                    .listRowInsets(EdgeInsets(top: 12, leading: 16, bottom: 6, trailing: 16))
                    .listRowSeparator(.hidden)
                    .listRowBackground(Color.clear)

                if notifications.notifications.isEmpty {
                    emptyState
                        .listRowInsets(EdgeInsets(top: 16, leading: 16, bottom: 16, trailing: 16))
                        .listRowSeparator(.hidden)
                        .listRowBackground(Color.clear)
                } else {
                    ForEach(notifications.notifications) { item in
                        notificationCard(item)
                            .listRowInsets(EdgeInsets(top: 6, leading: 16, bottom: 6, trailing: 16))
                            .listRowSeparator(.hidden)
                            .listRowBackground(Color.clear)
                            .swipeActions(edge: .trailing, allowsFullSwipe: true) {
                                Button(role: .destructive) {
                                    notifications.deleteNotification(id: item.id)
                                } label: {
                                    Label("Borrar", systemImage: "trash")
                                }
                            }
                    }
                }
            }
            .listStyle(.plain)
            .scrollContentBackground(.hidden)
            .background(MICAPAColor.canvas)
            .navigationTitle("Notificaciones")
            .navigationBarTitleDisplayMode(.inline)
            .toolbarBackground(MICAPAColor.royalBlue, for: .navigationBar)
            .toolbarBackground(.visible, for: .navigationBar)
            .toolbarColorScheme(.dark, for: .navigationBar)
            .toolbar {
                if !notifications.notifications.isEmpty {
                    ToolbarItem(placement: .topBarLeading) {
                        Button("Borrar todo") {
                            notifications.deleteAllNotifications()
                        }
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(Color.red.opacity(0.95))
                    }
                }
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
            .buttonStyle(.plain)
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
        let style = CategoryStyle.forKey(item.resolvedCategory)

        return HStack(spacing: 0) {
            style.accent
                .frame(width: 5)

            VStack(alignment: .leading, spacing: 8) {
                HStack(spacing: 8) {
                    HStack(spacing: 5) {
                        Image(systemName: style.icon)
                            .font(.system(size: 11, weight: .bold))
                        Text(style.label)
                            .font(.caption2.weight(.bold))
                    }
                    .foregroundStyle(style.text)
                    .padding(.horizontal, 9)
                    .padding(.vertical, 4)
                    .background(style.softBg, in: Capsule())
                    .overlay(Capsule().stroke(style.border, lineWidth: 1))

                    Spacer()

                    Text(formatSentDate(item.sentAt))
                        .font(.caption2)
                        .foregroundStyle(MICAPAColor.mutedText)

                    Button {
                        notifications.deleteNotification(id: item.id)
                    } label: {
                        Image(systemName: "trash")
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(Color.red.opacity(0.8))
                            .frame(width: 28, height: 28)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Borrar notificación")
                }

                Text(item.title)
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(MICAPAColor.navy)

                Text(item.body)
                    .font(.subheadline)
                    .foregroundStyle(Color(red: 30 / 255, green: 41 / 255, blue: 59 / 255))
                    .fixedSize(horizontal: false, vertical: true)
            }
            .padding(14)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(MICAPAColor.white)
        .clipShape(RoundedRectangle(cornerRadius: 14))
        .overlay(
            RoundedRectangle(cornerRadius: 14)
                .stroke(style.border, lineWidth: 1)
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
