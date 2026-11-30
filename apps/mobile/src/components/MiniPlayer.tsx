import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MICAPA_COLORS } from "@micapa/shared";
import { useAudio } from "../contexts/AudioContext";
import { useTheme } from "../contexts/ThemeContext";

export function MiniPlayer() {
  const pathname = usePathname();
  const router = useRouter();
  const { colors } = useTheme();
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
    <View style={[styles.wrapper, { backgroundColor: colors.dockBg }]}>
      <Pressable
        onPress={handleOpenDestination}
        accessibilityRole="button"
        accessibilityLabel={`Reproduciendo: ${title}`}
        style={styles.infoArea}
      >
        <View style={[styles.badge, { backgroundColor: colors.orange }]}>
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
        style={[styles.playButton, { backgroundColor: colors.orange }]}
      >
        <Ionicons
          name={isBuffering ? "hourglass" : isPlaying ? "pause" : "play"}
          size={18}
          color={MICAPA_COLORS.white}
        />
      </Pressable>
    </View>
  );
}

const ROYAL_BLUE = "#0B3B8C";
const ORANGE = "#F06E00";

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: ROYAL_BLUE,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 12,
    shadowColor: ROYAL_BLUE,
    shadowOpacity: 0.24,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5
  },
  infoArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 44
  },
  badge: {
    backgroundColor: ORANGE,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999
  },
  badgeText: {
    color: MICAPA_COLORS.white,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ORANGE,
    alignItems: "center",
    justifyContent: "center"
  }
});
