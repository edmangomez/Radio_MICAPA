import TrackPlayer, {
  AppKilledPlaybackBehavior,
  Capability
} from "react-native-track-player";

let setupPromise: Promise<void> | null = null;

export async function ensureTrackPlayerReady(): Promise<void> {
  if (!setupPromise) {
    setupPromise = (async () => {
      try {
        await TrackPlayer.setupPlayer({
          autoHandleInterruptions: true
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (!message.toLowerCase().includes("already been initialized")) {
          setupPromise = null;
          throw err;
        }
      }

      await TrackPlayer.updateOptions({
        android: {
          appKilledPlaybackBehavior: AppKilledPlaybackBehavior.ContinuePlayback
        },
        capabilities: [
          Capability.Play,
          Capability.Pause,
          Capability.Stop,
          Capability.SeekTo
        ],
        compactCapabilities: [Capability.Play, Capability.Pause]
      });
    })();
  }
  return setupPromise;
}

export async function loadAndPlayLiveRadio(
  streamUrl: string,
  metadata: {
    title: string;
    artist: string;
    artwork?: string | null;
  }
): Promise<void> {
  await ensureTrackPlayerReady();
  await TrackPlayer.reset();
  await TrackPlayer.add({
    id: "micapa-live-radio",
    url: streamUrl,
    title: metadata.title,
    artist: metadata.artist,
    artwork: metadata.artwork ?? undefined,
    isLiveStream: true
  });
  await TrackPlayer.play();
}

export async function loadAndPlayMessageAudio(
  audioUrl: string,
  metadata: {
    id: string;
    title: string;
    artist: string;
    artwork?: string | null;
  }
): Promise<void> {
  await ensureTrackPlayerReady();
  await TrackPlayer.reset();
  await TrackPlayer.add({
    id: `message-${metadata.id}`,
    url: audioUrl,
    title: metadata.title,
    artist: metadata.artist,
    artwork: metadata.artwork ?? undefined,
    isLiveStream: false
  });
  await TrackPlayer.play();
}

export async function updateLiveTrackMetadata(metadata: {
  title: string;
  artist: string;
  artwork?: string | null;
}): Promise<void> {
  try {
    await ensureTrackPlayerReady();
    await TrackPlayer.updateNowPlayingMetadata({
      title: metadata.title,
      artist: metadata.artist,
      artwork: metadata.artwork ?? undefined
    });
  } catch {
    // Evitar errores si no hay pista activa en pantalla bloqueada
  }
}

export async function pausePlayback(): Promise<void> {
  await ensureTrackPlayerReady();
  await TrackPlayer.pause();
}

export async function resumePlayback(): Promise<void> {
  await ensureTrackPlayerReady();
  await TrackPlayer.play();
}

export async function stopPlayback(): Promise<void> {
  await ensureTrackPlayerReady();
  await TrackPlayer.reset();
}

export async function setPlayerVolume(volume: number): Promise<void> {
  await ensureTrackPlayerReady();
  const clamped = Math.max(0, Math.min(1, volume));
  await TrackPlayer.setVolume(clamped);
}

export async function seekPlayback(positionSeconds: number): Promise<void> {
  await ensureTrackPlayerReady();
  await TrackPlayer.seekTo(Math.max(0, positionSeconds));
}
