import { useEffect, useState } from "react";
import {
  Image,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
import {
  buildAdActionUrl,
  MICAPA_COLORS,
  type AdActionType
} from "@micapa/shared";
import { resolveMediaUrl } from "../config/env";
import { adImpressionTracker } from "../services/adDeduplication";
import { trackAdEvent, type ActiveAd } from "../services/api";

interface AdBannerProps {
  ads: ActiveAd[];
  placement: "PLAYER_BANNER" | "FEED_CARD";
}

const ACTION_LABEL: Record<AdActionType, string> = {
  WHATSAPP: "WhatsApp",
  URL: "Visitar",
  PHONE: "Llamar"
};

export function AdBanner({ ads, placement }: AdBannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [ads.length]);

  useEffect(() => {
    if (placement !== "PLAYER_BANNER" || ads.length <= 1) {
      return;
    }
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ads.length);
    }, 10000);
    return () => clearInterval(interval);
  }, [ads.length, placement]);

  const currentAd = ads[activeIndex % Math.max(1, ads.length)];

  useEffect(() => {
    if (!currentAd) {
      return;
    }
    if (adImpressionTracker.shouldTrack(currentAd.id)) {
      void trackAdEvent(currentAd.id, "impression").catch(() => {
        // Silencioso para no afectar la experiencia del oyente
      });
    }
  }, [currentAd]);

  if (!currentAd) {
    return null;
  }

  const imageUri = resolveMediaUrl(currentAd.imageUrl);

  const handlePress = async () => {
    void trackAdEvent(currentAd.id, "click").catch(() => {
      // Silencioso
    });
    const url = buildAdActionUrl(currentAd.actionType, currentAd.actionValue);
    try {
      await Linking.openURL(url);
    } catch {
      // Ignorar si el dispositivo no tiene handler para tel/url
    }
  };

  const isPlayer = placement === "PLAYER_BANNER";

  return (
    <View style={[styles.container, isPlayer ? styles.playerContainer : styles.feedContainer]}>
      <Pressable
        onPress={() => void handlePress()}
        accessibilityRole="button"
        accessibilityLabel={`Patrocinado por ${currentAd.sponsorName}: ${currentAd.title}`}
        style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
      >
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={isPlayer ? styles.playerImage : styles.feedImage}
            resizeMode="cover"
          />
        ) : null}

        <View style={styles.content}>
          <View style={styles.textBlock}>
            <Text style={[styles.sponsorLabel, isPlayer ? styles.sponsorLight : styles.sponsorDark]}>
              Patrocinado · {currentAd.sponsorName}
            </Text>
            <Text
              numberOfLines={2}
              style={[styles.title, isPlayer ? styles.titleLight : styles.titleDark]}
            >
              {currentAd.title}
            </Text>
          </View>

          <View style={styles.ctaBadge}>
            <Text style={styles.ctaText}>{ACTION_LABEL[currentAd.actionType]}</Text>
          </View>
        </View>
      </Pressable>

      {isPlayer && ads.length > 1 ? (
        <View style={styles.dotsRow}>
          {ads.map((ad, idx) => (
            <View
              key={ad.id}
              style={[
                styles.dot,
                idx === activeIndex % ads.length ? styles.dotActive : styles.dotInactive
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 14,
    overflow: "hidden"
  },
  playerContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)"
  },
  feedContainer: {
    backgroundColor: MICAPA_COLORS.white,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginVertical: 8
  },
  pressable: {
    minHeight: 68
  },
  pressed: {
    opacity: 0.88
  },
  playerImage: {
    width: "100%",
    height: 84
  },
  feedImage: {
    width: "100%",
    height: 140
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  textBlock: {
    flex: 1
  },
  sponsorLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 2
  },
  sponsorLight: {
    color: MICAPA_COLORS.amber
  },
  sponsorDark: {
    color: MICAPA_COLORS.blue
  },
  title: {
    fontSize: 14,
    fontWeight: "700"
  },
  titleLight: {
    color: MICAPA_COLORS.white
  },
  titleDark: {
    color: MICAPA_COLORS.navy
  },
  ctaBadge: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: MICAPA_COLORS.amber,
    alignItems: "center",
    justifyContent: "center"
  },
  ctaText: {
    fontSize: 12,
    fontWeight: "800",
    color: MICAPA_COLORS.navy
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    paddingBottom: 8
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  dotActive: {
    backgroundColor: MICAPA_COLORS.amber
  },
  dotInactive: {
    backgroundColor: "rgba(255, 255, 255, 0.3)"
  }
});
