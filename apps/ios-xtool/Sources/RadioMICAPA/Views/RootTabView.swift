import SwiftUI

struct RootTabView: View {
    @Environment(RadioAudioManager.self) private var audio
    @Environment(NotificationManager.self) private var notifications
    @Environment(ContentStore.self) private var content
    @State private var selectedTab = 0

    var body: some View {
        ZStack(alignment: .bottom) {
            TabView(selection: $selectedTab) {
                RadioTabView()
                    .tag(0)
                    .tabItem {
                        Label("Radio", systemImage: "radio")
                    }

                EventsTabView()
                    .tag(1)
                    .tabItem {
                        Label("Agenda", systemImage: "calendar")
                    }

                MessagesTabView()
                    .tag(2)
                    .tabItem {
                        Label("Mensajes", systemImage: "book")
                    }

                ProfileTabView()
                    .tag(3)
                    .tabItem {
                        Label("Perfil", systemImage: "person")
                    }
            }
            .tint(MICAPAColor.amber)

            if audio.mode != .idle && !(audio.mode == .live && selectedTab == 0) {
                miniPlayerBar
                    .padding(.bottom, 49)
            }
        }
        .task {
            async let startNotifications: Void = notifications.start()
            async let prefetchContent: Void = content.prefetchAll()
            _ = await (startNotifications, prefetchContent)
        }
    }

    private var miniPlayerBar: some View {
        HStack(spacing: 12) {
            Button {
                selectedTab = audio.mode == .message ? 2 : 0
            } label: {
                HStack(spacing: 10) {
                    Text(audio.mode == .message ? "AUDIO" : "EN VIVO")
                        .font(.caption2.weight(.heavy))
                        .foregroundStyle(MICAPAColor.amber)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 4)
                        .background(MICAPAColor.amber.opacity(0.2), in: RoundedRectangle(cornerRadius: 6))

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
                        .foregroundStyle(Color.white.opacity(0.75))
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
                    .font(.system(size: 18, weight: .bold))
                    .foregroundStyle(MICAPAColor.navy)
                    .frame(width: 44, height: 44)
                    .background(MICAPAColor.amber, in: Circle())
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 8)
        .background(MICAPAColor.navy)
    }
}
