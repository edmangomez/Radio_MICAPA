import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MICAPA_COLORS } from "@micapa/shared";
import { useAudio } from "../contexts/AudioContext";

export function MiniPlayer() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    mode,
    station,
    nowPlaying,
    activeMessage,
    isPlaying,
    isBuffering,
    togglePlayPause
  } = useAudio();

  if (mode === "idle") {
    return null;
  }

  const isOnRadioTab = pathname === "/" || pathname === "/(tabs)";
  if (mode === "live" && isOnRadioTab) {
    return null;
  }

  const title =
    mode === "message" && activeMessage
      ? activeMessage.title
      : nowPlaying?.title || station.stationName;

  const subtitle =
    mode === "message" && activeMessage
      ? `Mensaje · ${activeMessage.author}`
      : nowPlaying?.artist || "Radio en vivo";

  const handleOpenDestination = () => {
    if (mode === "message" && activeMessage) {
      router.push(`/message/${activeMessage.id}`);
      return;
    }
    router.push("/(tabs)");
  };

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={handleOpenDestination}
        accessibilityRole="button"
        accessibilityLabel={`Reproduciendo: ${title}`}
        style={styles.infoArea}
      >
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {mode === "message" ? "AUDIO" : "EN VIVO"}
          </Text>
        </View>
        <View style={styles.textWrap}>
          <Text numberOfLines={1} style={styles.title}>
            {title}
          </Text>
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        </View>
      </Pressable>

      <Pressable
        onPress={() => void togglePlayPause()}
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? "Pausar audio" : "Reproducir audio"}
        style={styles.playButton}
      >
        <Ionicons
          name={isBuffering ? "hourglass" : isPlaying ? "pause" : "play"}
          size={20}
          color={MICAPA_COLORS.navy}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: MICAPA_COLORS.navy,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.12)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 12
  },
  infoArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44
  },
  badge: {
    backgroundColor: "rgba(245, 158, 11, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  badgeText: {
    color: MICAPA_COLORS.amber,
    fontSize: 10,
    fontWeight: "800"
  },
  textWrap: {
    flex: 1
  },
  title: {
    color: MICAPA_COLORS.white,
    fontSize: 13,
    fontWeight: "700"
  },
  subtitle: {
    color: "#CBD5E1",
    fontSize: 11
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: MICAPA_COLORS.amber,
    alignItems: "center",
    justifyContent: "center"
  }
});
