import { UsersManager } from "@/components/admin/UsersManager";
import { requireAdminPageSession } from "@/lib/server-auth";

export default async function AdminUsersPage() {
  await requireAdminPageSession(["SUPER_ADMIN"]);
  return <UsersManager />;
}
