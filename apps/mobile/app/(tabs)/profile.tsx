import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { buildAdActionUrl, MICAPA_COLORS } from "@micapa/shared";
import { useAudio } from "../../src/contexts/AudioContext";
import { useAuth } from "../../src/contexts/AuthContext";
import { MobileApiError } from "../../src/services/api";

export default function ProfileScreen() {
  const { station } = useAudio();
  const { user, loading, signIn, signUp, signOut, changePassword, deleteAccount } = useAuth();

  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const handleAuthSubmit = async () => {
    setError(null);
    setFeedback(null);
    try {
      setSubmitting(true);
      if (authMode === "login") {
        await signIn(email.trim(), password);
      } else {
        await signUp({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || undefined
        });
      }
      setPassword("");
      setFeedback("Sesión iniciada correctamente.");
    } catch (err) {
      setError(
        err instanceof MobileApiError
          ? err.message
          : "No se pudo completar la autenticación."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePassword = async () => {
    setError(null);
    setFeedback(null);
    try {
      setSubmitting(true);
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setFeedback("Contraseña actualizada correctamente.");
    } catch (err) {
      setError(
        err instanceof MobileApiError
          ? err.message
          : "No se pudo actualizar la contraseña."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      "Eliminar mi cuenta",
      "Esta acción borrará tus datos personales de forma permanente. Podrás seguir escuchando la radio sin cuenta.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar permanentemente",
          style: "destructive",
          onPress: () => {
            void (async () => {
              setError(null);
              try {
                setSubmitting(true);
                await deleteAccount();
                setFeedback("Tu cuenta fue eliminada permanentemente.");
              } catch (err) {
                setError(
                  err instanceof MobileApiError
                    ? err.message
                    : "No se pudo eliminar la cuenta."
                );
              } finally {
                setSubmitting(false);
              }
            })();
          }
        }
      ]
    );
  };

  const whatsappUrl = station.whatsapp
    ? buildAdActionUrl("WHATSAPP", station.whatsapp, "Hola, escribo desde la app de Radio MICAPA")
    : null;
  const phoneUrl = station.phone ? buildAdActionUrl("PHONE", station.phone) : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.heading}>Perfil y Contacto</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Ministerio el Camino de la Palabra</Text>
          <Text style={styles.cardSub}>
            {station.address || "Comayagua, Honduras"}
          </Text>

          <View style={styles.contactActions}>
            {whatsappUrl ? (
              <Pressable
                onPress={() => void Linking.openURL(whatsappUrl)}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>WhatsApp</Text>
              </Pressable>
            ) : null}

            {phoneUrl ? (
              <Pressable
                onPress={() => void Linking.openURL(phoneUrl)}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>Llamar</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        {feedback ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{feedback}</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <View style={styles.card}>
            <ActivityIndicator color={MICAPA_COLORS.blue} />
          </View>
        ) : user ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{user.name}</Text>
              <Text style={styles.cardSub}>{user.email}</Text>
              <Text style={styles.roleTag}>Rol: {user.role}</Text>

              {user.role === "EDITOR" || user.role === "SUPER_ADMIN" ? (
                <View style={styles.adminHintBox}>
                  <Text style={styles.adminHintTitle}>Cuenta administrativa detectada</Text>
                  <Text style={styles.adminHintText}>
                    El apartado de gestión móvil ágil se habilitará en la Fase 5.
                  </Text>
                </View>
              ) : null}

              <Pressable
                onPress={() => void signOut()}
                style={[styles.secondaryBtn, { marginTop: 14 }]}
              >
                <Text style={styles.secondaryBtnText}>Cerrar sesión</Text>
              </Pressable>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Cambiar contraseña</Text>
              <TextInput
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry
                placeholder="Contraseña actual"
                placeholderTextColor="#64748B"
                style={styles.input}
              />
              <TextInput
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
                placeholder="Nueva contraseña (mínimo 8 caracteres)"
                placeholderTextColor="#64748B"
                style={styles.input}
              />
              <Pressable
                disabled={submitting}
                onPress={() => void handleChangePassword()}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>
                  {submitting ? "Actualizando..." : "Actualizar contraseña"}
                </Text>
              </Pressable>
            </View>

            <View style={styles.dangerCard}>
              <Text style={styles.dangerTitle}>Zona de cuenta</Text>
              <Text style={styles.dangerDesc}>
                Si lo deseas, puedes eliminar tu cuenta de oyente de forma permanente.
              </Text>
              <Pressable
                disabled={submitting}
                onPress={confirmDeleteAccount}
                style={styles.dangerBtn}
              >
                <Text style={styles.dangerBtnText}>Eliminar mi cuenta</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Cuenta opcional de oyente</Text>
            <Text style={styles.cardSub}>
              No necesitas iniciar sesión para escuchar la radio ni ver eventos y mensajes.
            </Text>

            <View style={styles.switchRow}>
              <Pressable
                onPress={() => setAuthMode("login")}
                style={[styles.switchBtn, authMode === "login" && styles.switchBtnActive]}
              >
                <Text
                  style={[
                    styles.switchText,
                    authMode === "login" && styles.switchTextActive
                  ]}
                >
                  Iniciar sesión
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setAuthMode("register")}
                style={[
                  styles.switchBtn,
                  authMode === "register" && styles.switchBtnActive
                ]}
              >
                <Text
                  style={[
                    styles.switchText,
                    authMode === "register" && styles.switchTextActive
                  ]}
                >
                  Crear cuenta
                </Text>
              </Pressable>
            </View>

            {authMode === "register" ? (
              <>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Tu nombre completo"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                />
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="Teléfono (opcional)"
                  placeholderTextColor="#64748B"
                  keyboardType="phone-pad"
                  style={styles.input}
                />
              </>
            ) : null}

            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="tu-correo@ejemplo.com"
              placeholderTextColor="#64748B"
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Contraseña"
              placeholderTextColor="#64748B"
              secureTextEntry
              style={styles.input}
            />

            <Pressable
              disabled={submitting}
              onPress={() => void handleAuthSubmit()}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>
                {submitting
                  ? "Procesando..."
                  : authMode === "login"
                    ? "Ingresar"
                    : "Registrarme"}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: MICAPA_COLORS.cream
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 92,
    gap: 14
  },
  heading: {
    fontSize: 22,
    fontWeight: "800",
    color: MICAPA_COLORS.navy
  },
  card: {
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 16,
    gap: 10
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: MICAPA_COLORS.navy
  },
  cardSub: {
    fontSize: 13,
    color: "#475569"
  },
  roleTag: {
    fontSize: 12,
    fontWeight: "700",
    color: MICAPA_COLORS.blue
  },
  contactActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4
  },
  primaryBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: MICAPA_COLORS.blue,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14
  },
  primaryBtnText: {
    color: MICAPA_COLORS.white,
    fontSize: 14,
    fontWeight: "700"
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: MICAPA_COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14
  },
  secondaryBtnText: {
    color: MICAPA_COLORS.navy,
    fontSize: 14,
    fontWeight: "700"
  },
  switchRow: {
    flexDirection: "row",
    gap: 8,
    marginVertical: 4
  },
  switchBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center"
  },
  switchBtnActive: {
    backgroundColor: MICAPA_COLORS.navy,
    borderColor: MICAPA_COLORS.navy
  },
  switchText: {
    fontSize: 13,
    fontWeight: "600",
    color: MICAPA_COLORS.navy
  },
  switchTextActive: {
    color: MICAPA_COLORS.white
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
  adminHintBox: {
    backgroundColor: "#EFF6FF",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#BFDBFE"
  },
  adminHintTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: MICAPA_COLORS.navy
  },
  adminHintText: {
    fontSize: 12,
    color: "#334155",
    marginTop: 2
  },
  dangerCard: {
    backgroundColor: "#FEF2F2",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#FECACA",
    padding: 16,
    gap: 10
  },
  dangerTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#991B1B"
  },
  dangerDesc: {
    fontSize: 13,
    color: "#7F1D1D"
  },
  dangerBtn: {
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center"
  },
  dangerBtnText: {
    color: MICAPA_COLORS.white,
    fontSize: 14,
    fontWeight: "700"
  },
  successBox: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12
  },
  successText: {
    color: "#065F46",
    fontSize: 13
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
  }
});
