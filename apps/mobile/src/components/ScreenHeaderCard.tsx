import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../contexts/ThemeContext";

interface ScreenHeaderCardProps {
  title: string;
  subtitle?: string;
}

export function ScreenHeaderCard({ title, subtitle }: ScreenHeaderCardProps) {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          shadowColor: colors.royalBlue
        }
      ]}
    >
      <View style={[styles.accentBar, { backgroundColor: colors.orange }]} />
      <View style={styles.inner}>
        <View style={styles.textCol}>
          <Text style={[styles.title, { color: colors.headingBlue }]}>{title}</Text>
          {subtitle ? (
            <Text numberOfLines={1} style={[styles.subtitle, { color: colors.textSecondary }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        <Pressable
          onPress={() => router.push("/notifications" as never)}
          accessibilityRole="button"
          accessibilityLabel="Ver notificaciones"
          style={[styles.bellBtn, { backgroundColor: colors.softBlue }]}
        >
          <Ionicons name="notifications" size={19} color={colors.headingBlue} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    borderRadius: 18,
    borderWidth: 1,
    overflow: "hidden",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3
  },
  accentBar: {
    width: 4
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
    letterSpacing: 0.4
  },
  subtitle: {
    fontSize: 12
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center"
  }
});
