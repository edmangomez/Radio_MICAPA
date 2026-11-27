import SwiftUI

struct AdBannerView: View {
    let ads: [ActiveAd]
    let placement: String

    @Environment(RadioAudioManager.self) private var audio
    @Environment(\.openURL) private var openURL
    @State private var activeIndex = 0

    private var isPlayer: Bool { placement == "PLAYER_BANNER" }

    private var currentAd: ActiveAd? {
        guard !ads.isEmpty else { return nil }
        return ads[activeIndex % ads.count]
    }

    var body: some View {
        if let ad = currentAd {
            VStack(spacing: 8) {
                Button {
                    Task {
                        await APIClient.shared.trackAd(id: ad.id, type: "click")
                    }
                    if let url = AdActionHelper.buildURL(
                        actionType: ad.actionType,
                        actionValue: ad.actionValue
                    ) {
                        openURL(url)
                    }
                } label: {
                    VStack(alignment: .leading, spacing: 0) {
                        if let imageURL = APIClient.shared.resolveMediaURL(ad.imageUrl) {
                            Color.clear
                                .frame(maxWidth: .infinity)
                                .frame(height: isPlayer ? 96 : 150)
                                .overlay {
                                    AsyncImage(url: imageURL) { phase in
                                        switch phase {
                                        case let .success(image):
                                            image
                                                .resizable()
                                                .scaledToFill()
                                        case .failure:
                                            ZStack {
                                                (isPlayer ? MICAPAColor.navyElevated : Color(red: 241 / 255, green: 245 / 255, blue: 249 / 255))
                                                Image(systemName: "photo")
                                                    .foregroundStyle(isPlayer ? Color.white.opacity(0.45) : MICAPAColor.mutedText)
                                            }
                                        case .empty:
                                            ZStack {
                                                (isPlayer ? MICAPAColor.navyElevated : Color(red: 241 / 255, green: 245 / 255, blue: 249 / 255))
                                                ProgressView()
                                                    .tint(isPlayer ? MICAPAColor.amber : MICAPAColor.blue)
                                            }
                                        @unknown default:
                                            EmptyView()
                                        }
                                    }
                                    .id(ad.imageUrl)
                                }
                                .clipped()
                        }

                        HStack(spacing: 12) {
                            VStack(alignment: .leading, spacing: 2) {
                                Text("Patrocinado · \(ad.sponsorName)")
                                    .font(.caption2.weight(.semibold))
                                    .foregroundStyle(isPlayer ? MICAPAColor.amber : MICAPAColor.blue)
                                Text(ad.title)
                                    .font(.subheadline.weight(.bold))
                                    .foregroundStyle(isPlayer ? MICAPAColor.white : MICAPAColor.navy)
                                    .lineLimit(2)
                                    .multilineTextAlignment(.leading)
                            }
                            Spacer()
                            Text(AdActionHelper.actionLabel(for: ad.actionType))
                                .font(.caption.weight(.heavy))
                                .foregroundStyle(MICAPAColor.navy)
                                .padding(.horizontal, 12)
                                .padding(.vertical, 8)
                                .background(MICAPAColor.amber, in: RoundedRectangle(cornerRadius: 10))
                        }
                        .padding(12)
                    }
                    .background(
                        isPlayer ? Color.white.opacity(0.08) : MICAPAColor.white,
                        in: RoundedRectangle(cornerRadius: 14)
                    )
                    .overlay(
                        RoundedRectangle(cornerRadius: 14)
                            .stroke(
                                isPlayer ? Color.white.opacity(0.14) : MICAPAColor.border,
                                lineWidth: 1
                            )
                    )
                }
                .buttonStyle(.plain)

                if isPlayer && ads.count > 1 {
                    HStack(spacing: 6) {
                        ForEach(Array(ads.enumerated()), id: \.element.id) { index, _ in
                            Circle()
                                .fill(
                                    index == activeIndex % ads.count
                                        ? MICAPAColor.amber
                                        : Color.white.opacity(0.3)
                                )
                                .frame(width: 6, height: 6)
                        }
                    }
                }
            }
            .task(id: ad.id) {
                if audio.shouldTrackImpression(adId: ad.id) {
                    await APIClient.shared.trackAd(id: ad.id, type: "impression")
                }
            }
            .task(id: ads.count) {
                guard isPlayer, ads.count > 1 else { return }
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(10))
                    if Task.isCancelled { break }
                    activeIndex = (activeIndex + 1) % ads.count
                }
            }
        }
    }
}
