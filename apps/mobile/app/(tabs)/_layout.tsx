import { useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MICAPA_COLORS } from "@micapa/shared";
import { MiniPlayer } from "../../src/components/MiniPlayer";
import { prefetchAppContent } from "../../src/services/contentCache";

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = 60 + insets.bottom;

  useEffect(() => {
    void prefetchAppContent();
  }, []);

  return (
    <View style={styles.root}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: MICAPA_COLORS.amber,
          tabBarInactiveTintColor: "#94A3B8",
          tabBarStyle: {
            backgroundColor: MICAPA_COLORS.navy,
            borderTopColor: "rgba(255, 255, 255, 0.12)",
            height: tabBarHeight,
            paddingBottom: Math.max(8, insets.bottom),
            paddingTop: 6
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: "600"
          }
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Radio",
            tabBarIcon: ({ color, size }: { color: string; size: number }) => (
              <Ionicons name="radio" size={size} color={color} />
            )
          }}
        />
        <Tabs.Screen
          name="feed"
          options={{
            title: "Agenda",
            tabBarIcon: ({ color, size }: { color: string; size: number }) => (
              <Ionicons name="calendar" size={size} color={color} />
            )
          }}
        />
        <Tabs.Screen
          name="messages"
          options={{
            title: "Mensajes",
            tabBarIcon: ({ color, size }: { color: string; size: number }) => (
              <Ionicons name="book" size={size} color={color} />
            )
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: "Perfil",
            tabBarIcon: ({ color, size }: { color: string; size: number }) => (
              <Ionicons name="person" size={size} color={color} />
            )
          }}
        />
      </Tabs>

      <View
        pointerEvents="box-none"
        style={[styles.miniPlayerOverlay, { bottom: tabBarHeight }]}
      >
        <MiniPlayer />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: MICAPA_COLORS.navy
  },
  miniPlayerOverlay: {
    position: "absolute",
    left: 0,
    right: 0
  }
});
