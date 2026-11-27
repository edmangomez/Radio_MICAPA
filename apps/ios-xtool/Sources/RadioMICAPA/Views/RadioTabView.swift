import SwiftUI

struct RadioTabView: View {
    @Environment(RadioAudioManager.self) private var audio
    @State private var bannerAds: [ActiveAd] = []
    @State private var showNotifications = false

    private var isRadioActive: Bool { audio.mode == .live }
    private var radioPlaying: Bool { isRadioActive && audio.isPlaying }
    private var radioBuffering: Bool { isRadioActive && audio.isBuffering }

    private var songTitle: String {
        audio.nowPlaying?.title ?? audio.station.stationName.replacingOccurrences(of: "—", with: "|")
    }

    private var songArtist: String {
        audio.nowPlaying?.artist ?? audio.station.slogan
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 20) {
                HStack(alignment: .top, spacing: 8) {
                    Color.clear
                        .frame(width: 34, height: 34)

                    VStack(spacing: 4) {
                        Text(audio.station.stationName.replacingOccurrences(of: "—", with: "|"))
                            .font(.title3.weight(.heavy))
                            .foregroundStyle(MICAPAColor.white)
                            .multilineTextAlignment(.center)
                        Text(audio.station.slogan)
                            .font(.footnote)
                            .foregroundStyle(Color.white.opacity(0.7))
                            .multilineTextAlignment(.center)
                    }
                    .frame(maxWidth: .infinity)

                    NotificationBellButton {
                        showNotifications = true
                    }
                }
                .padding(.top, 8)

                artworkView

                HStack(spacing: 10) {
                    HStack(spacing: 6) {
                        Circle()
                            .fill(audio.nowPlaying?.isOnline == true ? MICAPAColor.amber : Color.gray)
                            .frame(width: 8, height: 8)
                        Text(liveStatusLabel)
                            .font(.caption2.weight(.heavy))
                            .foregroundStyle(MICAPAColor.amber)
                    }
                    .padding(.horizontal, 12)
                    .padding(.vertical, 6)
                    .background(MICAPAColor.amber.opacity(0.16), in: Capsule())

                    if audio.station.showListenerCount,
                       let np = audio.nowPlaying,
                       np.isOnline {
                        Text("\(np.listenersCurrent) oyentes")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(Color.white.opacity(0.8))
                    }
                }

                VStack(spacing: 6) {
                    Text(songTitle)
                        .font(.title3.weight(.heavy))
                        .foregroundStyle(MICAPAColor.white)
                        .multilineTextAlignment(.center)
                        .lineLimit(2)
                    Text(songArtist)
                        .font(.subheadline)
                        .foregroundStyle(Color.white.opacity(0.75))
                        .lineLimit(1)
                }
                .padding(.horizontal, 12)

                if let error = audio.errorMessage {
                    Text(error)
                        .font(.footnote)
                        .foregroundStyle(Color(red: 254 / 255, green: 202 / 255, blue: 202 / 255))
                        .padding(12)
                        .frame(maxWidth: .infinity)
                        .background(Color.red.opacity(0.2), in: RoundedRectangle(cornerRadius: 12))
                }

                VStack(spacing: 10) {
                    Button {
                        audio.toggleLiveRadio()
                    } label: {
                        ZStack {
                            Circle()
                                .fill(MICAPAColor.amber)
                                .frame(width: 74, height: 74)
                            if radioBuffering {
                                ProgressView()
                                    .tint(MICAPAColor.navy)
                            } else {
                                Image(systemName: radioPlaying ? "pause.fill" : "play.fill")
                                    .font(.system(size: 30, weight: .bold))
                                    .foregroundStyle(MICAPAColor.navy)
                            }
                        }
                    }
                    .accessibilityLabel(radioPlaying ? "Pausar radio en vivo" : "Reproducir radio en vivo")

                    Text(
                        radioBuffering
                            ? "Conectando..."
                            : radioPlaying
                                ? "Tocando en vivo"
                                : "Toca para escuchar en vivo"
                    )
                    .font(.caption)
                    .foregroundStyle(Color.white.opacity(0.75))
                }

                HStack(spacing: 12) {
                    Image(systemName: "speaker.fill")
                        .foregroundStyle(Color.white.opacity(0.7))
                    Slider(
                        value: Binding(
                            get: { Double(audio.volume) },
                            set: { audio.setVolume(Float($0)) }
                        ),
                        in: 0...1
                    )
                    .tint(MICAPAColor.amber)
                    Image(systemName: "speaker.wave.3.fill")
                        .foregroundStyle(Color.white.opacity(0.7))
                    Button {
                        Task {
                            await audio.refreshStationAndMetadata()
                            await loadAds()
                        }
                    } label: {
                        Image(systemName: "arrow.clockwise")
                            .foregroundStyle(Color.white.opacity(0.85))
                            .frame(width: 44, height: 44)
                            .background(Color.white.opacity(0.1), in: RoundedRectangle(cornerRadius: 10))
                    }
                    .accessibilityLabel("Actualizar señal")
                }
                .padding(.horizontal, 8)

                if !bannerAds.isEmpty {
                    AdBannerView(ads: bannerAds, placement: "PLAYER_BANNER")
                }
            }
            .padding(.horizontal, 20)
            .padding(.bottom, 32)
        }
        .refreshable {
            await audio.refreshStationAndMetadata()
            await loadAds()
        }
        .background(MICAPAColor.navy.ignoresSafeArea())
        .sheet(isPresented: $showNotifications) {
            NotificationsSheetView()
        }
        .onAppear {
            Task { await loadAds() }
        }
    }

    private var liveStatusLabel: String {
        if let np = audio.nowPlaying {
            if np.isLive, let streamer = np.streamerName, !streamer.isEmpty {
                return "EN VIVO: \(streamer)"
            }
            if np.isOnline {
                return "SEÑAL EN LÍNEA"
            }
        }
        return "RADIO ONLINE"
    }

    @ViewBuilder
    private var artworkView: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 20)
                .fill(MICAPAColor.navyElevated)
                .overlay(
                    RoundedRectangle(cornerRadius: 20)
                        .stroke(Color.white.opacity(0.14), lineWidth: 1)
                )

            if let artString = audio.nowPlaying?.artworkUrl, let artURL = URL(string: artString) {
                AsyncImage(url: artURL) { phase in
                    switch phase {
                    case let .success(image):
                        image
                            .resizable()
                            .scaledToFill()
                    default:
                        artworkFallback
                    }
                }
            } else {
                artworkFallback
            }
        }
        .frame(width: 230, height: 230)
        .clipShape(RoundedRectangle(cornerRadius: 20))
    }

    private var artworkFallback: some View {
        VStack(spacing: 6) {
            Text("MICAPA")
                .font(.system(size: 32, weight: .black))
                .tracking(3)
                .foregroundStyle(MICAPAColor.amber)
            Text("Radio del Camino")
                .font(.footnote)
                .foregroundStyle(Color.white.opacity(0.8))
        }
    }

    private func loadAds() async {
        bannerAds = (try? await APIClient.shared.fetchActiveAds(placement: "PLAYER_BANNER")) ?? []
    }
}
