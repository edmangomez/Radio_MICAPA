import { useEffect } from "react";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useAuth } from "../contexts/AuthContext";
import {
  configureForegroundNotifications,
  registerDeviceForPushAsync,
  resolveNotificationRoute
} from "../services/notifications";

configureForegroundNotifications();

export function NotificationBridge() {
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    void registerDeviceForPushAsync();
  }, [user?.id]);

  useEffect(() => {
    let active = true;

    const navigateFromData = (data: Record<string, unknown> | undefined) => {
      const route = resolveNotificationRoute(data);
      if (route && active) {
        router.push(route as never);
      }
    };

    void Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) {
        navigateFromData(
          response.notification.request.content.data as Record<string, unknown> | undefined
        );
      }
    });

    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      navigateFromData(
        response.notification.request.content.data as Record<string, unknown> | undefined
      );
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, [router]);

  return null;
}
