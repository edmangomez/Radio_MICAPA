import { useCallback, useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MICAPA_COLORS } from "@micapa/shared";
import { AdBanner } from "../../src/components/AdBanner";
import { ScreenHeaderCard } from "../../src/components/ScreenHeaderCard";
import { useAudio } from "../../src/contexts/AudioContext";
import { type ActiveAd } from "../../src/services/api";
import {
  getCachedBannerAds,
  refreshBannerAdsCache
} from "../../src/services/contentCache";

const ROYAL_BLUE = "#0B3B8C";
const SOFT_BLUE = "#E8F0FC";
const ORANGE = "#F06E00";
const CANVAS = "#F2F6FC";

export default function RadioScreen() {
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
  const [refreshing, setRefreshing] = useState(false);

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

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([refreshStationAndMetadata(), loadAds()]);
    setRefreshing(false);
  };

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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={ROYAL_BLUE}
          />
        }
      >
        <ScreenHeaderCard title="RADIO EN VIVO" subtitle={station.slogan} />

        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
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
              <View style={styles.listenersPill}>
                <Ionicons name="headset" size={12} color={MICAPA_COLORS.white} />
                <Text style={styles.listenersText}>
                  {nowPlaying.listenersCurrent} oyentes
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.heroMediaRow}>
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
                  <Text style={styles.monogramSub}>Radio</Text>
                </View>
              )}
            </View>

            <View style={styles.trackInfoCol}>
              <Text numberOfLines={1} style={styles.stationTag}>
                {station.stationName.replace("—", "|")}
              </Text>
              <Text numberOfLines={2} style={styles.trackTitle}>
                {songTitle}
              </Text>
              <Text numberOfLines={1} style={styles.trackArtist}>
                {songArtist}
              </Text>
            </View>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={() => void toggleLiveRadio()}
            accessibilityRole="button"
            accessibilityLabel={
              radioPlaying ? "Pausar radio en vivo" : "Reproducir radio en vivo"
            }
            style={({ pressed }) => [
              styles.ctaButton,
              pressed && styles.ctaButtonPressed
            ]}
          >
            <View style={styles.ctaIconBadge}>
              {radioBuffering ? (
                <ActivityIndicator size="small" color={ORANGE} />
              ) : (
                <Ionicons
                  name={radioPlaying ? "pause" : "play"}
                  size={16}
                  color={ORANGE}
                />
              )}
            </View>
            <Text style={styles.ctaButtonText}>
              {radioBuffering
                ? "Conectando señal..."
                : radioPlaying
                  ? "Pausar transmisión"
                  : "Escuchar en vivo"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.controlsCard}>
          <Pressable
            onPress={() => void setVolumeLevel(volume - 0.2)}
            accessibilityRole="button"
            accessibilityLabel="Bajar volumen"
            style={styles.volIconBtn}
          >
            <Ionicons name="volume-low" size={20} color={ROYAL_BLUE} />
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
            style={styles.volIconBtn}
          >
            <Ionicons name="volume-high" size={20} color={ROYAL_BLUE} />
          </Pressable>

          <Pressable
            onPress={() => void handleRefresh()}
            accessibilityRole="button"
            accessibilityLabel="Actualizar señal"
            style={styles.refreshBtn}
          >
            <Ionicons name="refresh" size={18} color={ROYAL_BLUE} />
          </Pressable>
        </View>

        {bannerAds.length > 0 ? (
          <AdBanner ads={bannerAds} placement="PLAYER_BANNER" />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: CANVAS
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 118,
    gap: 16
  },
  heroCard: {
    backgroundColor: ROYAL_BLUE,
    borderRadius: 24,
    padding: 18,
    gap: 16,
    shadowColor: ROYAL_BLUE,
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8
  },
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  liveDotOnline: {
    backgroundColor: ORANGE
  },
  liveDotOffline: {
    backgroundColor: "rgba(255, 255, 255, 0.5)"
  },
  liveLabel: {
    color: MICAPA_COLORS.white,
    fontSize: 11,
    fontWeight: "800"
  },
  listenersPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999
  },
  listenersText: {
    color: MICAPA_COLORS.white,
    fontSize: 11,
    fontWeight: "700"
  },
  heroMediaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16
  },
  artworkCard: {
    width: 112,
    height: 112,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.24)",
    backgroundColor: "rgba(255, 255, 255, 0.14)"
  },
  artworkImage: {
    width: "100%",
    height: "100%"
  },
  artworkFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 8
  },
  monogram: {
    color: MICAPA_COLORS.white,
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: 2
  },
  monogramSub: {
    color: "#BFDBFE",
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2
  },
  trackInfoCol: {
    flex: 1,
    gap: 5
  },
  stationTag: {
    color: "rgba(255, 255, 255, 0.78)",
    fontSize: 11,
    fontWeight: "700"
  },
  trackTitle: {
    color: MICAPA_COLORS.white,
    fontSize: 19,
    fontWeight: "800"
  },
  trackArtist: {
    color: "#BFDBFE",
    fontSize: 14
  },
  errorBanner: {
    backgroundColor: "rgba(239, 68, 68, 0.22)",
    borderRadius: 12,
    padding: 10
  },
  errorText: {
    color: "#FECACA",
    fontSize: 13,
    textAlign: "center"
  },
  ctaButton: {
    minHeight: 52,
    borderRadius: 999,
    backgroundColor: ORANGE,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowColor: ORANGE,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4
  },
  ctaButtonPressed: {
    opacity: 0.9
  },
  ctaIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: MICAPA_COLORS.white,
    alignItems: "center",
    justifyContent: "center"
  },
  ctaButtonText: {
    color: MICAPA_COLORS.white,
    fontSize: 15,
    fontWeight: "800"
  },
  controlsCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E4ECF7",
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: ROYAL_BLUE,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2
  },
  volIconBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center"
  },
  volumeTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: SOFT_BLUE,
    overflow: "hidden"
  },
  volumeFill: {
    height: "100%",
    backgroundColor: ORANGE
  },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: SOFT_BLUE,
    alignItems: "center",
    justifyContent: "center"
  }
});
