import { useCallback, useEffect, useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CONTENT_CATEGORY_STYLES, MICAPA_COLORS, type EventType } from "@micapa/shared";
import { AdBanner } from "../../src/components/AdBanner";
import { interleaveAdsIntoFeed } from "../../src/components/feedUtils";
import { resolveMediaUrl } from "../../src/config/env";
import {
  MobileApiError,
  type ActiveAd,
  type EventItem
} from "../../src/services/api";
import {
  getCachedEvents,
  getCachedFeedAds,
  hasLoadedEventsCache,
  refreshEventsAndFeedAds
} from "../../src/services/contentCache";

const FILTER_TABS: Array<{ key: "ALL" | EventType; label: string }> = [
  { key: "ALL", label: "Todos" },
  { key: "EVENT", label: "Eventos" },
  { key: "WEEKLY_ACTIVITY", label: "Actividades" },
  { key: "NOTICE", label: "Avisos" }
];

const DAYS_OF_WEEK = [
  "Todos",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo"
];

const TYPE_LABEL: Record<EventType, string> = {
  EVENT: "Evento",
  WEEKLY_ACTIVITY: "Actividad semanal",
  NOTICE: "Aviso"
};

const FILTER_ICONS: Record<"ALL" | EventType, keyof typeof Ionicons.glyphMap> = {
  ALL: "apps",
  EVENT: "calendar",
  WEEKLY_ACTIVITY: "repeat",
  NOTICE: "megaphone"
};

const EVENT_TYPE_ICONS: Record<EventType, keyof typeof Ionicons.glyphMap> = {
  EVENT: "calendar",
  WEEKLY_ACTIVITY: "repeat",
  NOTICE: "megaphone"
};

export default function FeedScreen() {
  const router = useRouter();
  const [events, setEvents] = useState<EventItem[]>(() => getCachedEvents());
  const [feedAds, setFeedAds] = useState<ActiveAd[]>(() => getCachedFeedAds());
  const [selectedType, setSelectedType] = useState<"ALL" | EventType>("ALL");
  const [selectedDay, setSelectedDay] = useState<string>("Todos");
  const [loading, setLoading] = useState(() => !hasLoadedEventsCache());
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (mode: "initial" | "pull" | "silent" = "initial") => {
    setError(null);
    if (mode === "pull") {
      setRefreshing(true);
    } else if (mode === "initial" && !hasLoadedEventsCache()) {
      setLoading(true);
    }

    try {
      const res = await refreshEventsAndFeedAds();
      setEvents(res.events);
      setFeedAds(res.feedAds);
    } catch (err) {
      if (!hasLoadedEventsCache()) {
        setError(
          err instanceof MobileApiError
            ? err.message
            : "No se pudo cargar la agenda de eventos."
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData(hasLoadedEventsCache() ? "silent" : "initial");
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      void loadData("silent");
    }, [loadData])
  );

  const filteredEvents = useMemo(() => {
    let list =
      selectedType === "ALL"
        ? events
        : events.filter((evt) => evt.type === selectedType);

    if (selectedType === "WEEKLY_ACTIVITY" && selectedDay !== "Todos") {
      const lowerDay = selectedDay.toLowerCase();
      list = list.filter((evt) =>
        (evt.dayOfWeek || "").toLowerCase().includes(lowerDay)
      );
    }

    return list;
  }, [events, selectedDay, selectedType]);

  const feedList = useMemo(
    () => interleaveAdsIntoFeed(filteredEvents, feedAds, 4),
    [filteredEvents, feedAds]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerTitleCol}>
            <Text style={styles.heading}>Eventos y Avisos</Text>
            <Text style={styles.subheading}>Agenda de Ministerio MICAPA</Text>
          </View>
          <Pressable
            onPress={() => router.push("/notifications" as never)}
            accessibilityRole="button"
            accessibilityLabel="Ver notificaciones"
            style={styles.bellBtn}
          >
            <Ionicons name="notifications-outline" size={20} color={MICAPA_COLORS.navy} />
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTER_TABS.map((tab) => {
            const active = selectedType === tab.key;
            const catStyle = tab.key === "ALL" ? null : CONTENT_CATEGORY_STYLES[tab.key];
            const activeBg = catStyle ? catStyle.accent : MICAPA_COLORS.navy;
            const inactiveBorder = catStyle ? catStyle.border : "#CBD5E1";

            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  setSelectedType(tab.key);
                  if (tab.key !== "WEEKLY_ACTIVITY") {
                    setSelectedDay("Todos");
                  }
                }}
                style={[
                  styles.filterChip,
                  { borderColor: active ? activeBg : inactiveBorder },
                  active && { backgroundColor: activeBg }
                ]}
              >
                <Ionicons
                  name={FILTER_ICONS[tab.key]}
                  size={14}
                  color={active ? MICAPA_COLORS.white : catStyle ? catStyle.accent : MICAPA_COLORS.navy}
                />
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {selectedType === "WEEKLY_ACTIVITY" ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dayRow}
          >
            {DAYS_OF_WEEK.map((day) => {
              const active = selectedDay === day;
              return (
                <Pressable
                  key={day}
                  onPress={() => setSelectedDay(day)}
                  style={[styles.dayChip, active && styles.dayChipActive]}
                >
                  <Text style={[styles.dayText, active && styles.dayTextActive]}>
                    {day}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={MICAPA_COLORS.blue} />
          <Text style={styles.stateText}>Cargando agenda...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => void loadData()}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>Reintentar</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={feedList}
          keyExtractor={(item) => item.key}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadData("pull")}
              tintColor={MICAPA_COLORS.blue}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Sin publicaciones en esta sección</Text>
              <Text style={styles.stateText}>
                Desliza hacia abajo para actualizar o cambia el filtro superior.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            if (item.kind === "ad") {
              return <AdBanner ads={[item.ad]} placement="FEED_CARD" />;
            }
            const evt = item.item;
            const imgUri = resolveMediaUrl(evt.imageUrl);
            const catStyle = CONTENT_CATEGORY_STYLES[evt.type];
            const iconName = EVENT_TYPE_ICONS[evt.type];
            return (
              <Pressable
                onPress={() => router.push(`/event/${evt.id}`)}
                style={({ pressed }) => [
                  styles.card,
                  { borderColor: catStyle.border },
                  pressed && styles.cardPressed
                ]}
              >
                <View style={[styles.cardAccentBar, { backgroundColor: catStyle.accent }]} />
                <View style={styles.cardContent}>
                  {imgUri ? (
                    <Image
                      source={{ uri: imgUri }}
                      style={styles.cardImage}
                      resizeMode="cover"
                    />
                  ) : null}
                  <View style={styles.cardBody}>
                    <View
                      style={[
                        styles.typeBadge,
                        { backgroundColor: catStyle.bg, borderColor: catStyle.border }
                      ]}
                    >
                      <Ionicons name={iconName} size={12} color={catStyle.text} />
                      <Text style={[styles.typeBadgeText, { color: catStyle.text }]}>
                        {TYPE_LABEL[evt.type]}
                        {evt.dayOfWeek ? ` · ${evt.dayOfWeek}` : ""}
                      </Text>
                    </View>
                    <Text style={styles.cardTitle}>{evt.title}</Text>
                    <Text numberOfLines={2} style={styles.cardDesc}>
                      {evt.description}
                    </Text>
                    {evt.location ? (
                      <View style={styles.locationRow}>
                        <Ionicons name="location-outline" size={13} color="#64748B" />
                        <Text style={styles.cardLocation}>{evt.location}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: MICAPA_COLORS.cream
  },
  header: {
    backgroundColor: MICAPA_COLORS.white,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0"
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  headerTitleCol: {
    flex: 1
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center"
  },
  heading: {
    fontSize: 22,
    fontWeight: "800",
    color: MICAPA_COLORS.navy
  },
  subheading: {
    fontSize: 13,
    color: "#475569",
    marginTop: 2
  },
  filterRow: {
    gap: 8,
    paddingTop: 12
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: MICAPA_COLORS.white,
    justifyContent: "center"
  },
  filterText: {
    fontSize: 13,
    fontWeight: "600",
    color: MICAPA_COLORS.navy
  },
  filterTextActive: {
    color: MICAPA_COLORS.white
  },
  dayRow: {
    gap: 6,
    paddingTop: 10
  },
  dayChip: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    justifyContent: "center"
  },
  dayChipActive: {
    backgroundColor: CONTENT_CATEGORY_STYLES.WEEKLY_ACTIVITY.accent
  },
  dayText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155"
  },
  dayTextActive: {
    color: MICAPA_COLORS.white
  },
  listContent: {
    padding: 16,
    paddingBottom: 88,
    gap: 12
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12
  },
  stateText: {
    fontSize: 14,
    color: "#475569",
    textAlign: "center"
  },
  errorText: {
    fontSize: 14,
    color: "#B91C1C",
    textAlign: "center"
  },
  retryButton: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: MICAPA_COLORS.blue,
    justifyContent: "center"
  },
  retryText: {
    color: MICAPA_COLORS.white,
    fontWeight: "700",
    fontSize: 14
  },
  emptyCard: {
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 20,
    gap: 6
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: MICAPA_COLORS.navy,
    textAlign: "center"
  },
  card: {
    flexDirection: "row",
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden"
  },
  cardAccentBar: {
    width: 5
  },
  cardContent: {
    flex: 1
  },
  cardPressed: {
    opacity: 0.9
  },
  cardImage: {
    width: "100%",
    height: 160
  },
  cardBody: {
    padding: 14
  },
  typeBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: "700"
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: MICAPA_COLORS.navy,
    marginTop: 4
  },
  cardDesc: {
    fontSize: 14,
    color: "#334155",
    marginTop: 6,
    lineHeight: 20
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 8
  },
  cardLocation: {
    fontSize: 12,
    color: "#64748B"
  }
});
