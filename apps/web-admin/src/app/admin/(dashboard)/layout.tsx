import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdminPageSession } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children
}: {
  children: ReactNode;
}) {
  const session = await requireAdminPageSession(["EDITOR", "SUPER_ADMIN"]);
  return <AdminShell session={session}>{children}</AdminShell>;
}
