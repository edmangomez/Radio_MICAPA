import { useCallback, useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MICAPA_COLORS } from "@micapa/shared";
import { AdBanner } from "../../src/components/AdBanner";
import { useAudio } from "../../src/contexts/AudioContext";
import { type ActiveAd } from "../../src/services/api";
import {
  getCachedBannerAds,
  refreshBannerAdsCache
} from "../../src/services/contentCache";

export default function RadioScreen() {
  const router = useRouter();
  const {
    station,
    nowPlaying,
    mode,
    isPlaying,
    isBuffering,
    volume,
    error,
    toggleLiveRadio,
    setVolumeLevel,
    refreshStationAndMetadata
  } = useAudio();

  const [bannerAds, setBannerAds] = useState<ActiveAd[]>(() => getCachedBannerAds());

  const loadAds = useCallback(async () => {
    try {
      const ads = await refreshBannerAdsCache();
      setBannerAds(ads);
    } catch {
      // Silencioso si no hay red
    }
  }, []);

  useEffect(() => {
    void loadAds();
  }, [loadAds]);

  useFocusEffect(
    useCallback(() => {
      void loadAds();
    }, [loadAds])
  );

  const isRadioActive = mode === "live";
  const radioPlaying = isRadioActive && isPlaying;
  const radioBuffering = isRadioActive && isBuffering;

  const songTitle = nowPlaying?.title || station.stationName.replace("—", "|");
  const songArtist = nowPlaying?.artist || station.slogan;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View style={styles.bellSpacer} />
          <View style={styles.headerCenter}>
            <Text style={styles.stationName}>
              {station.stationName.replace("—", "|")}
            </Text>
            <Text style={styles.slogan}>{station.slogan}</Text>
          </View>
          <Pressable
            onPress={() => router.push("/notifications" as never)}
            accessibilityRole="button"
            accessibilityLabel="Ver notificaciones"
            style={styles.bellButton}
          >
            <Ionicons name="notifications-outline" size={22} color={MICAPA_COLORS.white} />
          </Pressable>
        </View>

        <View style={styles.artworkCard}>
          {nowPlaying?.artworkUrl ? (
            <Image
              source={{ uri: nowPlaying.artworkUrl }}
              style={styles.artworkImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.artworkFallback}>
              <Text style={styles.monogram}>MICAPA</Text>
              <Text style={styles.monogramSub}>Radio del Camino</Text>
            </View>
          )}
        </View>

        <View style={styles.statusRow}>
          <View style={styles.livePill}>
            <View
              style={[
                styles.liveDot,
                nowPlaying?.isOnline ? styles.liveDotOnline : styles.liveDotOffline
              ]}
            />
            <Text style={styles.liveLabel}>
              {nowPlaying?.isLive && nowPlaying.streamerName
                ? `EN VIVO: ${nowPlaying.streamerName}`
                : nowPlaying?.isOnline
                  ? "SEÑAL EN LÍNEA"
                  : "RADIO ONLINE"}
            </Text>
          </View>

          {station.showListenerCount && nowPlaying?.isOnline ? (
            <Text style={styles.listenersText}>
              {nowPlaying.listenersCurrent} oyentes
            </Text>
          ) : null}
        </View>

        <View style={styles.trackInfo}>
          <Text numberOfLines={2} style={styles.trackTitle}>
            {songTitle}
          </Text>
          <Text numberOfLines={1} style={styles.trackArtist}>
            {songArtist}
          </Text>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.controlsArea}>
          <Pressable
            onPress={() => void toggleLiveRadio()}
            accessibilityRole="button"
            accessibilityLabel={
              radioPlaying ? "Pausar radio en vivo" : "Reproducir radio en vivo"
            }
            style={({ pressed }) => [
              styles.playButton,
              pressed && styles.playButtonPressed
            ]}
          >
            {radioBuffering ? (
              <ActivityIndicator size="large" color={MICAPA_COLORS.navy} />
            ) : (
              <Ionicons
                name={radioPlaying ? "pause" : "play"}
                size={34}
                color={MICAPA_COLORS.navy}
              />
            )}
          </Pressable>

          <Text style={styles.playStateHint}>
            {radioBuffering
              ? "Conectando..."
              : radioPlaying
                ? "Tocando en vivo"
                : "Toca para escuchar en vivo"}
          </Text>

          <View style={styles.volumeRow}>
            <Pressable
              onPress={() => void setVolumeLevel(volume - 0.2)}
              accessibilityRole="button"
              accessibilityLabel="Bajar volumen"
              style={styles.volButton}
            >
              <Ionicons name="volume-low" size={20} color={MICAPA_COLORS.white} />
            </Pressable>

            <View style={styles.volumeTrack}>
              <View
                style={[styles.volumeFill, { width: `${Math.round(volume * 100)}%` }]}
              />
            </View>

            <Pressable
              onPress={() => void setVolumeLevel(volume + 0.2)}
              accessibilityRole="button"
              accessibilityLabel="Subir volumen"
              style={styles.volButton}
            >
              <Ionicons name="volume-high" size={20} color={MICAPA_COLORS.white} />
            </Pressable>

            <Pressable
              onPress={() => {
                void refreshStationAndMetadata();
                void loadAds();
              }}
              accessibilityRole="button"
              accessibilityLabel="Actualizar señal"
              style={styles.volButton}
            >
              <Ionicons name="refresh" size={18} color="#CBD5E1" />
            </Pressable>
          </View>
        </View>

        {bannerAds.length > 0 ? (
          <View style={styles.adSection}>
            <AdBanner ads={bannerAds} placement="PLAYER_BANNER" />
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: MICAPA_COLORS.navy
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 20,
    gap: 8
  },
  bellSpacer: {
    width: 38,
    height: 38
  },
  headerCenter: {
    flex: 1,
    alignItems: "center"
  },
  bellButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center"
  },
  stationName: {
    color: MICAPA_COLORS.white,
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center"
  },
  slogan: {
    color: "#94A3B8",
    fontSize: 13,
    marginTop: 4,
    textAlign: "center"
  },
  artworkCard: {
    alignSelf: "center",
    width: 230,
    height: 230,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
    backgroundColor: "#13223E"
  },
  artworkImage: {
    width: "100%",
    height: "100%"
  },
  artworkFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16
  },
  monogram: {
    color: MICAPA_COLORS.amber,
    fontSize: 32,
    fontWeight: "900",
    letterSpacing: 3
  },
  monogramSub: {
    color: "#CBD5E1",
    fontSize: 13,
    marginTop: 6
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginTop: 20
  },
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(245, 158, 11, 0.16)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  liveDotOnline: {
    backgroundColor: MICAPA_COLORS.amber
  },
  liveDotOffline: {
    backgroundColor: "#64748B"
  },
  liveLabel: {
    color: MICAPA_COLORS.amber,
    fontSize: 11,
    fontWeight: "800"
  },
  listenersText: {
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "600"
  },
  trackInfo: {
    alignItems: "center",
    marginTop: 14,
    paddingHorizontal: 8
  },
  trackTitle: {
    color: MICAPA_COLORS.white,
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center"
  },
  trackArtist: {
    color: "#CBD5E1",
    fontSize: 14,
    marginTop: 4,
    textAlign: "center"
  },
  errorBanner: {
    marginTop: 14,
    backgroundColor: "rgba(239, 68, 68, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.4)",
    borderRadius: 12,
    padding: 12
  },
  errorText: {
    color: "#FECACA",
    fontSize: 13,
    textAlign: "center"
  },
  controlsArea: {
    alignItems: "center",
    marginTop: 22
  },
  playButton: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: MICAPA_COLORS.amber,
    alignItems: "center",
    justifyContent: "center"
  },
  playButtonPressed: {
    opacity: 0.85
  },
  playStateHint: {
    color: "#CBD5E1",
    fontSize: 12,
    marginTop: 10
  },
  volumeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 18,
    width: "100%",
    maxWidth: 320
  },
  volButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center"
  },
  volumeTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    overflow: "hidden"
  },
  volumeFill: {
    height: "100%",
    backgroundColor: MICAPA_COLORS.amber
  },
  adSection: {
    marginTop: 24
  }
});
