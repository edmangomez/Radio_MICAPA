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
    @Environment(ContentStore.self) private var content
    @State private var filter: EventFilter = .all
    @State private var showNotifications = false

    private var filteredEvents: [EventItem] {
        content.events(for: filter.rawValue)
    }

    private var entries: [FeedEntry] {
        var list: [FeedEntry] = []
        var adIdx = 0
        for (idx, event) in filteredEvents.enumerated() {
            list.append(.event(event))
            if !content.feedAds.isEmpty && (idx + 1) % 4 == 0 {
                let ad = content.feedAds[adIdx % content.feedAds.count]
                list.append(.ad(ad, index: idx))
                adIdx += 1
            }
        }
        if !content.feedAds.isEmpty && adIdx == 0 {
            list.append(.ad(content.feedAds[0], index: filteredEvents.count))
        }
        return list
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 12) {
                MICAPAHeaderCard(
                    title: "EVENTOS Y AVISOS",
                    subtitle: "Agenda de Ministerio MICAPA"
                ) {
                    showNotifications = true
                }
                .padding(.horizontal, 16)
                .padding(.top, 10)

                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(EventFilter.allCases, id: \.self) { option in
                            let catStyle: CategoryStyle? = option == .all ? nil : CategoryStyle.forKey(option.rawValue)
                            let isSelected = filter == option
                            let activeColor = catStyle?.accent ?? MICAPAColor.royalBlue
                            let iconTint = catStyle?.accent ?? MICAPAColor.headingBlue
                            let inactiveBorder = catStyle?.border ?? MICAPAColor.border
                            let iconName = catStyle?.icon ?? "square.grid.2x2.fill"

                            Button {
                                filter = option
                            } label: {
                                HStack(spacing: 6) {
                                    Image(systemName: iconName)
                                        .font(.system(size: 12, weight: .bold))
                                        .foregroundStyle(isSelected ? MICAPAColor.white : iconTint)
                                    Text(option.label)
                                        .font(.footnote.weight(.semibold))
                                        .foregroundStyle(isSelected ? MICAPAColor.white : MICAPAColor.textPrimary)
                                }
                                .padding(.horizontal, 14)
                                .frame(minHeight: 38)
                                .background(
                                    isSelected ? activeColor : MICAPAColor.card,
                                    in: Capsule()
                                )
                                .overlay(
                                    Capsule()
                                        .stroke(isSelected ? activeColor : inactiveBorder, lineWidth: isSelected ? 0 : 1.2)
                                )
                                .shadow(
                                    color: isSelected ? activeColor.opacity(0.22) : MICAPAColor.cardShadow,
                                    radius: 6,
                                    x: 0,
                                    y: 2
                                )
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.vertical, 2)
                }

                Group {
                    if !content.hasLoadedEvents && content.allEvents.isEmpty && content.feedAds.isEmpty {
                        VStack(spacing: 12) {
                            ProgressView()
                                .tint(MICAPAColor.headingBlue)
                            Text("Cargando agenda...")
                                .font(.subheadline)
                                .foregroundStyle(MICAPAColor.mutedText)
                        }
                        .padding(.bottom, 168)
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                    } else if let errorMessage = content.eventsError, content.allEvents.isEmpty && content.feedAds.isEmpty {
                        emptyOrErrorCard(
                            icon: "wifi.exclamationmark",
                            title: "No se pudo conectar",
                            subtitle: errorMessage,
                            buttonTitle: "Reintentar"
                        ) {
                            Task { await content.refreshEventsAndAds(forceError: true) }
                        }
                        .padding(.horizontal, 16)
                        .padding(.bottom, 168)
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
                    } else if filteredEvents.isEmpty && content.feedAds.isEmpty {
                        emptyOrErrorCard(
                            icon: "calendar",
                            title: "Sin publicaciones disponibles",
                            subtitle: "Cuando el servidor publique eventos, actividades semanales o avisos aparecerán aquí.",
                            buttonTitle: filter == .all ? "Actualizar agenda" : "Ver todos"
                        ) {
                            if filter != .all {
                                filter = .all
                            } else {
                                Task { await content.refreshEventsAndAds(forceError: true) }
                            }
                        }
                        .padding(.horizontal, 16)
                        .padding(.bottom, 168)
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
                    } else {
                        ScrollView {
                            LazyVStack(spacing: 12) {
                                if filteredEvents.isEmpty {
                                    emptyOrErrorCard(
                                        icon: "calendar",
                                        title: "Sin publicaciones en esta sección",
                                        subtitle: "Desliza hacia abajo o cambia el filtro superior para ver más contenido.",
                                        buttonTitle: "Ver todos"
                                    ) {
                                        filter = .all
                                    }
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
                            .padding(.horizontal, 16)
                            .padding(.bottom, 168)
                        }
                        .refreshable {
                            await content.refreshEventsAndAds(forceError: true)
                        }
                    }
                }
            }
            .background(MICAPACanvasBackground())
            .toolbar(.hidden, for: .navigationBar)
        }
        .sheet(isPresented: $showNotifications) {
            NotificationsSheetView()
        }
        .onAppear {
            Task { await content.refreshEventsAndAds(forceError: false) }
        }
    }

    private func emptyOrErrorCard(
        icon: String,
        title: String,
        subtitle: String,
        buttonTitle: String,
        action: @escaping () -> Void
    ) -> some View {
        VStack(spacing: 12) {
            Image(systemName: icon)
                .font(.system(size: 24, weight: .bold))
                .foregroundStyle(MICAPAColor.headingBlue)
                .frame(width: 60, height: 60)
                .background(MICAPAColor.softBlue, in: Circle())

            Text(title)
                .font(.headline.weight(.bold))
                .foregroundStyle(MICAPAColor.textPrimary)
                .multilineTextAlignment(.center)

            Text(subtitle)
                .font(.subheadline)
                .foregroundStyle(MICAPAColor.mutedText)
                .multilineTextAlignment(.center)

            Button(action: action) {
                Text(buttonTitle)
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(MICAPAColor.white)
                    .padding(.horizontal, 26)
                    .frame(minHeight: 44)
                    .background(MICAPAColor.orange, in: Capsule())
                    .shadow(color: MICAPAColor.orange.opacity(0.28), radius: 8, x: 0, y: 4)
            }
            .buttonStyle(.plain)
            .padding(.top, 4)
        }
        .frame(maxWidth: .infinity)
        .padding(24)
        .background(MICAPAColor.card, in: RoundedRectangle(cornerRadius: 22))
        .overlay(
            RoundedRectangle(cornerRadius: 22)
                .stroke(MICAPAColor.border, lineWidth: 1)
        )
        .shadow(color: MICAPAColor.cardShadow, radius: 12, x: 0, y: 5)
    }
}

private struct EventCardView: View {
    let event: EventItem

    var body: some View {
        let style = CategoryStyle.forKey(event.type)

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
                HStack {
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

                    Spacer()

                    Image(systemName: "chevron.right")
                        .font(.caption.weight(.bold))
                        .foregroundStyle(MICAPAColor.mutedText)
                }

                Text(event.title)
                    .font(.headline)
                    .foregroundStyle(MICAPAColor.textPrimary)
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
                            .foregroundStyle(MICAPAColor.mutedText)
                    }
                }
            }
            .padding(14)
        }
        .padding(.leading, 5)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(MICAPAColor.card)
        .overlay(alignment: .leading) {
            style.accent
                .frame(width: 5)
        }
        .clipShape(RoundedRectangle(cornerRadius: 20))
        .overlay(
            RoundedRectangle(cornerRadius: 20)
                .stroke(style.border, lineWidth: 1)
        )
        .shadow(color: MICAPAColor.cardShadow, radius: 10, x: 0, y: 4)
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
                    .foregroundStyle(MICAPAColor.textPrimary)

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
                    .foregroundStyle(MICAPAColor.textPrimary)
                    .padding(.top, 4)
            }
            .padding(18)
            .padding(.bottom, 120)
        }
        .background(MICAPAColor.canvas)
        .navigationTitle("Detalle")
        .navigationBarTitleDisplayMode(.inline)
    }
}
