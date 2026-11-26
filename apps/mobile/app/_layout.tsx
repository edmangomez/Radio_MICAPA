import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AudioProvider } from "../src/contexts/AudioContext";
import { AuthProvider } from "../src/contexts/AuthContext";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AudioProvider>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="event/[id]" />
            <Stack.Screen name="message/[id]" />
          </Stack>
        </AudioProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
