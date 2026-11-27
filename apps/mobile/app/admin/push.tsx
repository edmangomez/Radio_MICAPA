import { useCallback, useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  CONTENT_CATEGORY_STYLES,
  MICAPA_COLORS,
  type PushCategory,
  type PushTargetScreen
} from "@micapa/shared";
import {
  fetchAdminPushHistory,
  MobileApiError,
  sendAdminPush,
  type PushHistoryItem
} from "../../src/services/api";

export default function MobileAdminPushScreen() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<PushCategory>("PUSH");
  const [targetScreen, setTargetScreen] = useState<PushTargetScreen>("radio");
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<PushHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      setLoadingHistory(true);
      const items = await fetchAdminPushHistory();
      setHistory(items);
    } catch {
      // Ignorar si falla carga inicial de historial
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleSend = async () => {
    setError(null);
    setFeedback(null);
    if (title.trim().length < 2 || body.trim().length < 2) {
      setError("Escribe el título y el mensaje de la notificación.");
      return;
    }

    try {
      setSending(true);
      const res = await sendAdminPush({
        title: title.trim(),
        body: body.trim(),
        category,
        targetScreen
      });
      setFeedback(`Enviado a ${res.sentCount} dispositivos.`);
      setTitle("");
      setBody("");
      setCategory("PUSH");
      await loadHistory();
    } catch (err) {
      setError(
        err instanceof MobileApiError ? err.message : "No se pudo enviar la notificación."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={MICAPA_COLORS.navy} />
          <Text style={styles.backText}>Enviar Notificación Push</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}
          {feedback ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>{feedback}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Título</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Ej. Culto Especial Hoy"
            placeholderTextColor="#64748B"
            maxLength={100}
            style={styles.input}
          />

          <Text style={styles.label}>Mensaje</Text>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="Sintoniza Radio del Camino MICAPA..."
            placeholderTextColor="#64748B"
            multiline
            numberOfLines={3}
            maxLength={300}
            textAlignVertical="top"
            style={[styles.input, styles.textArea]}
          />

          <Text style={styles.label}>Tipo de notificación</Text>
          <View style={styles.chipRow}>
            {(["PUSH", "EVENT", "WEEKLY_ACTIVITY", "NOTICE"] as const).map((cat) => {
              const active = category === cat;
              const catStyle = CONTENT_CATEGORY_STYLES[cat];
              return (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[
                    styles.chip,
                    { borderColor: active ? catStyle.accent : catStyle.border },
                    active && { backgroundColor: catStyle.accent }
                  ]}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextActive]}
                    numberOfLines={1}
                  >
                    {catStyle.shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Abrir pantalla al tocar</Text>
          <View style={styles.chipRow}>
            {(
              [
                { key: "radio", label: "Radio en Vivo" },
                { key: "feed", label: "Eventos y Avisos" }
              ] as const
            ).map((opt) => {
              const active = targetScreen === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => setTargetScreen(opt.key)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            disabled={sending}
            onPress={() => void handleSend()}
            style={styles.submitBtn}
          >
            <Text style={styles.submitText}>
              {sending ? "Enviando..." : "Enviar aviso ahora"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Envíos recientes</Text>
          {loadingHistory ? (
            <ActivityIndicator color={MICAPA_COLORS.blue} />
          ) : history.length === 0 ? (
            <Text style={styles.emptyText}>No hay notificaciones enviadas aún.</Text>
          ) : (
            history.slice(0, 10).map((item) => {
              const catStyle =
                CONTENT_CATEGORY_STYLES[item.category ?? "PUSH"] ??
                CONTENT_CATEGORY_STYLES.PUSH;
              return (
                <View key={item.id} style={styles.historyRow}>
                  <View
                    style={[
                      styles.historyBadge,
                      { backgroundColor: catStyle.bg, borderColor: catStyle.border }
                    ]}
                  >
                    <Text style={[styles.historyBadgeText, { color: catStyle.text }]}>
                      {catStyle.label}
                    </Text>
                  </View>
                  <Text style={styles.historyTitle}>{item.title}</Text>
                  <Text style={styles.historyBody}>{item.body}</Text>
                  <Text style={styles.historyMeta}>
                    {item.sentCount} envíos ·{" "}
                    {new Date(item.sentAt).toLocaleDateString("es-HN")}
                  </Text>
                </View>
              );
            })
          )}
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
  content: {
    padding: 16,
    paddingBottom: 48,
    gap: 14
  },
  card: {
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 16,
    gap: 10
  },
  errorBox: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10
  },
  errorText: {
    color: "#991B1B",
    fontSize: 13
  },
  successBox: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10
  },
  successText: {
    color: "#065F46",
    fontSize: 13
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: MICAPA_COLORS.navy
  },
  input: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    fontSize: 14,
    color: MICAPA_COLORS.navy
  },
  textArea: {
    minHeight: 96,
    paddingTop: 10
  },
  chipRow: {
    flexDirection: "row",
    gap: 8
  },
  chip: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center"
  },
  chipActive: {
    backgroundColor: MICAPA_COLORS.navy,
    borderColor: MICAPA_COLORS.navy
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
    color: MICAPA_COLORS.navy
  },
  chipTextActive: {
    color: MICAPA_COLORS.white
  },
  submitBtn: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: MICAPA_COLORS.blue,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4
  },
  submitText: {
    color: MICAPA_COLORS.white,
    fontSize: 15,
    fontWeight: "800"
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: MICAPA_COLORS.navy
  },
  emptyText: {
    fontSize: 13,
    color: "#64748B"
  },
  historyRow: {
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    paddingTop: 10,
    gap: 4
  },
  historyBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1
  },
  historyBadgeText: {
    fontSize: 10,
    fontWeight: "700"
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: MICAPA_COLORS.navy
  },
  historyBody: {
    fontSize: 13,
    color: "#334155"
  },
  historyMeta: {
    fontSize: 11,
    color: "#64748B"
  }
});
