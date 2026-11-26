import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { getServerSession } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getServerSession();
  if (session && (session.role === "EDITOR" || session.role === "SUPER_ADMIN")) {
    redirect("/admin");
  }

  const params = await searchParams;
  const initialForbidden = params.error === "forbidden";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-micapa-navy px-6 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-micapa-navy text-sm font-bold text-micapa-amber">
            M
          </span>
          <div>
            <h1 className="text-xl font-bold text-micapa-navy">
              Panel Administrativo MICAPA
            </h1>
            <p className="text-xs text-slate-600">
              Acceso exclusivo para Editores y Super Administradores
            </p>
          </div>
        </div>

        <LoginForm initialForbidden={initialForbidden} />

        <div className="mt-6 border-t border-slate-200 pt-4 text-center">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center text-xs font-semibold text-micapa-blue hover:underline"
          >
            Volver al sitio público de Radio del Camino
          </Link>
        </div>
      </div>
    </main>
  );
}
