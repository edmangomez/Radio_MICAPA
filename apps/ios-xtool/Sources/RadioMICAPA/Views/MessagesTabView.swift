import SwiftUI

struct MessagesTabView: View {
    @Environment(ContentStore.self) private var content
    @State private var searchText = ""
    @State private var showNotifications = false

    private var filtered: [PastorMessageItem] {
        let q = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !q.isEmpty else { return content.messages }
        return content.messages.filter {
            $0.title.lowercased().contains(q)
                || $0.body.lowercased().contains(q)
                || $0.category.lowercased().contains(q)
        }
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 12) {
                MICAPAHeaderCard(
                    title: "MENSAJES DEL PASTOR",
                    subtitle: "Devocionales y predicaciones"
                ) {
                    showNotifications = true
                }
                .padding(.horizontal, 16)
                .padding(.top, 10)

                HStack(spacing: 8) {
                    Image(systemName: "magnifyingglass")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(MICAPAColor.headingBlue)
                    TextField(
                        "",
                        text: $searchText,
                        prompt: Text("Buscar mensaje o tema...")
                            .foregroundColor(MICAPAColor.mutedText)
                    )
                    .foregroundStyle(MICAPAColor.textPrimary)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()

                    if !searchText.isEmpty {
                        Button {
                            searchText = ""
                        } label: {
                            Image(systemName: "xmark.circle.fill")
                                .foregroundStyle(MICAPAColor.mutedText)
                        }
                        .accessibilityLabel("Limpiar búsqueda")
                    }
                }
                .padding(.horizontal, 14)
                .padding(.vertical, 12)
                .background(MICAPAColor.card, in: RoundedRectangle(cornerRadius: 16))
                .overlay(
                    RoundedRectangle(cornerRadius: 16)
                        .stroke(MICAPAColor.border, lineWidth: 1)
                )
                .shadow(color: MICAPAColor.cardShadow, radius: 10, x: 0, y: 4)
                .padding(.horizontal, 16)

                Group {
                if !content.hasLoadedMessages && content.messages.isEmpty {
                    VStack(spacing: 12) {
                        ProgressView()
                            .tint(MICAPAColor.headingBlue)
                        Text("Cargando mensajes...")
                            .font(.subheadline)
                            .foregroundStyle(MICAPAColor.mutedText)
                    }
                    .padding(.bottom, 168)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else if let errorMessage = content.messagesError, content.messages.isEmpty {
                    messagesEmptyCard(
                        icon: "wifi.exclamationmark",
                        title: "No se pudo conectar",
                        subtitle: errorMessage,
                        buttonTitle: "Reintentar"
                    ) {
                        Task { await content.refreshMessages(forceError: true) }
                    }
                    .padding(.horizontal, 16)
                    .padding(.bottom, 168)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
                } else if filtered.isEmpty {
                    messagesEmptyCard(
                        icon: "book.fill",
                        title: "No hay mensajes disponibles",
                        subtitle: "Los devocionales y mensajes del pastor aparecerán aquí cuando se publiquen.",
                        buttonTitle: searchText.isEmpty ? "Actualizar mensajes" : "Limpiar búsqueda"
                    ) {
                        if !searchText.isEmpty {
                            searchText = ""
                        } else {
                            Task { await content.refreshMessages(forceError: true) }
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.bottom, 168)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
                } else {
                    ScrollView {
                        LazyVStack(spacing: 12) {
                            ForEach(filtered) { message in
                                NavigationLink {
                                    MessageDetailView(message: message)
                                } label: {
                                    MessageCardView(message: message)
                                }
                                .buttonStyle(.plain)
                            }
                        }
                        .padding(.horizontal, 16)
                        .padding(.bottom, 168)
                    }
                    .refreshable {
                        await content.refreshMessages(forceError: true)
                    }
                }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(MICAPACanvasBackground())
            .toolbar(.hidden, for: .navigationBar)
        }
        .sheet(isPresented: $showNotifications) {
            NotificationsSheetView()
        }
        .onAppear {
            Task { await content.refreshMessages(forceError: false) }
        }
    }

    private func messagesEmptyCard(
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

private struct MessageCardView: View {
    let message: PastorMessageItem

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(message.category.uppercased())
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(MICAPAColor.headingBlue)
                Spacer()
                if message.isFeatured {
                    Text("Destacado")
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(MICAPAColor.textPrimary)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 3)
                        .background(MICAPAColor.amber.opacity(0.25), in: Capsule())
                }
            }

            Text(message.title)
                .font(.headline)
                .foregroundStyle(MICAPAColor.textPrimary)

            Text(message.body)
                .font(.subheadline)
                .foregroundStyle(MICAPAColor.mutedText)
                .lineLimit(2)

            HStack(spacing: 8) {
                Text(message.author)
                if message.audioUrl != nil {
                    Text("· Audio MP3")
                }
                if message.videoUrl != nil {
                    Text("· Video")
                }
            }
            .font(.caption)
            .foregroundStyle(MICAPAColor.mutedText)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(MICAPAColor.card, in: RoundedRectangle(cornerRadius: 20))
        .overlay(
            RoundedRectangle(cornerRadius: 20)
                .stroke(MICAPAColor.border, lineWidth: 1)
        )
        .shadow(color: MICAPAColor.cardShadow, radius: 10, x: 0, y: 4)
    }
}

struct MessageDetailView: View {
    let message: PastorMessageItem

    @Environment(RadioAudioManager.self) private var audio
    @Environment(\.openURL) private var openURL

    private var isActiveAudio: Bool {
        audio.mode == .message && audio.activeMessage?.id == message.id
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                if let coverURL = APIClient.shared.resolveMediaURL(message.coverImageUrl) {
                    AsyncImage(url: coverURL) { phase in
                        if case let .success(image) = phase {
                            image
                                .resizable()
                                .scaledToFill()
                                .frame(height: 200)
                                .clipShape(RoundedRectangle(cornerRadius: 14))
                        }
                    }
                }

                Text(message.category.uppercased())
                    .font(.caption.weight(.bold))
                    .foregroundStyle(MICAPAColor.headingBlue)

                Text(message.title)
                    .font(.title2.weight(.heavy))
                    .foregroundStyle(MICAPAColor.textPrimary)

                Text(message.author)
                    .font(.subheadline)
                    .foregroundStyle(MICAPAColor.mutedText)

                if message.audioUrl != nil {
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Audio del mensaje")
                            .font(.subheadline.weight(.bold))
                            .foregroundStyle(MICAPAColor.white)
                        Text("Al reproducir este audio, la radio en vivo se pausará automáticamente.")
                            .font(.caption)
                            .foregroundStyle(Color.white.opacity(0.75))

                        ProgressView(
                            value: isActiveAudio && audio.duration > 0
                                ? min(audio.position / audio.duration, 1)
                                : 0
                        )
                        .tint(MICAPAColor.amber)

                        HStack(spacing: 12) {
                            Button("-15s") {
                                audio.seek(by: -15)
                            }
                            .disabled(!isActiveAudio)
                            .font(.caption.weight(.bold))
                            .foregroundStyle(MICAPAColor.white)
                            .frame(width: 52, height: 44)
                            .background(Color.white.opacity(0.14), in: RoundedRectangle(cornerRadius: 10))

                            Button {
                                audio.playMessage(message)
                            } label: {
                                HStack {
                                    Image(systemName: isActiveAudio && audio.isPlaying ? "pause.fill" : "play.fill")
                                    Text(isActiveAudio && audio.isPlaying ? "Pausar" : "Escuchar mensaje")
                                }
                                .font(.subheadline.weight(.heavy))
                                .foregroundStyle(MICAPAColor.navy)
                                .frame(maxWidth: .infinity, minHeight: 44)
                                .background(MICAPAColor.amber, in: RoundedRectangle(cornerRadius: 12))
                            }

                            Button("+15s") {
                                audio.seek(by: 15)
                            }
                            .disabled(!isActiveAudio)
                            .font(.caption.weight(.bold))
                            .foregroundStyle(MICAPAColor.white)
                            .frame(width: 52, height: 44)
                            .background(Color.white.opacity(0.14), in: RoundedRectangle(cornerRadius: 10))
                        }
                    }
                    .padding(16)
                    .background(MICAPAColor.navy, in: RoundedRectangle(cornerRadius: 16))
                }

                if let videoStr = message.videoUrl, let videoURL = URL(string: videoStr) {
                    Button {
                        openURL(videoURL)
                    } label: {
                        Label("Ver video del mensaje", systemImage: "play.rectangle.fill")
                            .font(.subheadline.weight(.bold))
                            .foregroundStyle(MICAPAColor.white)
                            .frame(maxWidth: .infinity, minHeight: 44)
                            .background(MICAPAColor.blue, in: RoundedRectangle(cornerRadius: 12))
                    }
                }

                Text(message.body)
                    .font(.body)
                    .foregroundStyle(MICAPAColor.textPrimary)
                    .padding(.top, 6)
            }
            .padding(18)
            .padding(.bottom, 120)
        }
        .background(MICAPAColor.canvas)
        .navigationTitle("Mensaje")
        .navigationBarTitleDisplayMode(.inline)
    }
}
