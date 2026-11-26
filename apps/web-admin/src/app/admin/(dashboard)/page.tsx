import { DashboardClient } from "@/components/admin/DashboardClient";
import { requireAdminPageSession } from "@/lib/server-auth";

export default async function AdminDashboardPage() {
  const session = await requireAdminPageSession(["EDITOR", "SUPER_ADMIN"]);
  return <DashboardClient role={session.role} />;
}
