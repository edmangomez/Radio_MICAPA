import { Stack, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MICAPA_COLORS } from "@micapa/shared";
import { useAuth } from "../../src/contexts/AuthContext";

export default function MobileAdminLayout() {
  const { user, loading } = useAuth();
  const router = useRouter();

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={MICAPA_COLORS.blue} />
      </SafeAreaView>
    );
  }

  const isAuthorized =
    user !== null && (user.role === "EDITOR" || user.role === "SUPER_ADMIN");

  if (!isAuthorized) {
    return (
      <SafeAreaView style={styles.center}>
        <View style={styles.card}>
          <Text style={styles.title}>Acceso restringido</Text>
          <Text style={styles.desc}>
            Debes iniciar sesión con una cuenta de Editor o Super Administrador para acceder a este apartado.
          </Text>
          <Pressable
            onPress={() => router.replace("/(tabs)/profile")}
            style={styles.button}
          >
            <Text style={styles.buttonText}>Volver a Perfil</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="new-event" />
      <Stack.Screen name="new-message" />
      <Stack.Screen name="ads" />
      <Stack.Screen name="push" />
    </Stack>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: MICAPA_COLORS.cream,
    alignItems: "center",
    justifyContent: "center",
    padding: 20
  },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: MICAPA_COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 20,
    gap: 12
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: MICAPA_COLORS.navy
  },
  desc: {
    fontSize: 14,
    color: "#475569",
    lineHeight: 20
  },
  button: {
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: MICAPA_COLORS.blue,
    alignItems: "center",
    justifyContent: "center"
  },
  buttonText: {
    color: MICAPA_COLORS.white,
    fontSize: 14,
    fontWeight: "700"
  }
});
