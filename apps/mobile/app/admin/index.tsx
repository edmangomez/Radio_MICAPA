import { useCallback, useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MICAPA_COLORS } from "@micapa/shared";
import { useAuth } from "../../src/contexts/AuthContext";
import {
  fetchAdminAds,
  fetchAdminEvents,
  fetchAdminMessages,
  fetchAdminStats,
  MobileApiError,
  type AdminStats
} from "../../src/services/api";

export default function MobileAdminHomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [editorCounts, setEditorCounts] = useState<{
    events: number;
    messages: number;
    ads: number;
  } | null>(null);

  const loadSummary = useCallback(
    async (isRefresh = false) => {
      if (!user) return;
      setError(null);
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        if (user.role === "SUPER_ADMIN") {
          const data = await fetchAdminStats();
          setStats(data);
        } else {
          const [evts, msgs, ads] = await Promise.all([
            fetchAdminEvents(),
            fetchAdminMessages(),
            fetchAdminAds()
          ]);
          setEditorCounts({
            events: evts.length,
            messages: msgs.length,
            ads: ads.length
          });
        }
      } catch (err) {
        setError(
          err instanceof MobileApiError
            ? err.message
            : "No se pudieron cargar las métricas."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Volver"
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={22} color={MICAPA_COLORS.white} />
          <Text style={styles.backText}>Salir del Admin</Text>
        </Pressable>

        <View style={styles.rolePill}>
          <Text style={styles.roleText}>
            {user?.role === "SUPER_ADMIN" ? "SUPER ADMIN" : "EDITOR"}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadSummary(true)}
            tintColor={MICAPA_COLORS.blue}
          />
        }
      >
        <Text style={styles.heading}>Administración Ágil</Text>
        <Text style={styles.subheading}>
          Publica contenido, gestiona anuncios o envía avisos desde tu teléfono.
        </Text>

        {loading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator color={MICAPA_COLORS.blue} />
            <Text style={styles.stateText}>Cargando resumen...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => void loadSummary()} style={styles.retryBtn}>
              <Text style={styles.retryText}>Reintentar</Text>
            </Pressable>
          </View>
        ) : stats ? (
          <View style={styles.kpiGrid}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Dispositivos activos (30d)</Text>
              <Text style={styles.kpiValue}>{stats.devices.active30d}</Text>
              <Text style={styles.kpiSub}>
                iOS: {stats.devices.ios} · Android: {stats.devices.android}
              </Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Oyentes con cuenta</Text>
              <Text style={styles.kpiValue}>{stats.listenersCount}</Text>
              <Text style={styles.kpiSub}>Eventos: {stats.eventsCount}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Anuncios activos</Text>
              <Text style={styles.kpiValue}>{stats.ads.active}</Text>
              <Text style={styles.kpiSub}>CTR global: {stats.ads.overallCtr}%</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Vistas y clics</Text>
              <Text style={styles.kpiValue}>{stats.ads.totalImpressions}</Text>
              <Text style={styles.kpiSub}>{stats.ads.totalClicks} clics</Text>
            </View>
          </View>
        ) : editorCounts ? (
          <View style={styles.kpiGrid}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Eventos</Text>
              <Text style={styles.kpiValue}>{editorCounts.events}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Mensajes</Text>
              <Text style={styles.kpiValue}>{editorCounts.messages}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Anuncios</Text>
              <Text style={styles.kpiValue}>{editorCounts.ads}</Text>
            </View>
          </View>
        ) : null}

        <View style={styles.actionsSection}>
          <Text style={styles.sectionTitle}>Acciones rápidas</Text>

          <Pressable
            onPress={() => router.push("/admin/new-event" as never)}
            style={styles.actionButton}
          >
            <Ionicons name="calendar-outline" size={22} color={MICAPA_COLORS.blue} />
            <View style={styles.actionTextWrap}>
              <Text style={styles.actionTitle}>Publicar Evento o Aviso</Text>
              <Text style={styles.actionSub}>Con foto opcional y push inmediato</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#64748B" />
          </Pressable>

          <Pressable
            onPress={() => router.push("/admin/new-message" as never)}
            style={styles.actionButton}
          >
            <Ionicons name="book-outline" size={22} color={MICAPA_COLORS.blue} />
            <View style={styles.actionTextWrap}>
              <Text style={styles.actionTitle}>Publicar Mensaje del Pastor</Text>
              <Text style={styles.actionSub}>Devocional, portada y enlace de video</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#64748B" />
          </Pressable>

          <Pressable
            onPress={() => router.push("/admin/ads" as never)}
            style={styles.actionButton}
          >
            <Ionicons name="megaphone-outline" size={22} color={MICAPA_COLORS.blue} />
            <View style={styles.actionTextWrap}>
              <Text style={styles.actionTitle}>Anuncios Patrocinados</Text>
              <Text style={styles.actionSub}>Ver vistas, clics y pausar o activar</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#64748B" />
          </Pressable>

          <Pressable
            onPress={() => router.push("/admin/push" as never)}
            style={styles.actionButton}
          >
            <Ionicons name="notifications-outline" size={22} color={MICAPA_COLORS.blue} />
            <View style={styles.actionTextWrap}>
              <Text style={styles.actionTitle}>Enviar Notificación Push</Text>
              <Text style={styles.actionSub}>Aviso inmediato a todos los oyentes</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#64748B" />
          </Pressable>
        </View>
      </ScrollView>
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
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44
  },
  backText: {
    color: MICAPA_COLORS.white,
    fontSize: 14,
    fontWeight: "700"
  },
  rolePill: {
    backgroundColor: "rgba(245, 158, 11, 0.2)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999
  },
  roleText: {
    color: MICAPA_COLORS.amber,
    fontSize: 11,
    fontWeight: "800"
  },
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 16
  },
  heading: {
    fontSize: 22,
    fontWeight: "800",
    color: MICAPA_COLORS.navy
  },
  subheading: {
    fontSize: 13,
    color: "#475569",
    marginTop: -8
  },
  stateBox: {
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 14,
    padding: 20,
    alignItems: "center",
    gap: 8
  },
  stateText: {
    color: "#475569",
    fontSize: 13
  },
  errorBox: {
    backgroundColor: "#FEF2F2",
    borderRadius: 14,
    padding: 16,
    gap: 10
  },
  errorText: {
    color: "#991B1B",
    fontSize: 13
  },
  retryBtn: {
    alignSelf: "flex-start",
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: "#DC2626",
    justifyContent: "center"
  },
  retryText: {
    color: MICAPA_COLORS.white,
    fontSize: 12,
    fontWeight: "700"
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  kpiCard: {
    flexGrow: 1,
    minWidth: "46%",
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748B",
    textTransform: "uppercase"
  },
  kpiValue: {
    fontSize: 24,
    fontWeight: "800",
    color: MICAPA_COLORS.navy,
    marginTop: 4
  },
  kpiSub: {
    fontSize: 11,
    color: "#475569",
    marginTop: 2
  },
  actionsSection: {
    gap: 10
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: MICAPA_COLORS.navy
  },
  actionButton: {
    minHeight: 60,
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  actionTextWrap: {
    flex: 1
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: MICAPA_COLORS.navy
  },
  actionSub: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2
  }
});
