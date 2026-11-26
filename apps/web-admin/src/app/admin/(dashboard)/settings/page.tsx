import { SettingsManager } from "@/components/admin/SettingsManager";
import { requireAdminPageSession } from "@/lib/server-auth";

export default async function AdminSettingsPage() {
  await requireAdminPageSession(["SUPER_ADMIN"]);
  return <SettingsManager />;
}
