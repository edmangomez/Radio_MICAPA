import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "expo-router";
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
import { MICAPA_COLORS, type EventType } from "@micapa/shared";
import { AdBanner } from "../../src/components/AdBanner";
import { interleaveAdsIntoFeed } from "../../src/components/feedUtils";
import { resolveMediaUrl } from "../../src/config/env";
import {
  fetchActiveAds,
  fetchEvents,
  MobileApiError,
  type ActiveAd,
  type EventItem
} from "../../src/services/api";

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

export default function FeedScreen() {
  const router = useRouter();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [feedAds, setFeedAds] = useState<ActiveAd[]>([]);
  const [selectedType, setSelectedType] = useState<"ALL" | EventType>("ALL");
  const [selectedDay, setSelectedDay] = useState<string>("Todos");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    setError(null);
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [eventsRes, adsRes] = await Promise.all([
        fetchEvents({
          type: selectedType === "ALL" ? undefined : selectedType,
          limit: 50
        }),
        fetchActiveAds("FEED_CARD").catch(() => [])
      ]);
      setEvents(eventsRes);
      setFeedAds(adsRes);
    } catch (err) {
      setError(
        err instanceof MobileApiError
          ? err.message
          : "No se pudo cargar la agenda de eventos."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedType]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredEvents = useMemo(() => {
    if (selectedType !== "WEEKLY_ACTIVITY" || selectedDay === "Todos") {
      return events;
    }
    const lowerDay = selectedDay.toLowerCase();
    return events.filter((evt) =>
      (evt.dayOfWeek || "").toLowerCase().includes(lowerDay)
    );
  }, [events, selectedDay, selectedType]);

  const feedList = useMemo(
    () => interleaveAdsIntoFeed(filteredEvents, feedAds, 4),
    [filteredEvents, feedAds]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.heading}>Eventos y Avisos</Text>
        <Text style={styles.subheading}>Agenda de Ministerio MICAPA</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTER_TABS.map((tab) => {
            const active = selectedType === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  setSelectedType(tab.key);
                  if (tab.key !== "WEEKLY_ACTIVITY") {
                    setSelectedDay("Todos");
                  }
                }}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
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
              onRefresh={() => void loadData(true)}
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
            return (
              <Pressable
                onPress={() => router.push(`/event/${evt.id}`)}
                style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              >
                {imgUri ? (
                  <Image
                    source={{ uri: imgUri }}
                    style={styles.cardImage}
                    resizeMode="cover"
                  />
                ) : null}
                <View style={styles.cardBody}>
                  <Text style={styles.cardMeta}>
                    {TYPE_LABEL[evt.type]}
                    {evt.dayOfWeek ? ` · ${evt.dayOfWeek}` : ""}
                  </Text>
                  <Text style={styles.cardTitle}>{evt.title}</Text>
                  <Text numberOfLines={2} style={styles.cardDesc}>
                    {evt.description}
                  </Text>
                  {evt.location ? (
                    <Text style={styles.cardLocation}>{evt.location}</Text>
                  ) : null}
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
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: MICAPA_COLORS.white,
    justifyContent: "center"
  },
  filterChipActive: {
    backgroundColor: MICAPA_COLORS.navy,
    borderColor: MICAPA_COLORS.navy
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
    backgroundColor: MICAPA_COLORS.blue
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
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden"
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
  cardMeta: {
    fontSize: 11,
    fontWeight: "700",
    color: MICAPA_COLORS.blue,
    textTransform: "uppercase"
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
  cardLocation: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 8
  }
});
