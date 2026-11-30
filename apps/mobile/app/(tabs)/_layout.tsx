import { useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MiniPlayer } from "../../src/components/MiniPlayer";
import { useTheme } from "../../src/contexts/ThemeContext";
import { prefetchAppContent } from "../../src/services/contentCache";

const ORANGE = "#F06E00";

const TAB_CONFIG: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  index: { label: "Radio", icon: "radio" },
  feed: { label: "Agenda", icon: "calendar" },
  messages: { label: "Mensajes", icon: "book" },
  profile: { label: "Perfil", icon: "person" }
};

interface FloatingDockProps {
  state: {
    index: number;
    routes: Array<{ key: string; name: string }>;
  };
  navigation: {
    navigate: (name: string) => void;
  };
}

function FloatingDock({ state, navigation }: FloatingDockProps) {
  const { colors, isDark, toggleTheme } = useTheme();

  return (
    <View style={styles.dockRow}>
      <View style={styles.dockWrapper}>
        <View style={[styles.dockNotch, { backgroundColor: colors.dockBg }]} />
        <View style={[styles.dockBar, { backgroundColor: colors.dockBg }]}>
          {state.routes.map((route, idx) => {
            const active = state.index === idx;
            const cfg = TAB_CONFIG[route.name] ?? {
              label: route.name,
              icon: "ellipse" as const
            };

            return (
              <Pressable
                key={route.key}
                onPress={() => navigation.navigate(route.name)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[styles.dockItem, active && styles.dockItemActive]}
              >
                <Ionicons
                  name={cfg.icon}
                  size={19}
                  color={active ? "#FFFFFF" : "rgba(255, 255, 255, 0.72)"}
                />
                <Text style={[styles.dockLabel, active && styles.dockLabelActive]}>
                  {cfg.label}
                </Text>
                <View style={[styles.dockIndicator, active && styles.dockIndicatorActive]} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable
        onPress={toggleTheme}
        accessibilityRole="button"
        accessibilityLabel={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
        style={[styles.themeBtn, { backgroundColor: colors.dockBg }]}
      >
        <Ionicons
          name={isDark ? "sunny" : "moon"}
          size={19}
          color={isDark ? colors.amber : "#FFFFFF"}
        />
        <Text style={styles.themeBtnLabel}>{isDark ? "Claro" : "Oscuro"}</Text>
      </Pressable>
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const bottomMargin = Math.max(8, insets.bottom);
  const miniPlayerBottom = 70 + bottomMargin + 8;

  useEffect(() => {
    void prefetchAppContent();
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: colors.canvas }]}>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props: FloatingDockProps) => (
          <View style={[styles.floatingDockContainer, { bottom: bottomMargin }]}>
            <FloatingDock state={props.state} navigation={props.navigation} />
          </View>
        )}
      >
        <Tabs.Screen name="index" options={{ title: "Radio" }} />
        <Tabs.Screen name="feed" options={{ title: "Agenda" }} />
        <Tabs.Screen name="messages" options={{ title: "Mensajes" }} />
        <Tabs.Screen name="profile" options={{ title: "Perfil" }} />
      </Tabs>

      <View
        pointerEvents="box-none"
        style={[styles.miniPlayerOverlay, { bottom: miniPlayerBottom }]}
      >
        <MiniPlayer />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1
  },
  floatingDockContainer: {
    position: "absolute",
    left: 16,
    right: 16
  },
  dockRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10
  },
  dockWrapper: {
    flex: 1,
    alignItems: "center"
  },
  dockNotch: {
    width: 60,
    height: 10,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    marginBottom: -4
  },
  dockBar: {
    width: "100%",
    height: 68,
    borderRadius: 24,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 7,
    gap: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    shadowColor: "#0B3B8C",
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8
  },
  themeBtn: {
    width: 58,
    height: 68,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
    shadowColor: "#0B3B8C",
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8
  },
  themeBtnLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.85)"
  },
  dockItem: {
    flex: 1,
    height: "100%",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 3
  },
  dockItemActive: {
    backgroundColor: "rgba(255, 255, 255, 0.16)"
  },
  dockLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.75)"
  },
  dockLabelActive: {
    color: "#FFFFFF",
    fontWeight: "700"
  },
  dockIndicator: {
    width: 24,
    height: 3,
    borderRadius: 2,
    backgroundColor: "transparent"
  },
  dockIndicatorActive: {
    backgroundColor: ORANGE
  },
  miniPlayerOverlay: {
    position: "absolute",
    left: 16,
    right: 16
  }
});
