import AVFoundation
import Foundation
import MediaPlayer
import Observation

enum AudioPlaybackMode: Equatable {
    case idle
    case live
    case message
}

@MainActor
@Observable
final class RadioAudioManager {
    var station: StationSettings = .default
    var nowPlaying: ParsedNowPlaying?
    var mode: AudioPlaybackMode = .idle
    var activeMessage: PastorMessageItem?
    var isPlaying = false
    var isBuffering = false
    var volume: Float = 1.0
    var position: Double = 0
    var duration: Double = 0
    var errorMessage: String?

    private var player: AVPlayer?
    private var timeObserver: Any?
    private var pollingTask: Task<Void, Never>?
    private var impressionTimestamps: [String: Date] = [:]

    init() {
        configureAudioSession()
        configureRemoteCommands()
        startPolling()
        Task {
            await refreshStationAndMetadata()
        }
    }

    private func configureAudioSession() {
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playback, mode: .default)
        try? session.setActive(true)
    }

    private func configureRemoteCommands() {
        let center = MPRemoteCommandCenter.shared()
        center.playCommand.addTarget { [weak self] _ in
            Task { @MainActor in
                self?.resumeOrStartRadio()
            }
            return .success
        }
        center.pauseCommand.addTarget { [weak self] _ in
            Task { @MainActor in
                self?.pause()
            }
            return .success
        }
        center.togglePlayPauseCommand.addTarget { [weak self] _ in
            Task { @MainActor in
                self?.togglePlayPause()
            }
            return .success
        }
    }

    private func startPolling() {
        pollingTask?.cancel()
        pollingTask = Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(15))
                if Task.isCancelled { break }
                await self?.fetchMetadataOnly()
            }
        }
    }

    func refreshStationAndMetadata() async {
        if let remoteStation = try? await APIClient.shared.fetchStation() {
            station = remoteStation
        }
        await fetchMetadataOnly()
    }

    func fetchMetadataOnly() async {
        guard let parsed = try? await APIClient.shared.fetchNowPlaying(
            from: station.nowPlayingUrl,
            fallbackStationName: station.stationName
        ) else {
            return
        }
        nowPlaying = parsed
        if mode == .live {
            updateNowPlayingInfo(title: parsed.title, artist: parsed.artist)
        }
    }

    func toggleLiveRadio() {
        errorMessage = nil
        if mode == .live {
            if isPlaying {
                pause()
            } else {
                resume()
            }
            return
        }

        guard let url = URL(string: station.streamUrl) else {
            errorMessage = "URL de transmisión inválida."
            return
        }

        activeMessage = nil
        mode = .live
        position = 0
        duration = 0
        startPlayback(url: url)
        updateNowPlayingInfo(
            title: nowPlaying?.title ?? station.stationName,
            artist: nowPlaying?.artist ?? station.slogan
        )
    }

    func restartLiveRadio() {
        errorMessage = nil
        guard let url = URL(string: station.streamUrl) else {
            errorMessage = "URL de transmisión inválida."
            return
        }

        activeMessage = nil
        mode = .live
        position = 0
        duration = 0
        configureAudioSession()
        startPlayback(url: url)
        updateNowPlayingInfo(
            title: nowPlaying?.title ?? station.stationName,
            artist: nowPlaying?.artist ?? station.slogan
        )
    }

    func playMessage(_ message: PastorMessageItem) {
        errorMessage = nil
        if mode == .message, activeMessage?.id == message.id {
            if isPlaying {
                pause()
            } else {
                resume()
            }
            return
        }

        guard let url = APIClient.shared.resolveMediaURL(message.audioUrl) else {
            errorMessage = "Este mensaje no tiene audio disponible."
            return
        }

        // Pausa/reemplaza automaticamente la radio en vivo
        activeMessage = message
        mode = .message
        position = 0
        duration = 0
        startPlayback(url: url)
        updateNowPlayingInfo(title: message.title, artist: message.author)
    }

    func togglePlayPause() {
        switch mode {
        case .idle:
            toggleLiveRadio()
        case .live, .message:
            if isPlaying {
                pause()
            } else {
                resume()
            }
        }
    }

    private func resumeOrStartRadio() {
        if mode == .idle {
            toggleLiveRadio()
        } else {
            resume()
        }
    }

    private func startPlayback(url: URL) {
        cleanupPlayerObservers()
        isBuffering = true
        let item = AVPlayerItem(url: url)
        let newPlayer = AVPlayer(playerItem: item)
        newPlayer.volume = volume
        player = newPlayer

        let interval = CMTime(seconds: 0.5, preferredTimescale: 600)
        timeObserver = newPlayer.addPeriodicTimeObserver(forInterval: interval, queue: .main) { [weak self] time in
            Task { @MainActor [weak self] in
                guard let self, let currentPlayer = self.player else { return }
                self.isPlaying = currentPlayer.timeControlStatus == .playing
                self.isBuffering = currentPlayer.timeControlStatus == .waitingToPlayAtSpecifiedRate
                self.position = max(0, time.seconds.isFinite ? time.seconds : 0)
                if let itemDuration = currentPlayer.currentItem?.duration.seconds,
                   itemDuration.isFinite && itemDuration > 0 {
                    self.duration = itemDuration
                }
            }
        }

        newPlayer.play()
        isPlaying = true
    }

    func pause() {
        player?.pause()
        isPlaying = false
        isBuffering = false
    }

    func resume() {
        configureAudioSession()
        player?.play()
        isPlaying = true
    }

    func setVolume(_ nextVolume: Float) {
        let clamped = max(0, min(1, nextVolume))
        volume = clamped
        player?.volume = clamped
    }

    func seek(by deltaSeconds: Double) {
        guard mode == .message, let player else { return }
        let target = max(0, position + deltaSeconds)
        let cmTime = CMTime(seconds: target, preferredTimescale: 600)
        player.seek(to: cmTime)
        position = target
    }

    func shouldTrackImpression(adId: String, now: Date = .now) -> Bool {
        if let last = impressionTimestamps[adId], now.timeIntervalSince(last) < 300 {
            return false
        }
        impressionTimestamps[adId] = now
        return true
    }

    private func updateNowPlayingInfo(title: String, artist: String) {
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: title,
            MPMediaItemPropertyArtist: artist,
            MPNowPlayingInfoPropertyIsLiveStream: mode == .live
        ]
        if mode == .message && duration > 0 {
            info[MPMediaItemPropertyPlaybackDuration] = duration
            info[MPNowPlayingInfoPropertyElapsedPlaybackTime] = position
        }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
    }

    private func cleanupPlayerObservers() {
        if let timeObserver, let player {
            player.removeTimeObserver(timeObserver)
        }
        timeObserver = nil
        player?.pause()
        player = nil
    }
}
