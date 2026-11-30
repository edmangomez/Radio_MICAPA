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
import { ScreenHeaderCard } from "../../src/components/ScreenHeaderCard";
import { resolveMediaUrl } from "../../src/config/env";
import { useTheme } from "../../src/contexts/ThemeContext";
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
  const { colors } = useTheme();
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
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.canvas }]} edges={["top"]}>
      <View style={styles.header}>
        <ScreenHeaderCard
          title="EVENTOS Y AVISOS"
          subtitle="Agenda de Ministerio MICAPA"
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTER_TABS.map((tab) => {
            const active = selectedType === tab.key;
            const catStyle = tab.key === "ALL" ? null : CONTENT_CATEGORY_STYLES[tab.key];
            const activeBg = catStyle ? catStyle.accent : "#0B3B8C";
            const inactiveBorder = catStyle ? catStyle.border : colors.border;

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
                  {
                    backgroundColor: active ? activeBg : colors.card,
                    borderColor: active ? activeBg : inactiveBorder
                  }
                ]}
              >
                <Ionicons
                  name={FILTER_ICONS[tab.key]}
                  size={14}
                  color={
                    active
                      ? MICAPA_COLORS.white
                      : catStyle
                        ? catStyle.accent
                        : colors.headingBlue
                  }
                />
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? MICAPA_COLORS.white : colors.textPrimary }
                  ]}
                >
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
                  style={[
                    styles.dayChip,
                    {
                      backgroundColor: active
                        ? CONTENT_CATEGORY_STYLES.WEEKLY_ACTIVITY.accent
                        : colors.card,
                      borderColor: active
                        ? CONTENT_CATEGORY_STYLES.WEEKLY_ACTIVITY.accent
                        : colors.border
                    }
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      { color: active ? MICAPA_COLORS.white : colors.textSecondary }
                    ]}
                  >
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
          <ActivityIndicator size="large" color={colors.headingBlue} />
          <Text style={[styles.stateText, { color: colors.textSecondary }]}>
            Cargando agenda...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.card, borderColor: colors.border }
            ]}
          >
            <View style={[styles.emptyIconCircle, { backgroundColor: colors.softBlue }]}>
              <Ionicons name="cloud-offline" size={26} color={colors.headingBlue} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              No se pudo conectar
            </Text>
            <Text style={[styles.stateText, { color: colors.textSecondary }]}>{error}</Text>
            <Pressable
              onPress={() => void loadData("initial")}
              style={styles.orangePillBtn}
            >
              <Text style={styles.orangePillBtnText}>Reintentar</Text>
            </Pressable>
          </View>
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
              tintColor={colors.headingBlue}
            />
          }
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card, borderColor: colors.border }
              ]}
            >
              <View style={[styles.emptyIconCircle, { backgroundColor: colors.softBlue }]}>
                <Ionicons name="calendar" size={26} color={colors.headingBlue} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                Sin publicaciones disponibles
              </Text>
              <Text style={[styles.stateText, { color: colors.textSecondary }]}>
                Cuando el servidor publique eventos, actividades o avisos aparecerán aquí.
              </Text>
              <Pressable
                onPress={() => {
                  if (selectedType !== "ALL") {
                    setSelectedType("ALL");
                    setSelectedDay("Todos");
                  } else {
                    void loadData("pull");
                  }
                }}
                style={styles.orangePillBtn}
              >
                <Text style={styles.orangePillBtnText}>
                  {selectedType !== "ALL" ? "Ver todos" : "Actualizar agenda"}
                </Text>
              </Pressable>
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
                  { backgroundColor: colors.card, borderColor: catStyle.border },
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
                    <View style={styles.cardTopRow}>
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
                      <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                    </View>
                    <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                      {evt.title}
                    </Text>
                    <Text
                      numberOfLines={2}
                      style={[styles.cardDesc, { color: colors.textSecondary }]}
                    >
                      {evt.description}
                    </Text>
                    {evt.location ? (
                      <View style={styles.locationRow}>
                        <Ionicons name="location-outline" size={13} color={colors.textSecondary} />
                        <Text style={[styles.cardLocation, { color: colors.textSecondary }]}>
                          {evt.location}
                        </Text>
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
    backgroundColor: "#F2F6FC"
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6
  },
  filterRow: {
    gap: 8,
    paddingTop: 12,
    paddingBottom: 2
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E4ECF7",
    backgroundColor: MICAPA_COLORS.white,
    justifyContent: "center",
    shadowColor: "#0B3B8C",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1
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
    borderRadius: 999,
    backgroundColor: MICAPA_COLORS.white,
    borderWidth: 1,
    borderColor: "#E4ECF7",
    justifyContent: "center"
  },
  dayChipActive: {
    backgroundColor: CONTENT_CATEGORY_STYLES.WEEKLY_ACTIVITY.accent,
    borderColor: CONTENT_CATEGORY_STYLES.WEEKLY_ACTIVITY.accent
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
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 168,
    gap: 12
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    padding: 16,
    paddingBottom: 168,
    gap: 12
  },
  stateText: {
    fontSize: 14,
    color: "#475569",
    textAlign: "center"
  },
  emptyCard: {
    width: "100%",
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#E4ECF7",
    padding: 24,
    alignItems: "center",
    gap: 10,
    shadowColor: "#0B3B8C",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#E8F0FC",
    alignItems: "center",
    justifyContent: "center"
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: MICAPA_COLORS.navy,
    textAlign: "center"
  },
  orangePillBtn: {
    minHeight: 44,
    paddingHorizontal: 26,
    borderRadius: 999,
    backgroundColor: "#F06E00",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4
  },
  orangePillBtnText: {
    color: MICAPA_COLORS.white,
    fontWeight: "700",
    fontSize: 14
  },
  card: {
    flexDirection: "row",
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E4ECF7",
    overflow: "hidden",
    shadowColor: "#0B3B8C",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8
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
