/**
 * Resolves a push notification data payload into an internal Expo Router path.
 */
export function resolveNotificationRoute(
  data: Record<string, unknown> | undefined | null
): string | null {
  if (!data) {
    return null;
  }

  const targetScreen =
    typeof data.targetScreen === "string" ? data.targetScreen.trim() : "";
  const targetId =
    typeof data.targetId === "string" ? data.targetId.trim() : "";

  if (targetScreen === "event" && targetId) {
    return `/event/${targetId}`;
  }
  if (targetScreen === "message" && targetId) {
    return `/message/${targetId}`;
  }
  if (targetScreen === "feed") {
    return "/(tabs)/feed";
  }
  if (targetScreen === "radio") {
    return "/(tabs)";
  }

  return null;
}
