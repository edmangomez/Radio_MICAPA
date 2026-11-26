"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { PublicUser } from "@micapa/shared";
import { apiFetch, ClientApiError } from "@/lib/admin-client";

interface LoginFormProps {
  initialForbidden?: boolean;
}

export function LoginForm({ initialForbidden = false }: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    initialForbidden
      ? "Tu cuenta no tiene permisos administrativos para ingresar al panel."
      : null
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    try {
      setLoading(true);
      const data = await apiFetch<{ token: string; user: PublicUser }>(
        "/api/v1/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            email,
            password,
            client: "web"
          })
        }
      );

      if (data.user.role === "LISTENER") {
        await apiFetch("/api/v1/auth/logout", { method: "POST" });
        setError("Esta cuenta es de oyente y no tiene acceso al panel administrativo.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      if (err instanceof ClientApiError) {
        setError(err.message);
      } else {
        setError("No se pudo iniciar sesión. Verifica tu conexión.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-5">
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
        >
          {error}
        </div>
      ) : null}

      <div>
        <label htmlFor="admin-email" className="block text-sm font-semibold text-micapa-navy">
          Correo electrónico
        </label>
        <input
          id="admin-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@micapa.net"
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-micapa-navy focus:border-micapa-blue focus:outline-none focus:ring-2 focus:ring-micapa-blue/30"
        />
      </div>

      <div>
        <label htmlFor="admin-password" className="block text-sm font-semibold text-micapa-navy">
          Contraseña
        </label>
        <input
          id="admin-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Ingresa tu contraseña"
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-micapa-navy focus:border-micapa-blue focus:outline-none focus:ring-2 focus:ring-micapa-blue/30"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-micapa-blue px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-micapa-blue focus-visible:ring-offset-2"
      >
        {loading ? "Verificando acceso..." : "Ingresar al Panel"}
      </button>
    </form>
  );
}
