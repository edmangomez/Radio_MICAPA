import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NotificationBridge } from "../src/components/NotificationBridge";
import { AudioProvider } from "../src/contexts/AudioContext";
import { AuthProvider } from "../src/contexts/AuthContext";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AudioProvider>
          <NotificationBridge />
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="event/[id]" />
            <Stack.Screen name="message/[id]" />
            <Stack.Screen name="admin" />
          </Stack>
        </AudioProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
