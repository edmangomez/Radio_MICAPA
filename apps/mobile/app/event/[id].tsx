import { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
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
import { CONTENT_CATEGORY_STYLES, MICAPA_COLORS, type EventType } from "@micapa/shared";
import { resolveMediaUrl } from "../../src/config/env";
import { fetchEventById, type EventItem } from "../../src/services/api";

const EVENT_TYPE_ICONS: Record<EventType, keyof typeof Ionicons.glyphMap> = {
  EVENT: "calendar",
  WEEKLY_ACTIVITY: "repeat",
  NOTICE: "megaphone"
};

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<EventItem | null>(null);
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
        const data = await fetchEventById(id);
        if (active) {
          setEvent(data);
        }
      } catch {
        if (active) {
          setError("No se pudo cargar este evento.");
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

  const imgUri = resolveMediaUrl(event?.imageUrl);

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
      ) : error || !event ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error || "Evento no encontrado."}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {imgUri ? (
            <Image source={{ uri: imgUri }} style={styles.heroImage} resizeMode="cover" />
          ) : null}

          {(() => {
            const catStyle = CONTENT_CATEGORY_STYLES[event.type];
            const iconName = EVENT_TYPE_ICONS[event.type];
            return (
              <View
                style={[
                  styles.typeBadge,
                  { backgroundColor: catStyle.bg, borderColor: catStyle.border }
                ]}
              >
                <Ionicons name={iconName} size={13} color={catStyle.text} />
                <Text style={[styles.typeBadgeText, { color: catStyle.text }]}>
                  {catStyle.label}
                </Text>
              </View>
            );
          })()}
          <Text style={styles.title}>{event.title}</Text>

          {event.dayOfWeek || event.eventDate ? (
            <Text style={styles.metaLine}>
              {event.eventDate
                ? new Date(event.eventDate).toLocaleString("es-HN")
                : event.dayOfWeek}
            </Text>
          ) : null}

          {event.location ? (
            <Text style={styles.metaLine}>Lugar: {event.location}</Text>
          ) : null}

          <Text style={styles.body}>{event.description}</Text>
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
    paddingBottom: 40
  },
  heroImage: {
    width: "100%",
    height: 220,
    borderRadius: 14,
    marginBottom: 16
  },
  typeBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1
  },
  typeBadgeText: {
    fontSize: 12,
    fontWeight: "700"
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: MICAPA_COLORS.navy,
    marginTop: 6
  },
  metaLine: {
    fontSize: 13,
    color: "#475569",
    marginTop: 6
  },
  body: {
    fontSize: 15,
    lineHeight: 24,
    color: "#1E293B",
    marginTop: 16
  }
});
