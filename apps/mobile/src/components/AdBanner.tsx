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
import { useTheme } from "../contexts/ThemeContext";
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
  const { colors } = useTheme();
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
    <View
      style={[
        styles.container,
        isPlayer ? styles.playerContainer : styles.feedContainer,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          shadowColor: colors.royalBlue
        }
      ]}
    >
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
            <Text style={[styles.sponsorLabel, { color: colors.headingBlue }]}>
              Patrocinado · {currentAd.sponsorName}
            </Text>
            <Text numberOfLines={2} style={[styles.title, { color: colors.textPrimary }]}>
              {currentAd.title}
            </Text>
          </View>

          <View style={[styles.ctaBadge, { backgroundColor: colors.orange }]}>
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
                idx === activeIndex % ads.length
                  ? { backgroundColor: colors.orange }
                  : { backgroundColor: `${colors.headingBlue}48` }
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
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: MICAPA_COLORS.white,
    borderWidth: 1,
    borderColor: "#E4ECF7",
    shadowColor: "#0B3B8C",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },
  playerContainer: {
    marginTop: 2
  },
  feedContainer: {
    marginVertical: 6
  },
  pressable: {
    minHeight: 68
  },
  pressed: {
    opacity: 0.92
  },
  playerImage: {
    width: "100%",
    height: 220
  },
  feedImage: {
    width: "100%",
    height: 190
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12
  },
  textBlock: {
    flex: 1,
    gap: 3
  },
  sponsorLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0B3B8C"
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
    color: MICAPA_COLORS.navy
  },
  ctaBadge: {
    backgroundColor: "#F06E00",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999
  },
  ctaText: {
    fontSize: 12,
    fontWeight: "800",
    color: MICAPA_COLORS.white
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    paddingBottom: 10
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  dotActive: {
    backgroundColor: "#F06E00"
  },
  dotInactive: {
    backgroundColor: "rgba(11, 59, 140, 0.25)"
  }
});
