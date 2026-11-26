import { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MICAPA_COLORS } from "@micapa/shared";
import { resolveMediaUrl } from "../../src/config/env";
import { useAudio } from "../../src/contexts/AudioContext";
import { fetchMessageById, type PastorMessageItem } from "../../src/services/api";

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "0:00";
  }
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export default function MessageDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const {
    mode,
    activeMessage,
    isPlaying,
    isBuffering,
    position,
    duration,
    playMessageAudio,
    seekTo
  } = useAudio();

  const [message, setMessage] = useState<PastorMessageItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      return;
    }
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const data = await fetchMessageById(id);
        if (active) {
          setMessage(data);
        }
      } catch {
        if (active) {
          setError("No se pudo cargar este mensaje.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const isThisAudioActive = mode === "message" && activeMessage?.id === message?.id;
  const coverUri = resolveMediaUrl(message?.coverImageUrl);
  const progressPercent =
    isThisAudioActive && duration > 0 ? Math.min(100, (position / duration) * 100) : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Regresar"
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={22} color={MICAPA_COLORS.navy} />
          <Text style={styles.backText}>Volver</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={MICAPA_COLORS.blue} />
        </View>
      ) : error || !message ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error || "Mensaje no encontrado."}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {coverUri ? (
            <Image source={{ uri: coverUri }} style={styles.cover} resizeMode="cover" />
          ) : null}

          <Text style={styles.category}>{message.category}</Text>
          <Text style={styles.title}>{message.title}</Text>
          <Text style={styles.author}>
            {message.author} · {new Date(message.publishedAt).toLocaleDateString("es-HN")}
          </Text>

          {message.audioUrl ? (
            <View style={styles.audioCard}>
              <Text style={styles.audioHeading}>Audio del mensaje</Text>
              <Text style={styles.audioNote}>
                Al reproducir este audio, la radio en vivo se pausará automáticamente.
              </Text>

              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
              </View>

              <View style={styles.timeRow}>
                <Text style={styles.timeText}>
                  {isThisAudioActive ? formatTime(position) : "0:00"}
                </Text>
                <Text style={styles.timeText}>
                  {isThisAudioActive && duration > 0 ? formatTime(duration) : "--:--"}
                </Text>
              </View>

              <View style={styles.audioControls}>
                <Pressable
                  onPress={() => void seekTo(Math.max(0, position - 15))}
                  disabled={!isThisAudioActive}
                  style={styles.seekBtn}
                >
                  <Text style={styles.seekText}>-15s</Text>
                </Pressable>

                <Pressable
                  onPress={() => void playMessageAudio(message)}
                  style={styles.playAudioBtn}
                >
                  <Ionicons
                    name={
                      isThisAudioActive && isBuffering
                        ? "hourglass"
                        : isThisAudioActive && isPlaying
                          ? "pause"
                          : "play"
                    }
                    size={22}
                    color={MICAPA_COLORS.navy}
                  />
                  <Text style={styles.playAudioLabel}>
                    {isThisAudioActive && isPlaying ? "Pausar" : "Escuchar mensaje"}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => void seekTo(position + 15)}
                  disabled={!isThisAudioActive}
                  style={styles.seekBtn}
                >
                  <Text style={styles.seekText}>+15s</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {message.videoUrl ? (
            <Pressable
              onPress={() => {
                if (message.videoUrl) {
                  void Linking.openURL(message.videoUrl);
                }
              }}
              style={styles.videoButton}
            >
              <Ionicons name="videocam" size={20} color={MICAPA_COLORS.white} />
              <Text style={styles.videoButtonText}>Ver video del mensaje</Text>
            </Pressable>
          ) : null}

          <Text style={styles.body}>{message.body}</Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: MICAPA_COLORS.cream
  },
  topBar: {
    backgroundColor: MICAPA_COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0"
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 6
  },
  backText: {
    fontSize: 15,
    fontWeight: "600",
    color: MICAPA_COLORS.navy
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24
  },
  errorText: {
    color: "#B91C1C",
    fontSize: 14
  },
  content: {
    padding: 18,
    paddingBottom: 48
  },
  cover: {
    width: "100%",
    height: 200,
    borderRadius: 14,
    marginBottom: 16
  },
  category: {
    fontSize: 12,
    fontWeight: "700",
    color: MICAPA_COLORS.blue,
    textTransform: "uppercase"
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: MICAPA_COLORS.navy,
    marginTop: 6
  },
  author: {
    fontSize: 13,
    color: "#475569",
    marginTop: 4
  },
  audioCard: {
    marginTop: 18,
    backgroundColor: MICAPA_COLORS.navy,
    borderRadius: 16,
    padding: 16
  },
  audioHeading: {
    color: MICAPA_COLORS.white,
    fontSize: 15,
    fontWeight: "700"
  },
  audioNote: {
    color: "#CBD5E1",
    fontSize: 12,
    marginTop: 4
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    marginTop: 14,
    overflow: "hidden"
  },
  progressFill: {
    height: "100%",
    backgroundColor: MICAPA_COLORS.amber
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6
  },
  timeText: {
    color: "#CBD5E1",
    fontSize: 11
  },
  audioControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 12
  },
  seekBtn: {
    minHeight: 44,
    minWidth: 52,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    alignItems: "center",
    justifyContent: "center"
  },
  seekText: {
    color: MICAPA_COLORS.white,
    fontSize: 12,
    fontWeight: "700"
  },
  playAudioBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: MICAPA_COLORS.amber,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 14
  },
  playAudioLabel: {
    color: MICAPA_COLORS.navy,
    fontSize: 14,
    fontWeight: "800"
  },
  videoButton: {
    marginTop: 14,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: MICAPA_COLORS.blue,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  },
  videoButtonText: {
    color: MICAPA_COLORS.white,
    fontSize: 14,
    fontWeight: "700"
  },
  body: {
    fontSize: 16,
    lineHeight: 26,
    color: "#1E293B",
    marginTop: 20
  }
});
