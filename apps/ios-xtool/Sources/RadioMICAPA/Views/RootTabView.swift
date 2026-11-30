import SwiftUI

struct RootTabView: View {
    @Environment(RadioAudioManager.self) private var audio
    @Environment(NotificationManager.self) private var notifications
    @Environment(ContentStore.self) private var content
    @AppStorage("micapa_dark_mode") private var isDarkMode = false
    @State private var selectedTab = 0

    var body: some View {
        ZStack(alignment: .bottom) {
            ZStack {
                RadioTabView()
                    .opacity(selectedTab == 0 ? 1 : 0)
                    .allowsHitTesting(selectedTab == 0)
                    .zIndex(selectedTab == 0 ? 1 : 0)

                EventsTabView()
                    .opacity(selectedTab == 1 ? 1 : 0)
                    .allowsHitTesting(selectedTab == 1)
                    .zIndex(selectedTab == 1 ? 1 : 0)

                MessagesTabView()
                    .opacity(selectedTab == 2 ? 1 : 0)
                    .allowsHitTesting(selectedTab == 2)
                    .zIndex(selectedTab == 2 ? 1 : 0)

                ProfileTabView()
                    .opacity(selectedTab == 3 ? 1 : 0)
                    .allowsHitTesting(selectedTab == 3)
                    .zIndex(selectedTab == 3 ? 1 : 0)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)

            VStack(spacing: 8) {
                if audio.mode != .idle && !(audio.mode == .live && selectedTab == 0) {
                    miniPlayerBar
                }

                HStack(alignment: .bottom, spacing: 10) {
                    floatingDock
                    themeToggleButton
                }
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 6)
        }
        .preferredColorScheme(isDarkMode ? .dark : .light)
        .task {
            async let startNotifications: Void = notifications.start()
            async let prefetchContent: Void = content.prefetchAll()
            _ = await (startNotifications, prefetchContent)
        }
    }

    private var floatingDock: some View {
        ZStack(alignment: .top) {
            RoundedRectangle(cornerRadius: 6)
                .fill(MICAPAColor.dockBg)
                .frame(width: 60, height: 10)
                .offset(y: -5)

            HStack(spacing: 4) {
                dockItem(index: 0, title: "Radio", icon: "radio")
                dockItem(index: 1, title: "Agenda", icon: "calendar")
                dockItem(index: 2, title: "Mensajes", icon: "book.fill")
                dockItem(index: 3, title: "Perfil", icon: "person.fill")
            }
            .padding(.horizontal, 8)
            .padding(.vertical, 7)
            .frame(maxWidth: .infinity)
            .frame(height: 68)
            .background(MICAPAColor.dockBg, in: RoundedRectangle(cornerRadius: 24))
            .overlay(
                RoundedRectangle(cornerRadius: 24)
                    .stroke(Color.white.opacity(0.12), lineWidth: 1)
            )
            .shadow(color: MICAPAColor.royalBlue.opacity(0.28), radius: 14, x: 0, y: 6)
        }
    }

    private var themeToggleButton: some View {
        Button {
            withAnimation(.easeInOut(duration: 0.2)) {
                isDarkMode.toggle()
            }
        } label: {
            VStack(spacing: 4) {
                Image(systemName: isDarkMode ? "sun.max.fill" : "moon.stars.fill")
                    .font(.system(size: 18, weight: .bold))
                    .foregroundStyle(isDarkMode ? MICAPAColor.amber : MICAPAColor.white)
                Text(isDarkMode ? "Claro" : "Oscuro")
                    .font(.system(size: 10, weight: .semibold))
                    .foregroundStyle(Color.white.opacity(0.85))
            }
            .frame(width: 58, height: 68)
            .background(MICAPAColor.dockBg, in: RoundedRectangle(cornerRadius: 22))
            .overlay(
                RoundedRectangle(cornerRadius: 22)
                    .stroke(Color.white.opacity(0.14), lineWidth: 1)
            )
            .shadow(color: MICAPAColor.royalBlue.opacity(0.28), radius: 14, x: 0, y: 6)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(isDarkMode ? "Cambiar a modo claro" : "Cambiar a modo oscuro")
    }

    private func dockItem(index: Int, title: String, icon: String) -> some View {
        let active = selectedTab == index
        return Button {
            selectedTab = index
        } label: {
            VStack(spacing: 4) {
                Image(systemName: icon)
                    .font(.system(size: 18, weight: active ? .bold : .semibold))
                    .foregroundStyle(active ? MICAPAColor.white : Color.white.opacity(0.72))

                Text(title)
                    .font(.system(size: 11, weight: active ? .bold : .medium))
                    .foregroundStyle(active ? MICAPAColor.white : Color.white.opacity(0.75))

                Capsule()
                    .fill(active ? MICAPAColor.orange : Color.clear)
                    .frame(width: 24, height: 3)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(
                active ? Color.white.opacity(0.16) : Color.clear,
                in: RoundedRectangle(cornerRadius: 16)
            )
        }
        .buttonStyle(.plain)
    }

    private var miniPlayerBar: some View {
        HStack(spacing: 12) {
            Button {
                selectedTab = audio.mode == .message ? 2 : 0
            } label: {
                HStack(spacing: 10) {
                    Text(audio.mode == .message ? "AUDIO" : "EN VIVO")
                        .font(.caption2.weight(.heavy))
                        .foregroundStyle(MICAPAColor.white)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(MICAPAColor.orange, in: Capsule())

                    VStack(alignment: .leading, spacing: 2) {
                        Text(
                            audio.mode == .message
                                ? (audio.activeMessage?.title ?? "Mensaje")
                                : (audio.nowPlaying?.title ?? audio.station.stationName)
                        )
                        .font(.footnote.weight(.bold))
                        .foregroundStyle(MICAPAColor.white)
                        .lineLimit(1)

                        Text(
                            audio.mode == .message
                                ? (audio.activeMessage?.author ?? "Mensaje del Pastor")
                                : (audio.nowPlaying?.artist ?? "Radio en vivo")
                        )
                        .font(.caption2)
                        .foregroundStyle(Color.white.opacity(0.8))
                        .lineLimit(1)
                    }
                    Spacer()
                }
            }
            .buttonStyle(.plain)

            Button {
                audio.togglePlayPause()
            } label: {
                Image(systemName: audio.isPlaying ? "pause.fill" : "play.fill")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundStyle(MICAPAColor.white)
                    .frame(width: 40, height: 40)
                    .background(MICAPAColor.orange, in: Circle())
                    .shadow(color: MICAPAColor.orange.opacity(0.3), radius: 6, x: 0, y: 2)
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 9)
        .background(MICAPAColor.dockBg, in: RoundedRectangle(cornerRadius: 18))
        .overlay(
            RoundedRectangle(cornerRadius: 18)
                .stroke(Color.white.opacity(0.14), lineWidth: 1)
        )
        .shadow(color: MICAPAColor.royalBlue.opacity(0.24), radius: 10, x: 0, y: 4)
    }
}
