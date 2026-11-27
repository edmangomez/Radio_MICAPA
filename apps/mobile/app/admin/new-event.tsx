import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MICAPA_COLORS, type EventType } from "@micapa/shared";
import { resolveMediaUrl } from "../../src/config/env";
import {
  createAdminEvent,
  MobileApiError,
  uploadMobileImage
} from "../../src/services/api";

const EVENT_TYPES: Array<{ key: EventType; label: string }> = [
  { key: "EVENT", label: "Evento" },
  { key: "WEEKLY_ACTIVITY", label: "Actividad" },
  { key: "NOTICE", label: "Aviso" }
];

export default function MobileNewEventScreen() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<EventType>("NOTICE");
  const [dayOfWeek, setDayOfWeek] = useState("");
  const [location, setLocation] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isPublished, setIsPublished] = useState(true);
  const [sendPush, setSendPush] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickImage = async () => {
    setError(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError("Se requiere permiso para acceder a la galería de fotos.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.85
    });

    if (result.canceled || !result.assets[0]) {
      return;
    }

    const asset = result.assets[0];
    try {
      setUploadingImage(true);
      const url = await uploadMobileImage({
        uri: asset.uri,
        fileName: asset.fileName,
        mimeType: asset.mimeType
      });
      setImageUrl(url);
    } catch (err) {
      setError(
        err instanceof MobileApiError ? err.message : "No se pudo subir la imagen."
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async () => {
    setError(null);
    if (title.trim().length < 2 || description.trim().length < 2) {
      setError("Completa el título y la descripción.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await createAdminEvent({
        title: title.trim(),
        description: description.trim(),
        type,
        dayOfWeek: dayOfWeek.trim() || null,
        location: location.trim() || null,
        imageUrl,
        isPublished,
        sendPush
      });

      const pushInfo =
        res.pushSentCount !== undefined
          ? ` Notificación enviada a ${res.pushSentCount} dispositivos.`
          : res.pushWarning
            ? ` (${res.pushWarning})`
            : "";

      Alert.alert("Publicación guardada", `Evento creado correctamente.${pushInfo}`, [
        { text: "Listo", onPress: () => router.back() }
      ]);
    } catch (err) {
      setError(
        err instanceof MobileApiError ? err.message : "No se pudo publicar el evento."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const previewUri = resolveMediaUrl(imageUrl);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={MICAPA_COLORS.navy} />
          <Text style={styles.backText}>Publicar Evento o Aviso</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Tipo</Text>
        <View style={styles.chipRow}>
          {EVENT_TYPES.map((item) => {
            const active = type === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setType(item.key)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Título</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Ej. Vigilia de Oración"
          placeholderTextColor="#64748B"
          style={styles.input}
        />

        <Text style={styles.label}>Día u horario (opcional)</Text>
        <TextInput
          value={dayOfWeek}
          onChangeText={setDayOfWeek}
          placeholder="Ej. Viernes 7:00 PM"
          placeholderTextColor="#64748B"
          style={styles.input}
        />

        <Text style={styles.label}>Lugar (opcional)</Text>
        <TextInput
          value={location}
          onChangeText={setLocation}
          placeholder="Templo Central MICAPA"
          placeholderTextColor="#64748B"
          style={styles.input}
        />

        <Text style={styles.label}>Descripción</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Detalles para la congregación..."
          placeholderTextColor="#64748B"
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          style={[styles.input, styles.textArea]}
        />

        <Pressable
          disabled={uploadingImage}
          onPress={() => void pickImage()}
          style={styles.photoBtn}
        >
          <Ionicons name="image-outline" size={20} color={MICAPA_COLORS.navy} />
          <Text style={styles.photoBtnText}>
            {uploadingImage
              ? "Subiendo imagen..."
              : imageUrl
                ? "Cambiar foto"
                : "Adjuntar foto (opcional)"}
          </Text>
        </Pressable>

        {previewUri ? (
          <View style={styles.previewWrap}>
            <Image source={{ uri: previewUri }} style={styles.previewImg} resizeMode="cover" />
            <Pressable onPress={() => setImageUrl(null)} style={styles.removePhotoBtn}>
              <Text style={styles.removePhotoText}>Quitar foto</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Publicado inmediatamente</Text>
          <Switch value={isPublished} onValueChange={setIsPublished} />
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Enviar notificación push al publicar</Text>
          <Switch value={sendPush} onValueChange={setSendPush} />
        </View>

        <Pressable
          disabled={submitting || uploadingImage}
          onPress={() => void handleSubmit()}
          style={styles.submitBtn}
        >
          <Text style={styles.submitText}>
            {submitting ? "Publicando..." : "Publicar ahora"}
          </Text>
        </Pressable>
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
    gap: 10
  },
  errorBox: {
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
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: MICAPA_COLORS.navy,
    marginTop: 4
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
    backgroundColor: MICAPA_COLORS.white,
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
  input: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: MICAPA_COLORS.white,
    paddingHorizontal: 12,
    fontSize: 14,
    color: MICAPA_COLORS.navy
  },
  textArea: {
    minHeight: 110,
    paddingTop: 10
  },
  photoBtn: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: MICAPA_COLORS.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4
  },
  photoBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: MICAPA_COLORS.navy
  },
  previewWrap: {
    gap: 8
  },
  previewImg: {
    width: "100%",
    height: 160,
    borderRadius: 12
  },
  removePhotoBtn: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  removePhotoText: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "700"
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  switchLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: MICAPA_COLORS.navy
  },
  submitBtn: {
    marginTop: 8,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: MICAPA_COLORS.blue,
    alignItems: "center",
    justifyContent: "center"
  },
  submitText: {
    color: MICAPA_COLORS.white,
    fontSize: 15,
    fontWeight: "800"
  }
});
