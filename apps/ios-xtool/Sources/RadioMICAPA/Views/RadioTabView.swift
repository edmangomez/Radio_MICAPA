import SwiftUI

struct RadioTabView: View {
    @Environment(RadioAudioManager.self) private var audio
    @Environment(ContentStore.self) private var content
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
            VStack(spacing: 16) {
                MICAPAHeaderCard(
                    title: "RADIO EN VIVO",
                    subtitle: audio.station.slogan
                ) {
                    showNotifications = true
                }

                heroPlayerCard

                controlsCard

                if !content.bannerAds.isEmpty {
                    AdBannerView(ads: content.bannerAds, placement: "PLAYER_BANNER")
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 10)
            .padding(.bottom, 114)
        }
        .refreshable {
            await audio.refreshStationAndMetadata()
            await content.refreshBannerAds()
        }
        .background(MICAPACanvasBackground())
        .sheet(isPresented: $showNotifications) {
            NotificationsSheetView()
        }
        .onAppear {
            Task { await content.refreshBannerAds() }
        }
    }

    private var heroPlayerCard: some View {
        VStack(spacing: 16) {
            HStack {
                HStack(spacing: 6) {
                    Circle()
                        .fill(audio.nowPlaying?.isOnline == true ? MICAPAColor.orange : Color.white.opacity(0.5))
                        .frame(width: 8, height: 8)
                    Text(liveStatusLabel)
                        .font(.caption2.weight(.heavy))
                        .foregroundStyle(MICAPAColor.white)
                }
                .padding(.horizontal, 11)
                .padding(.vertical, 5)
                .background(Color.white.opacity(0.16), in: Capsule())

                Spacer()

                if audio.station.showListenerCount,
                   let np = audio.nowPlaying,
                   np.isOnline {
                    HStack(spacing: 4) {
                        Image(systemName: "headphones")
                            .font(.caption2.weight(.bold))
                        Text("\(np.listenersCurrent) oyentes")
                            .font(.caption2.weight(.bold))
                    }
                    .foregroundStyle(MICAPAColor.white)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 5)
                    .background(Color.white.opacity(0.14), in: Capsule())
                }
            }

            HStack(spacing: 16) {
                artworkView

                VStack(alignment: .leading, spacing: 6) {
                    Text(audio.station.stationName.replacingOccurrences(of: "—", with: "|"))
                        .font(.caption.weight(.bold))
                        .foregroundStyle(Color.white.opacity(0.76))
                        .lineLimit(1)

                    Text(songTitle)
                        .font(.title3.weight(.heavy))
                        .foregroundStyle(MICAPAColor.white)
                        .lineLimit(2)
                        .fixedSize(horizontal: false, vertical: true)

                    Text(songArtist)
                        .font(.subheadline)
                        .foregroundStyle(Color(red: 191 / 255, green: 219 / 255, blue: 254 / 255))
                        .lineLimit(1)
                }
                Spacer(minLength: 0)
            }

            if let error = audio.errorMessage {
                Text(error)
                    .font(.footnote)
                    .foregroundStyle(Color(red: 254 / 255, green: 202 / 255, blue: 202 / 255))
                    .padding(10)
                    .frame(maxWidth: .infinity)
                    .background(Color.red.opacity(0.24), in: RoundedRectangle(cornerRadius: 12))
            }

            Button {
                audio.toggleLiveRadio()
            } label: {
                HStack(spacing: 10) {
                    ZStack {
                        Circle()
                            .fill(MICAPAColor.white)
                            .frame(width: 32, height: 32)
                        if radioBuffering {
                            ProgressView()
                                .scaleEffect(0.8)
                                .tint(MICAPAColor.orange)
                        } else {
                            Image(systemName: radioPlaying ? "pause.fill" : "play.fill")
                                .font(.system(size: 14, weight: .bold))
                                .foregroundStyle(MICAPAColor.orange)
                        }
                    }

                    Text(
                        radioBuffering
                            ? "Conectando señal..."
                            : radioPlaying
                                ? "Pausar transmisión"
                                : "Escuchar en vivo"
                    )
                    .font(.subheadline.weight(.heavy))
                    .foregroundStyle(MICAPAColor.white)
                }
                .frame(maxWidth: .infinity, minHeight: 52)
                .background(MICAPAColor.orange, in: Capsule())
                .shadow(color: MICAPAColor.orange.opacity(0.32), radius: 10, x: 0, y: 4)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(radioPlaying ? "Pausar radio en vivo" : "Reproducir radio en vivo")
        }
        .padding(18)
        .background(
            LinearGradient(
                colors: [MICAPAColor.royalBlue, MICAPAColor.royalBlueLight],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            ),
            in: RoundedRectangle(cornerRadius: 24)
        )
        .shadow(color: MICAPAColor.royalBlue.opacity(0.24), radius: 16, x: 0, y: 8)
    }

    private var controlsCard: some View {
        HStack(spacing: 12) {
            Image(systemName: "speaker.fill")
                .font(.subheadline)
                .foregroundStyle(MICAPAColor.royalBlue)

            Slider(
                value: Binding(
                    get: { Double(audio.volume) },
                    set: { audio.setVolume(Float($0)) }
                ),
                in: 0...1
            )
            .tint(MICAPAColor.orange)

            Image(systemName: "speaker.wave.3.fill")
                .font(.subheadline)
                .foregroundStyle(MICAPAColor.royalBlue)

            Button {
                Task {
                    await audio.refreshStationAndMetadata()
                    await content.refreshBannerAds()
                }
            } label: {
                Image(systemName: "arrow.clockwise")
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(MICAPAColor.royalBlue)
                    .frame(width: 40, height: 40)
                    .background(MICAPAColor.softBlue, in: RoundedRectangle(cornerRadius: 12))
            }
            .accessibilityLabel("Actualizar señal")
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 12)
        .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 20))
        .overlay(
            RoundedRectangle(cornerRadius: 20)
                .stroke(MICAPAColor.border, lineWidth: 1)
        )
        .shadow(color: MICAPAColor.cardShadow, radius: 10, x: 0, y: 4)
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
            RoundedRectangle(cornerRadius: 18)
                .fill(Color.white.opacity(0.14))
                .overlay(
                    RoundedRectangle(cornerRadius: 18)
                        .stroke(Color.white.opacity(0.24), lineWidth: 1)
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
        .frame(width: 112, height: 112)
        .clipShape(RoundedRectangle(cornerRadius: 18))
    }

    private var artworkFallback: some View {
        VStack(spacing: 4) {
            Text("MICAPA")
                .font(.system(size: 20, weight: .black))
                .tracking(2)
                .foregroundStyle(MICAPAColor.white)
            Text("Radio")
                .font(.caption2.weight(.semibold))
                .foregroundStyle(Color(red: 191 / 255, green: 219 / 255, blue: 254 / 255))
        }
    }
}
