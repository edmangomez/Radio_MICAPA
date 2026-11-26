"use client";

import { useState, type FormEvent } from "react";
import { apiFetch, ClientApiError } from "@/lib/admin-client";

export function DeleteAccountForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!confirmed) {
      setError("Debes confirmar que deseas eliminar tu cuenta permanentemente.");
      return;
    }

    try {
      setSubmitting(true);
      await apiFetch<{ ok: boolean }>("/api/v1/auth/delete-by-credentials", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      setDone(true);
      setEmail("");
      setPassword("");
      setConfirmed(false);
    } catch (err) {
      if (err instanceof ClientApiError) {
        setError(err.message);
      } else {
        setError("Ocurrió un error al intentar eliminar la cuenta.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div
        role="status"
        className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900"
      >
        Tu cuenta y tus datos personales fueron eliminados permanentemente. Puedes seguir escuchando Radio del Camino sin necesidad de cuenta.
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-5">
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      ) : null}

      <div>
        <label htmlFor="delete-email" className="block text-sm font-semibold text-micapa-navy">
          Correo electrónico de la cuenta
        </label>
        <input
          id="delete-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu-correo@ejemplo.com"
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-micapa-navy focus:border-micapa-blue focus:outline-none focus:ring-2 focus:ring-micapa-blue/30"
        />
      </div>

      <div>
        <label htmlFor="delete-password" className="block text-sm font-semibold text-micapa-navy">
          Contraseña
        </label>
        <input
          id="delete-password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Tu contraseña actual"
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-micapa-navy focus:border-micapa-blue focus:outline-none focus:ring-2 focus:ring-micapa-blue/30"
        />
      </div>

      <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
          className="mt-1 h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
        />
        <span>
          Entiendo que esta acción es irreversible y eliminará mi perfil de oyente de Radio MICAPA.
        </span>
      </label>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
      >
        {submitting ? "Eliminando cuenta..." : "Eliminar mi cuenta permanentemente"}
      </button>
    </form>
  );
}
