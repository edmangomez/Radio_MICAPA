import { useCallback, useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CONTENT_CATEGORY_STYLES, MICAPA_COLORS, type PushCategory } from "@micapa/shared";
import { useTheme } from "../src/contexts/ThemeContext";
import { fetchRecentNotifications, MobileApiError, type RecentNotificationItem } from "../src/services/api";
import {
  dismissAllNotificationIds,
  dismissNotificationId,
  filterVisibleNotifications,
  loadDismissedIds,
  markNotificationIdsRead
} from "../src/services/notificationInbox";
import { resolveNotificationRoute } from "../src/services/notificationRoutes";

const CATEGORY_ICONS: Record<PushCategory, keyof typeof Ionicons.glyphMap> = {
  EVENT: "calendar",
  WEEKLY_ACTIVITY: "repeat",
  NOTICE: "megaphone",
  MESSAGE: "book",
  PUSH: "notifications"
};

function resolveCategory(raw?: string | null): PushCategory {
  if (
    raw === "EVENT" ||
    raw === "WEEKLY_ACTIVITY" ||
    raw === "NOTICE" ||
    raw === "MESSAGE" ||
    raw === "PUSH"
  ) {
    return raw;
  }
  return "PUSH";
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [items, setItems] = useState<RecentNotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async (isRefresh = false) => {
    setError(null);
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [recent, dismissed] = await Promise.all([
        fetchRecentNotifications(),
        loadDismissedIds()
      ]);
      const visible = filterVisibleNotifications(recent, dismissed);
      setItems(visible);
      await markNotificationIdsRead(visible.map((n) => n.id));
    } catch (err) {
      setError(
        err instanceof MobileApiError
          ? err.message
          : "No se pudieron cargar las notificaciones."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleDeleteOne = async (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    await dismissNotificationId(id);
  };

  const handleDeleteAll = async () => {
    const ids = items.map((item) => item.id);
    setItems([]);
    await dismissAllNotificationIds(ids);
  };

  const handleOpenItem = (item: RecentNotificationItem) => {
    const route = resolveNotificationRoute({
      targetScreen: item.targetScreen,
      targetId: item.targetId
    });
    if (route) {
      router.push(route as never);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.canvas }]} edges={["top"]}>
      <View style={[styles.topBar, { backgroundColor: colors.dockBg }]}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Regresar"
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={22} color={MICAPA_COLORS.white} />
          <Text style={styles.backText}>Notificaciones</Text>
        </Pressable>

        {items.length > 0 ? (
          <Pressable
            onPress={() => void handleDeleteAll()}
            accessibilityRole="button"
            accessibilityLabel="Borrar todas las notificaciones"
            style={styles.clearAllBtn}
          >
            <Ionicons name="trash-outline" size={16} color={MICAPA_COLORS.amber} />
            <Text style={styles.clearAllText}>Borrar todo</Text>
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.headingBlue} />
          <Text style={[styles.stateText, { color: colors.textSecondary }]}>
            Cargando notificaciones...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={[styles.errorText, { color: colors.dangerText }]}>{error}</Text>
          <Pressable onPress={() => void loadNotifications()} style={styles.retryBtn}>
            <Text style={styles.retryText}>Reintentar</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadNotifications(true)}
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
              <Ionicons name="notifications-off-outline" size={32} color={colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                Sin notificaciones pendientes
              </Text>
              <Text style={[styles.stateText, { color: colors.textSecondary }]}>
                Los avisos push, eventos y actividades aparecerán aquí cuando se publiquen.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const category = resolveCategory(item.category);
            const catStyle = CONTENT_CATEGORY_STYLES[category];
            const iconName = CATEGORY_ICONS[category];

            return (
              <Pressable
                onPress={() => handleOpenItem(item)}
                style={[
                  styles.card,
                  { backgroundColor: colors.card, borderColor: catStyle.border }
                ]}
              >
                <View style={[styles.accentBar, { backgroundColor: catStyle.accent }]} />
                <View style={styles.cardInner}>
                  <View style={styles.cardHeader}>
                    <View
                      style={[
                        styles.badge,
                        { backgroundColor: catStyle.bg, borderColor: catStyle.border }
                      ]}
                    >
                      <Ionicons name={iconName} size={12} color={catStyle.text} />
                      <Text style={[styles.badgeText, { color: catStyle.text }]}>
                        {catStyle.label}
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => void handleDeleteOne(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Borrar ${item.title}`}
                      hitSlop={10}
                      style={styles.deleteBtn}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.textSecondary} />
                    </Pressable>
                  </View>

                  <Text style={[styles.title, { color: colors.textPrimary }]}>{item.title}</Text>
                  <Text style={[styles.body, { color: colors.textSecondary }]}>{item.body}</Text>
                  <Text style={[styles.date, { color: colors.textSecondary }]}>
                    {new Date(item.sentAt).toLocaleString("es-HN")}
                  </Text>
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
  topBar: {
    backgroundColor: MICAPA_COLORS.navy,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 40
  },
  backText: {
    fontSize: 17,
    fontWeight: "800",
    color: MICAPA_COLORS.white
  },
  clearAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.1)"
  },
  clearAllText: {
    fontSize: 12,
    fontWeight: "700",
    color: MICAPA_COLORS.amber
  },
  center: {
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
  retryBtn: {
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
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 40
  },
  emptyCard: {
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 28,
    alignItems: "center",
    gap: 8
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: MICAPA_COLORS.navy
  },
  card: {
    flexDirection: "row",
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden"
  },
  accentBar: {
    width: 5
  },
  cardInner: {
    flex: 1,
    padding: 14,
    gap: 6
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700"
  },
  deleteBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center"
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    color: MICAPA_COLORS.navy
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    color: "#334155"
  },
  date: {
    fontSize: 11,
    color: "#64748B"
  }
});
