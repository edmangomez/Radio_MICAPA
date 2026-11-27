import { useCallback, useEffect, useMemo, useState } from "react";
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
import { resolveMediaUrl } from "../../src/config/env";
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
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.heading}>Mensajes del Pastor</Text>
        <Text style={styles.subheading}>Devocionales, audios y reflexiones</Text>

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar por título o tema..."
          placeholderTextColor="#64748B"
          style={styles.searchInput}
        />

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
                style={[styles.catChip, active && styles.catChipActive]}
              >
                <Text style={[styles.catText, active && styles.catTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={MICAPA_COLORS.blue} />
          <Text style={styles.stateText}>Cargando mensajes...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable
            onPress={() => void loadMessages("initial")}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>Reintentar</Text>
          </Pressable>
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
              tintColor={MICAPA_COLORS.blue}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No se encontraron mensajes</Text>
              <Text style={styles.stateText}>
                Intenta otra búsqueda o vuelve a actualizar la lista.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const cover = resolveMediaUrl(item.coverImageUrl);
            return (
              <Pressable
                onPress={() => router.push(`/message/${item.id}`)}
                style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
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
                    <Text style={styles.catLabel}>{item.category}</Text>
                    {item.isFeatured ? (
                      <Text style={styles.featuredBadge}>Destacado</Text>
                    ) : null}
                  </View>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text numberOfLines={2} style={styles.cardExcerpt}>
                    {item.body}
                  </Text>
                  <Text style={styles.mediaTags}>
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
  searchInput: {
    marginTop: 12,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    fontSize: 14,
    color: MICAPA_COLORS.navy
  },
  categoryRow: {
    gap: 8,
    paddingTop: 10
  },
  catChip: {
    minHeight: 36,
    paddingHorizontal: 13,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    justifyContent: "center"
  },
  catChipActive: {
    backgroundColor: MICAPA_COLORS.navy,
    borderColor: MICAPA_COLORS.navy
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
