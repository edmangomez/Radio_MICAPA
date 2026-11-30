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
  TextInput,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MICAPA_COLORS } from "@micapa/shared";
import { ScreenHeaderCard } from "../../src/components/ScreenHeaderCard";
import { resolveMediaUrl } from "../../src/config/env";
import { useTheme } from "../../src/contexts/ThemeContext";
import {
  MobileApiError,
  type PastorMessageItem
} from "../../src/services/api";
import {
  getCachedMessages,
  hasLoadedMessagesCache,
  refreshMessagesCache
} from "../../src/services/contentCache";

export default function MessagesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [messages, setMessages] = useState<PastorMessageItem[]>(() => getCachedMessages());
  const [selectedCategory, setSelectedCategory] = useState<string>("Todas");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(() => !hasLoadedMessagesCache());
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMessages = useCallback(async (mode: "initial" | "pull" | "silent" = "initial") => {
    setError(null);
    if (mode === "pull") {
      setRefreshing(true);
    } else if (mode === "initial" && !hasLoadedMessagesCache()) {
      setLoading(true);
    }
    try {
      const items = await refreshMessagesCache();
      setMessages(items);
    } catch (err) {
      if (!hasLoadedMessagesCache()) {
        setError(
          err instanceof MobileApiError
            ? err.message
            : "No se pudieron cargar los mensajes del pastor."
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadMessages(hasLoadedMessagesCache() ? "silent" : "initial");
  }, [loadMessages]);

  useFocusEffect(
    useCallback(() => {
      void loadMessages("silent");
    }, [loadMessages])
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(messages.map((m) => m.category)));
    return ["Todas", ...unique];
  }, [messages]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return messages.filter((msg) => {
      if (selectedCategory !== "Todas" && msg.category !== selectedCategory) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        msg.title.toLowerCase().includes(query) ||
        msg.body.toLowerCase().includes(query) ||
        msg.category.toLowerCase().includes(query)
      );
    });
  }, [messages, search, selectedCategory]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.canvas }]} edges={["top"]}>
      <View style={styles.header}>
        <ScreenHeaderCard
          title="MENSAJES DEL PASTOR"
          subtitle="Devocionales y predicaciones"
        />

        <View
          style={[
            styles.searchCard,
            { backgroundColor: colors.card, borderColor: colors.border }
          ]}
        >
          <Ionicons name="search" size={18} color={colors.headingBlue} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar mensaje o tema..."
            placeholderTextColor={colors.textSecondary}
            style={[styles.searchInput, { color: colors.textPrimary }]}
          />
          {search.length > 0 ? (
            <Pressable
              onPress={() => setSearch("")}
              accessibilityLabel="Limpiar búsqueda"
            >
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: active ? colors.royalBlue : colors.card,
                    borderColor: active ? colors.royalBlue : colors.border
                  }
                ]}
              >
                <Text
                  style={[
                    styles.catText,
                    { color: active ? MICAPA_COLORS.white : colors.textPrimary }
                  ]}
                >
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.headingBlue} />
          <Text style={[styles.stateText, { color: colors.textSecondary }]}>
            Cargando mensajes...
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
              onPress={() => void loadMessages("initial")}
              style={styles.orangePillBtn}
            >
              <Text style={styles.orangePillBtnText}>Reintentar</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadMessages("pull")}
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
                <Ionicons name="book" size={26} color={colors.headingBlue} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                No hay mensajes disponibles
              </Text>
              <Text style={[styles.stateText, { color: colors.textSecondary }]}>
                Los devocionales y mensajes del pastor aparecerán aquí cuando se publiquen.
              </Text>
              <Pressable
                onPress={() => {
                  if (search.trim()) {
                    setSearch("");
                  } else {
                    void loadMessages("pull");
                  }
                }}
                style={styles.orangePillBtn}
              >
                <Text style={styles.orangePillBtnText}>
                  {search.trim() ? "Limpiar búsqueda" : "Actualizar mensajes"}
                </Text>
              </Pressable>
            </View>
          }
          renderItem={({ item }) => {
            const cover = resolveMediaUrl(item.coverImageUrl);
            return (
              <Pressable
                onPress={() => router.push(`/message/${item.id}`)}
                style={({ pressed }) => [
                  styles.card,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  pressed && styles.cardPressed
                ]}
              >
                {cover ? (
                  <Image
                    source={{ uri: cover }}
                    style={styles.coverImage}
                    resizeMode="cover"
                  />
                ) : null}
                <View style={styles.cardBody}>
                  <View style={styles.metaRow}>
                    <Text style={[styles.catLabel, { color: colors.headingBlue }]}>
                      {item.category}
                    </Text>
                    {item.isFeatured ? (
                      <Text style={styles.featuredBadge}>Destacado</Text>
                    ) : null}
                  </View>
                  <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                    {item.title}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[styles.cardExcerpt, { color: colors.textSecondary }]}
                  >
                    {item.body}
                  </Text>
                  <Text style={[styles.mediaTags, { color: colors.textSecondary }]}>
                    {item.author}
                    {item.audioUrl ? " · Audio MP3" : ""}
                    {item.videoUrl ? " · Video" : ""}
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
    backgroundColor: "#F2F6FC"
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 10
  },
  searchCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    minHeight: 46,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E4ECF7",
    backgroundColor: MICAPA_COLORS.white,
    paddingHorizontal: 14,
    shadowColor: "#0B3B8C",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: MICAPA_COLORS.navy,
    paddingVertical: 10
  },
  categoryRow: {
    gap: 8,
    paddingVertical: 2
  },
  catChip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E4ECF7",
    backgroundColor: MICAPA_COLORS.white,
    justifyContent: "center"
  },
  catChipActive: {
    backgroundColor: "#0B3B8C",
    borderColor: "#0B3B8C"
  },
  catText: {
    fontSize: 12,
    fontWeight: "600",
    color: MICAPA_COLORS.navy
  },
  catTextActive: {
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
  cardPressed: {
    opacity: 0.9
  },
  coverImage: {
    width: "100%",
    height: 150
  },
  cardBody: {
    padding: 14
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  catLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: MICAPA_COLORS.blue,
    textTransform: "uppercase"
  },
  featuredBadge: {
    fontSize: 11,
    fontWeight: "700",
    color: "#92400E",
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: MICAPA_COLORS.navy,
    marginTop: 6
  },
  cardExcerpt: {
    fontSize: 14,
    color: "#334155",
    marginTop: 6,
    lineHeight: 20
  },
  mediaTags: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 8
  }
});
