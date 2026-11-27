import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { registerDeviceToken } from "./api";

export { resolveNotificationRoute } from "./notificationRoutes";

let handlerConfigured = false;

export function configureForegroundNotifications(): void {
  if (handlerConfigured) {
    return;
  }
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false
    })
  });
}

export async function registerDeviceForPushAsync(): Promise<string | null> {
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Radio MICAPA",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#0055A4"
      });
    }

    if (!Device.isDevice) {
      return null;
    }

    const existingStatus = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus.status;

    if (finalStatus !== "granted") {
      const requested = await Notifications.requestPermissionsAsync();
      finalStatus = requested.status;
    }

    if (finalStatus !== "granted") {
      return null;
    }

    const easFromExtra = (
      Constants.expoConfig?.extra as { eas?: { projectId?: unknown } } | undefined
    )?.eas?.projectId;
    const easFromConfig = Constants.easConfig?.projectId;
    const projectId =
      (typeof easFromExtra === "string" && easFromExtra.trim()) ||
      (typeof easFromConfig === "string" && easFromConfig.trim()) ||
      undefined;

    const tokenResult = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    const token = tokenResult.data;

    await registerDeviceToken(token, Platform.OS === "ios" ? "ios" : "android");
    return token;
  } catch {
    return null;
  }
}
