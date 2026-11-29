import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

const ROYAL_BLUE = "#0B3B8C";
const SOFT_BLUE = "#E8F0FC";
const ORANGE = "#F06E00";

interface ScreenHeaderCardProps {
  title: string;
  subtitle?: string;
}

export function ScreenHeaderCard({ title, subtitle }: ScreenHeaderCardProps) {
  const router = useRouter();

  return (
    <View style={styles.card}>
      <View style={styles.accentBar} />
      <View style={styles.inner}>
        <View style={styles.textCol}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? (
            <Text numberOfLines={1} style={styles.subtitle}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        <Pressable
          onPress={() => router.push("/notifications" as never)}
          accessibilityRole="button"
          accessibilityLabel="Ver notificaciones"
          style={styles.bellBtn}
        >
          <Ionicons name="notifications" size={19} color={ROYAL_BLUE} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E4ECF7",
    overflow: "hidden",
    shadowColor: ROYAL_BLUE,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },
  accentBar: {
    width: 4,
    backgroundColor: ORANGE
  },
  inner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12
  },
  textCol: {
    flex: 1,
    gap: 2
  },
  title: {
    fontSize: 15,
    fontWeight: "800",
    color: ROYAL_BLUE,
    letterSpacing: 0.4
  },
  subtitle: {
    fontSize: 12,
    color: "#64748B"
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: SOFT_BLUE,
    alignItems: "center",
    justifyContent: "center"
  }
});
