import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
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
import { ScreenHeaderCard } from "../../src/components/ScreenHeaderCard";
import { useAudio } from "../../src/contexts/AudioContext";
import { useAuth } from "../../src/contexts/AuthContext";
import { MobileApiError } from "../../src/services/api";

export default function ProfileScreen() {
  const router = useRouter();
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
        <ScreenHeaderCard
          title="PERFIL Y CONTACTO"
          subtitle="Ministerio el Camino de la Palabra"
        />

        <View style={styles.groupedCard}>
          <View style={styles.orangeStripe} />
          <View style={styles.groupedInner}>
            {whatsappUrl ? (
              <>
                <Pressable
                  onPress={() => void Linking.openURL(whatsappUrl)}
                  style={styles.menuRow}
                >
                  <View style={styles.menuIconGreen}>
                    <Ionicons name="logo-whatsapp" size={18} color="#15803D" />
                  </View>
                  <Text style={styles.menuRowText}>Escribir por WhatsApp</Text>
                  <Ionicons name="chevron-forward" size={16} color="#64748B" />
                </Pressable>
                <View style={styles.rowDivider} />
              </>
            ) : null}

            {phoneUrl ? (
              <>
                <Pressable
                  onPress={() => void Linking.openURL(phoneUrl)}
                  style={styles.menuRow}
                >
                  <View style={styles.menuIconBlue}>
                    <Ionicons name="call" size={17} color="#0B3B8C" />
                  </View>
                  <Text style={styles.menuRowText}>Llamar al Ministerio</Text>
                  <Ionicons name="chevron-forward" size={16} color="#64748B" />
                </Pressable>
                <View style={styles.rowDivider} />
              </>
            ) : null}

            <View style={styles.menuRow}>
              <View style={styles.menuIconBlue}>
                <Ionicons name="business" size={17} color="#0B3B8C" />
              </View>
              <Text style={styles.menuRowText}>
                {station.address || "Comayagua, Honduras"}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.contactCaption}>
          También puedes comunicarte al {station.phone || "+504 2772-0872"} ·{" "}
          {station.address || "Comayagua, Honduras"}
        </Text>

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
              <View style={styles.cardHeaderRow}>
                <View style={styles.avatarBadge}>
                  <Ionicons name="person" size={20} color={MICAPA_COLORS.white} />
                </View>
                <View style={styles.headerTextCol}>
                  <Text style={styles.cardTitle}>Hola, {user.name}</Text>
                  <View style={styles.inlineMetaRow}>
                    <Ionicons name="mail-outline" size={13} color="#475569" />
                    <Text style={styles.cardSub}>{user.email}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.rolePill}>
                <Ionicons name="shield-checkmark-outline" size={13} color={MICAPA_COLORS.blue} />
                <Text style={styles.roleTag}>Rol: {user.role}</Text>
              </View>

              {user.role === "EDITOR" || user.role === "SUPER_ADMIN" ? (
                <Pressable
                  onPress={() => router.push("/admin" as never)}
                  style={styles.adminEntryBtn}
                >
                  <Ionicons name="settings-outline" size={17} color={MICAPA_COLORS.amber} />
                  <Text style={styles.adminEntryText}>Abrir Panel Administrativo</Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => void signOut()}
                style={[styles.secondaryBtn, { marginTop: 10 }]}
              >
                <Ionicons name="log-out-outline" size={17} color={MICAPA_COLORS.navy} />
                <Text style={styles.secondaryBtnText}>Cerrar sesión</Text>
              </Pressable>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.headerBadgeSlate}>
                  <Ionicons name="key-outline" size={18} color={MICAPA_COLORS.navy} />
                </View>
                <Text style={styles.cardTitle}>Cambiar contraseña</Text>
              </View>
              <View style={styles.inputRow}>
                <Ionicons name="lock-closed-outline" size={17} color="#64748B" />
                <TextInput
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  secureTextEntry
                  placeholder="Contraseña actual"
                  placeholderTextColor="#64748B"
                  style={styles.inputInner}
                />
              </View>
              <View style={styles.inputRow}>
                <Ionicons name="lock-closed-outline" size={17} color="#64748B" />
                <TextInput
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry
                  placeholder="Nueva contraseña (mínimo 8 caracteres)"
                  placeholderTextColor="#64748B"
                  style={styles.inputInner}
                />
              </View>
              <Pressable
                disabled={submitting}
                onPress={() => void handleChangePassword()}
                style={styles.primaryBtn}
              >
                <Ionicons name="checkmark-circle-outline" size={17} color={MICAPA_COLORS.white} />
                <Text style={styles.primaryBtnText}>
                  {submitting ? "Actualizando..." : "Actualizar contraseña"}
                </Text>
              </Pressable>
            </View>

            <View style={styles.dangerCard}>
              <View style={styles.inlineMetaRow}>
                <Ionicons name="warning-outline" size={18} color="#991B1B" />
                <Text style={styles.dangerTitle}>Zona de cuenta</Text>
              </View>
              <Text style={styles.dangerDesc}>
                Si lo deseas, puedes eliminar tu cuenta de oyente de forma permanente.
              </Text>
              <Pressable
                disabled={submitting}
                onPress={confirmDeleteAccount}
                style={styles.dangerBtn}
              >
                <Ionicons name="trash-outline" size={16} color={MICAPA_COLORS.white} />
                <Text style={styles.dangerBtnText}>Eliminar mi cuenta</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.headerBadgeBlue}>
                <Ionicons name="person-circle-outline" size={22} color={MICAPA_COLORS.blue} />
              </View>
              <View style={styles.headerTextCol}>
                <Text style={styles.cardTitle}>Cuenta opcional de oyente</Text>
                <Text style={styles.cardSub}>
                  No necesitas iniciar sesión para escuchar la radio ni ver eventos y mensajes.
                </Text>
              </View>
            </View>

            <View style={styles.switchRow}>
              <Pressable
                onPress={() => setAuthMode("login")}
                style={[styles.switchBtn, authMode === "login" && styles.switchBtnActive]}
              >
                <Ionicons
                  name="log-in-outline"
                  size={15}
                  color={authMode === "login" ? MICAPA_COLORS.white : MICAPA_COLORS.navy}
                />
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
                <Ionicons
                  name="person-add-outline"
                  size={15}
                  color={authMode === "register" ? MICAPA_COLORS.white : MICAPA_COLORS.navy}
                />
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
                <View style={styles.inputRow}>
                  <Ionicons name="person-outline" size={17} color="#64748B" />
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Tu nombre completo"
                    placeholderTextColor="#64748B"
                    style={styles.inputInner}
                  />
                </View>
                <View style={styles.inputRow}>
                  <Ionicons name="call-outline" size={17} color="#64748B" />
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="Teléfono (opcional)"
                    placeholderTextColor="#64748B"
                    keyboardType="phone-pad"
                    style={styles.inputInner}
                  />
                </View>
              </>
            ) : null}

            <View style={styles.inputRow}>
              <Ionicons name="mail-outline" size={17} color="#64748B" />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="tu-correo@ejemplo.com"
                placeholderTextColor="#64748B"
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.inputInner}
              />
            </View>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={17} color="#64748B" />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Contraseña"
                placeholderTextColor="#64748B"
                secureTextEntry
                style={styles.inputInner}
              />
            </View>

            <Pressable
              disabled={submitting}
              onPress={() => void handleAuthSubmit()}
              style={styles.primaryBtn}
            >
              <Ionicons
                name={authMode === "login" ? "log-in-outline" : "checkmark-circle-outline"}
                size={17}
                color={MICAPA_COLORS.white}
              />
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
    backgroundColor: "#F2F6FC"
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 118,
    gap: 14
  },
  groupedCard: {
    flexDirection: "row",
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E4ECF7",
    overflow: "hidden",
    shadowColor: "#0B3B8C",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3
  },
  orangeStripe: {
    width: 4,
    backgroundColor: "#F06E00"
  },
  groupedInner: {
    flex: 1
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12
  },
  menuIconGreen: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center"
  },
  menuIconBlue: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#E8F0FC",
    alignItems: "center",
    justifyContent: "center"
  },
  menuRowText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: MICAPA_COLORS.navy
  },
  rowDivider: {
    height: 1,
    backgroundColor: "#ECF1F8"
  },
  contactCaption: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    paddingHorizontal: 12
  },
  card: {
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E4ECF7",
    padding: 16,
    gap: 12,
    shadowColor: "#0B3B8C",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  headerTextCol: {
    flex: 1,
    gap: 2
  },
  inlineMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  headerBadgeBlue: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#DBEAFE",
    alignItems: "center",
    justifyContent: "center"
  },
  headerBadgeSlate: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center"
  },
  avatarBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#0B3B8C",
    alignItems: "center",
    justifyContent: "center"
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
  rolePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#E8F0FC",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999
  },
  roleTag: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0B3B8C"
  },
  primaryBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 999,
    backgroundColor: "#F06E00",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6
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
  inputRow: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 9
  },
  inputInner: {
    flex: 1,
    fontSize: 14,
    color: MICAPA_COLORS.navy,
    paddingVertical: 10
  },
  adminEntryBtn: {
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: MICAPA_COLORS.navy,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4
  },
  adminEntryText: {
    color: MICAPA_COLORS.amber,
    fontSize: 14,
    fontWeight: "800"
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7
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
