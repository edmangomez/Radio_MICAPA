import SwiftUI

private enum EventFilter: String, CaseIterable {
    case all = "ALL"
    case event = "EVENT"
    case weekly = "WEEKLY_ACTIVITY"
    case notice = "NOTICE"

    var label: String {
        switch self {
        case .all: return "Todos"
        case .event: return "Eventos"
        case .weekly: return "Actividades"
        case .notice: return "Avisos"
        }
    }
}

private enum FeedEntry: Identifiable {
    case event(EventItem)
    case ad(ActiveAd, index: Int)

    var id: String {
        switch self {
        case let .event(item): return "evt-\(item.id)"
        case let .ad(ad, index): return "ad-\(ad.id)-\(index)"
        }
    }
}

struct EventsTabView: View {
    @State private var events: [EventItem] = []
    @State private var feedAds: [ActiveAd] = []
    @State private var filter: EventFilter = .all
    @State private var isLoading = true
    @State private var showNotifications = false
    @State private var errorMessage: String?

    private var entries: [FeedEntry] {
        var list: [FeedEntry] = []
        var adIdx = 0
        for (idx, event) in events.enumerated() {
            list.append(.event(event))
            if !feedAds.isEmpty && (idx + 1) % 4 == 0 {
                let ad = feedAds[adIdx % feedAds.count]
                list.append(.ad(ad, index: idx))
                adIdx += 1
            }
        }
        if !feedAds.isEmpty && adIdx == 0 {
            list.append(.ad(feedAds[0], index: events.count))
        }
        return list
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(EventFilter.allCases, id: \.self) { option in
                            let catStyle: CategoryStyle? = option == .all ? nil : CategoryStyle.forKey(option.rawValue)
                            let isSelected = filter == option
                            let activeColor = catStyle?.accent ?? MICAPAColor.navy
                            let inactiveBorder = catStyle?.border ?? MICAPAColor.border
                            let iconName = catStyle?.icon ?? "square.grid.2x2.fill"

                            Button {
                                filter = option
                                Task { await loadData() }
                            } label: {
                                HStack(spacing: 6) {
                                    Image(systemName: iconName)
                                        .font(.system(size: 12, weight: .bold))
                                        .foregroundStyle(isSelected ? MICAPAColor.white : activeColor)
                                    Text(option.label)
                                        .font(.footnote.weight(.semibold))
                                        .foregroundStyle(isSelected ? MICAPAColor.white : MICAPAColor.navy)
                                }
                                .padding(.horizontal, 14)
                                .frame(minHeight: 38)
                                .background(
                                    isSelected ? activeColor : MICAPAColor.white,
                                    in: RoundedRectangle(cornerRadius: 10)
                                )
                                .overlay(
                                    RoundedRectangle(cornerRadius: 10)
                                        .stroke(isSelected ? activeColor : inactiveBorder, lineWidth: isSelected ? 0 : 1.2)
                                )
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.vertical, 12)
                }
                .background(MICAPAColor.white)

                Divider()

                Group {
                    if isLoading {
                        VStack(spacing: 12) {
                            ProgressView()
                            Text("Cargando agenda...")
                                .font(.subheadline)
                                .foregroundStyle(MICAPAColor.mutedText)
                        }
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                    } else if let errorMessage {
                        VStack(spacing: 12) {
                            Text(errorMessage)
                                .font(.subheadline)
                                .foregroundStyle(.red)
                                .multilineTextAlignment(.center)
                            Button("Reintentar") {
                                Task { await loadData() }
                            }
                            .buttonStyle(.borderedProminent)
                            .tint(MICAPAColor.blue)
                        }
                        .padding(24)
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                    } else if events.isEmpty && feedAds.isEmpty {
                        VStack(spacing: 8) {
                            Text("Sin publicaciones disponibles")
                                .font(.headline)
                                .foregroundStyle(MICAPAColor.navy)
                            Text("Cuando el servidor publique eventos o avisos aparecerán aquí.")
                                .font(.subheadline)
                                .foregroundStyle(MICAPAColor.mutedText)
                                .multilineTextAlignment(.center)
                        }
                        .padding(24)
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                    } else {
                        ScrollView {
                            LazyVStack(spacing: 12) {
                                if events.isEmpty {
                                    VStack(spacing: 6) {
                                        Text("Sin publicaciones en esta sección")
                                            .font(.headline)
                                            .foregroundStyle(MICAPAColor.navy)
                                        Text("Cuando el servidor publique eventos o avisos aparecerán aquí.")
                                            .font(.subheadline)
                                            .foregroundStyle(MICAPAColor.mutedText)
                                            .multilineTextAlignment(.center)
                                    }
                                    .frame(maxWidth: .infinity)
                                    .padding(20)
                                    .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 14))
                                    .overlay(
                                        RoundedRectangle(cornerRadius: 14)
                                            .stroke(MICAPAColor.border, lineWidth: 1)
                                    )
                                }

                                ForEach(entries) { entry in
                                    switch entry {
                                    case let .ad(ad, _):
                                        AdBannerView(ads: [ad], placement: "FEED_CARD")
                                    case let .event(item):
                                        NavigationLink {
                                            EventDetailView(event: item)
                                        } label: {
                                            EventCardView(event: item)
                                        }
                                        .buttonStyle(.plain)
                                    }
                                }
                            }
                            .padding(16)
                            .padding(.bottom, 72)
                        }
                        .refreshable {
                            await loadData()
                        }
                    }
                }
                .background(MICAPAColor.cream)
            }
            .navigationTitle("Eventos y Avisos")
            .navigationBarTitleDisplayMode(.inline)
            .toolbarBackground(MICAPAColor.navy, for: .navigationBar)
            .toolbarBackground(.visible, for: .navigationBar)
            .toolbarColorScheme(.dark, for: .navigationBar)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    NotificationBellButton {
                        showNotifications = true
                    }
                }
            }
        }
        .sheet(isPresented: $showNotifications) {
            NotificationsSheetView()
        }
        .onAppear {
            Task { await loadData(showSpinner: events.isEmpty && feedAds.isEmpty) }
        }
    }

    private func loadData(showSpinner: Bool = true) async {
        if showSpinner {
            isLoading = true
        }
        errorMessage = nil
        do {
            async let evts = APIClient.shared.fetchEvents(type: filter == .all ? nil : filter.rawValue)
            async let ads = APIClient.shared.fetchActiveAds(placement: "FEED_CARD")
            events = try await evts
            feedAds = (try? await ads) ?? []
        } catch {
            if events.isEmpty && feedAds.isEmpty {
                errorMessage = "No se pudo conectar al servidor (\(APIClient.shared.baseURLString))."
            }
        }
        isLoading = false
    }
}

private struct EventCardView: View {
    let event: EventItem

    var body: some View {
        let style = CategoryStyle.forKey(event.type)

        HStack(spacing: 0) {
            style.accent
                .frame(width: 5)

            VStack(alignment: .leading, spacing: 0) {
                if let imgURL = APIClient.shared.resolveMediaURL(event.imageUrl) {
                    AsyncImage(url: imgURL) { phase in
                        if case let .success(image) = phase {
                            image
                                .resizable()
                                .scaledToFill()
                                .frame(height: 150)
                                .clipped()
                        }
                    }
                }

                VStack(alignment: .leading, spacing: 6) {
                    HStack(spacing: 5) {
                        Image(systemName: style.icon)
                            .font(.system(size: 11, weight: .bold))
                        Text(typeLabel)
                            .font(.caption2.weight(.bold))
                    }
                    .foregroundStyle(style.text)
                    .padding(.horizontal, 9)
                    .padding(.vertical, 4)
                    .background(style.softBg, in: Capsule())
                    .overlay(Capsule().stroke(style.border, lineWidth: 1))

                    Text(event.title)
                        .font(.headline)
                        .foregroundStyle(MICAPAColor.navy)
                    Text(event.description)
                        .font(.subheadline)
                        .foregroundStyle(MICAPAColor.mutedText)
                        .lineLimit(2)
                    if let location = event.location, !location.isEmpty {
                        HStack(spacing: 4) {
                            Image(systemName: "mappin.and.ellipse")
                                .font(.caption)
                                .foregroundStyle(MICAPAColor.mutedText)
                            Text(location)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }
                }
                .padding(14)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(MICAPAColor.white)
        .clipShape(RoundedRectangle(cornerRadius: 14))
        .overlay(
            RoundedRectangle(cornerRadius: 14)
                .stroke(style.border, lineWidth: 1)
        )
    }

    private var typeLabel: String {
        switch event.type {
        case "WEEKLY_ACTIVITY":
            return event.dayOfWeek.map { "ACTIVIDAD · \($0)" } ?? "ACTIVIDAD SEMANAL"
        case "NOTICE":
            return "AVISO"
        default:
            return "EVENTO"
        }
    }
}

struct EventDetailView: View {
    let event: EventItem

    var body: some View {
        let style = CategoryStyle.forKey(event.type)

        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                if let imgURL = APIClient.shared.resolveMediaURL(event.imageUrl) {
                    AsyncImage(url: imgURL) { phase in
                        if case let .success(image) = phase {
                            image
                                .resizable()
                                .scaledToFill()
                                .frame(height: 220)
                                .clipShape(RoundedRectangle(cornerRadius: 14))
                        }
                    }
                }

                HStack(spacing: 6) {
                    Image(systemName: style.icon)
                        .font(.system(size: 12, weight: .bold))
                    Text(style.label)
                        .font(.caption.weight(.bold))
                }
                .foregroundStyle(style.text)
                .padding(.horizontal, 10)
                .padding(.vertical, 5)
                .background(style.softBg, in: Capsule())
                .overlay(Capsule().stroke(style.border, lineWidth: 1))
                Text(event.title)
                    .font(.title2.weight(.heavy))
                    .foregroundStyle(MICAPAColor.navy)

                if let day = event.dayOfWeek, !day.isEmpty {
                    HStack(spacing: 6) {
                        Image(systemName: "clock.fill")
                            .font(.caption)
                            .foregroundStyle(style.accent)
                        Text("Horario: \(day)")
                            .font(.subheadline)
                            .foregroundStyle(MICAPAColor.mutedText)
                    }
                }
                if let location = event.location, !location.isEmpty {
                    HStack(spacing: 6) {
                        Image(systemName: "mappin.and.ellipse")
                            .font(.caption)
                            .foregroundStyle(style.accent)
                        Text("Lugar: \(location)")
                            .font(.subheadline)
                            .foregroundStyle(MICAPAColor.mutedText)
                    }
                }

                Text(event.description)
                    .font(.body)
                    .foregroundStyle(MICAPAColor.navy)
                    .padding(.top, 4)
            }
            .padding(18)
        }
        .background(MICAPAColor.cream)
        .navigationTitle("Detalle")
        .navigationBarTitleDisplayMode(.inline)
    }
}
