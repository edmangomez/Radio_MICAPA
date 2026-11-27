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
import { MICAPA_COLORS } from "@micapa/shared";
import { resolveMediaUrl } from "../../src/config/env";
import {
  createAdminMessage,
  MobileApiError,
  uploadMobileImage
} from "../../src/services/api";

export default function MobileNewMessageScreen() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Devocional");
  const [author, setAuthor] = useState("Pastor Principal MICAPA");
  const [body, setBody] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [sendPush, setSendPush] = useState(true);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickCover = async () => {
    setError(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError("Se requiere permiso para acceder a la galería.");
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
      setUploadingCover(true);
      const url = await uploadMobileImage({
        uri: asset.uri,
        fileName: asset.fileName,
        mimeType: asset.mimeType
      });
      setCoverImageUrl(url);
    } catch (err) {
      setError(
        err instanceof MobileApiError ? err.message : "No se pudo subir la portada."
      );
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmit = async () => {
    setError(null);
    if (title.trim().length < 2 || body.trim().length < 5) {
      setError("Ingresa un título y el texto del mensaje.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await createAdminMessage({
        title: title.trim(),
        category: category.trim() || "Devocional",
        author: author.trim() || "Pastor Principal MICAPA",
        body: body.trim(),
        coverImageUrl,
        videoUrl: videoUrl.trim() || null,
        isFeatured,
        isPublished,
        sendPush
      });

      const pushInfo =
        res.pushSentCount !== undefined
          ? ` Notificación enviada a ${res.pushSentCount} dispositivos.`
          : "";

      Alert.alert("Mensaje publicado", `Publicado correctamente.${pushInfo}`, [
        { text: "Listo", onPress: () => router.back() }
      ]);
    } catch (err) {
      setError(
        err instanceof MobileApiError ? err.message : "No se pudo publicar el mensaje."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const previewUri = resolveMediaUrl(coverImageUrl);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={MICAPA_COLORS.navy} />
          <Text style={styles.backText}>Publicar Mensaje del Pastor</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <Text style={styles.label}>Título</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Título del devocional o prédica"
          placeholderTextColor="#64748B"
          style={styles.input}
        />

        <Text style={styles.label}>Categoría</Text>
        <TextInput
          value={category}
          onChangeText={setCategory}
          placeholder="Devocional, Familia, Estudio..."
          placeholderTextColor="#64748B"
          style={styles.input}
        />

        <Text style={styles.label}>Autor</Text>
        <TextInput
          value={author}
          onChangeText={setAuthor}
          style={styles.input}
        />

        <Text style={styles.label}>Enlace YouTube o Facebook (opcional)</Text>
        <TextInput
          value={videoUrl}
          onChangeText={setVideoUrl}
          placeholder="https://www.youtube.com/watch?v=..."
          placeholderTextColor="#64748B"
          autoCapitalize="none"
          style={styles.input}
        />

        <Text style={styles.label}>Mensaje</Text>
        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder="Escribe aquí la reflexión pastoral..."
          placeholderTextColor="#64748B"
          multiline
          numberOfLines={6}
          textAlignVertical="top"
          style={[styles.input, styles.textArea]}
        />

        <Pressable
          disabled={uploadingCover}
          onPress={() => void pickCover()}
          style={styles.photoBtn}
        >
          <Ionicons name="image-outline" size={20} color={MICAPA_COLORS.navy} />
          <Text style={styles.photoBtnText}>
            {uploadingCover
              ? "Subiendo portada..."
              : coverImageUrl
                ? "Cambiar portada"
                : "Adjuntar portada (opcional)"}
          </Text>
        </Pressable>

        {previewUri ? (
          <Image source={{ uri: previewUri }} style={styles.previewImg} resizeMode="cover" />
        ) : null}

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Destacar al inicio</Text>
          <Switch value={isFeatured} onValueChange={setIsFeatured} />
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Publicado</Text>
          <Switch value={isPublished} onValueChange={setIsPublished} />
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Enviar notificación push al publicar</Text>
          <Switch value={sendPush} onValueChange={setSendPush} />
        </View>

        <Pressable
          disabled={submitting || uploadingCover}
          onPress={() => void handleSubmit()}
          style={styles.submitBtn}
        >
          <Text style={styles.submitText}>
            {submitting ? "Publicando..." : "Publicar mensaje"}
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
    minHeight: 140,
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
  previewImg: {
    width: "100%",
    height: 160,
    borderRadius: 12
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
