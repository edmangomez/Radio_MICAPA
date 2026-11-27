import { useCallback, useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MICAPA_COLORS } from "@micapa/shared";
import {
  fetchAdminAds,
  MobileApiError,
  toggleAdminAdActive,
  type AdminAdItem
} from "../../src/services/api";

const STATUS_LABEL: Record<AdminAdItem["status"], string> = {
  ACTIVE: "Activo",
  SCHEDULED: "Programado",
  EXPIRED: "Expirado",
  PAUSED: "Pausado"
};

export default function MobileAdminAdsScreen() {
  const router = useRouter();
  const [ads, setAds] = useState<AdminAdItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadAds = useCallback(async (isRefresh = false) => {
    setError(null);
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const items = await fetchAdminAds();
      setAds(items);
    } catch (err) {
      setError(
        err instanceof MobileApiError ? err.message : "No se pudieron cargar los anuncios."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAds();
  }, [loadAds]);

  const handleToggle = async (ad: AdminAdItem, nextActive: boolean) => {
    setError(null);
    setUpdatingId(ad.id);
    try {
      const updated = await toggleAdminAdActive(ad.id, nextActive);
      setAds((prev) => prev.map((item) => (item.id === ad.id ? updated : item)));
    } catch (err) {
      setError(
        err instanceof MobileApiError ? err.message : "No se pudo actualizar el anuncio."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={MICAPA_COLORS.navy} />
          <Text style={styles.backText}>Anuncios Patrocinados</Text>
        </Pressable>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={MICAPA_COLORS.blue} />
        </View>
      ) : (
        <FlatList
          data={ads}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadAds(true)}
              tintColor={MICAPA_COLORS.blue}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No hay anuncios patrocinados registrados todavía.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.cardInfo}>
                  <Text style={styles.sponsor}>{item.sponsorName}</Text>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.meta}>
                    {STATUS_LABEL[item.status]} ·{" "}
                    {item.placement === "PLAYER_BANNER" ? "Reproductor" : "Feed"}
                  </Text>
                </View>

                <Switch
                  value={item.isActive}
                  disabled={updatingId === item.id}
                  onValueChange={(next) => void handleToggle(item, next)}
                />
              </View>

              <View style={styles.metricsRow}>
                <Text style={styles.metric}>Vistas: {item.impressionsCount}</Text>
                <Text style={styles.metric}>Clics: {item.clicksCount}</Text>
                <Text style={styles.metric}>CTR: {item.ctr}%</Text>
              </View>
            </View>
          )}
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
    backgroundColor: MICAPA_COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0"
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 44
  },
  backText: {
    fontSize: 16,
    fontWeight: "800",
    color: MICAPA_COLORS.navy
  },
  errorBox: {
    margin: 14,
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12
  },
  errorText: {
    color: "#991B1B",
    fontSize: 13
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  listContent: {
    padding: 16,
    gap: 12
  },
  emptyCard: {
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 20
  },
  emptyText: {
    color: "#475569",
    textAlign: "center",
    fontSize: 14
  },
  card: {
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14,
    gap: 10
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  cardInfo: {
    flex: 1
  },
  sponsor: {
    fontSize: 15,
    fontWeight: "800",
    color: MICAPA_COLORS.navy
  },
  title: {
    fontSize: 13,
    color: "#334155",
    marginTop: 2
  },
  meta: {
    fontSize: 11,
    fontWeight: "700",
    color: MICAPA_COLORS.blue,
    marginTop: 4
  },
  metricsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    paddingTop: 8
  },
  metric: {
    fontSize: 12,
    fontWeight: "700",
    color: MICAPA_COLORS.navy
  }
});
