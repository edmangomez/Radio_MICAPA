import SwiftUI

struct MessagesTabView: View {
    @State private var messages: [PastorMessageItem] = []
    @State private var searchText = ""
    @State private var isLoading = true
    @State private var errorMessage: String?
    @State private var showNotifications = false

    private var filtered: [PastorMessageItem] {
        let q = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !q.isEmpty else { return messages }
        return messages.filter {
            $0.title.lowercased().contains(q)
                || $0.body.lowercased().contains(q)
                || $0.category.lowercased().contains(q)
        }
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                HStack(spacing: 8) {
                    Image(systemName: "magnifyingglass")
                        .foregroundStyle(MICAPAColor.mutedText)
                    TextField(
                        "",
                        text: $searchText,
                        prompt: Text("Buscar mensaje o tema...")
                            .foregroundColor(MICAPAColor.mutedText)
                    )
                    .foregroundStyle(MICAPAColor.navy)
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
                .padding(.horizontal, 12)
                .padding(.vertical, 10)
                .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 12))
                .overlay(
                    RoundedRectangle(cornerRadius: 12)
                        .stroke(Color(red: 203 / 255, green: 213 / 255, blue: 225 / 255), lineWidth: 1)
                )
                .padding(.horizontal, 16)
                .padding(.vertical, 10)
                .background(MICAPAColor.cream)

                Divider()

                Group {
                if isLoading {
                    VStack(spacing: 12) {
                        ProgressView()
                        Text("Cargando mensajes...")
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
                            Task { await loadMessages() }
                        }
                        .buttonStyle(.borderedProminent)
                        .tint(MICAPAColor.blue)
                    }
                    .padding(24)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else if filtered.isEmpty {
                    VStack(spacing: 8) {
                        Text("No hay mensajes disponibles")
                            .font(.headline)
                            .foregroundStyle(MICAPAColor.navy)
                        Text("Los devocionales y mensajes del pastor aparecerán aquí.")
                            .font(.subheadline)
                            .foregroundStyle(MICAPAColor.mutedText)
                            .multilineTextAlignment(.center)
                    }
                    .padding(24)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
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
                        .padding(16)
                        .padding(.bottom, 72)
                    }
                    .refreshable {
                        await loadMessages()
                    }
                }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(MICAPAColor.cream)
            .navigationTitle("Mensajes del Pastor")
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
        .task {
            await loadMessages()
        }
    }

    private func loadMessages() async {
        isLoading = true
        errorMessage = nil
        do {
            messages = try await APIClient.shared.fetchMessages()
        } catch {
            errorMessage = "No se pudo conectar al servidor (\(APIClient.shared.baseURLString))."
        }
        isLoading = false
    }
}

private struct MessageCardView: View {
    let message: PastorMessageItem

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(message.category.uppercased())
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(MICAPAColor.blue)
                Spacer()
                if message.isFeatured {
                    Text("Destacado")
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(MICAPAColor.navy)
                        .padding(.horizontal, 8)
                        .padding(.vertical, 3)
                        .background(MICAPAColor.amber.opacity(0.25), in: Capsule())
                }
            }

            Text(message.title)
                .font(.headline)
                .foregroundStyle(MICAPAColor.navy)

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
            .foregroundStyle(.secondary)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 14))
        .overlay(
            RoundedRectangle(cornerRadius: 14)
                .stroke(MICAPAColor.border, lineWidth: 1)
        )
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
                    .foregroundStyle(MICAPAColor.blue)

                Text(message.title)
                    .font(.title2.weight(.heavy))
                    .foregroundStyle(MICAPAColor.navy)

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
                    .foregroundStyle(MICAPAColor.navy)
                    .padding(.top, 6)
            }
            .padding(18)
        }
        .background(MICAPAColor.cream)
        .navigationTitle("Mensaje")
        .navigationBarTitleDisplayMode(.inline)
    }
}
