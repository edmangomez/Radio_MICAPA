"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { PublicUser, Role } from "@micapa/shared";
import {
  apiFetch,
  ClientApiError,
  formatShortDate,
  getCachedAdminData,
  setCachedAdminData
} from "@/lib/admin-client";

const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  EDITOR: "Editor",
  LISTENER: "Oyente"
};

export function UsersManager() {
  const initialUsers = getCachedAdminData<PublicUser[]>("/api/v1/admin/users");
  const [users, setUsers] = useState<PublicUser[]>(initialUsers ?? []);
  const [loading, setLoading] = useState(initialUsers === null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [filterRole, setFilterRole] = useState<"ALL" | Role>("ALL");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("EDITOR");
  const [creating, setCreating] = useState(false);

  const [resetUserId, setResetUserId] = useState<string | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState("");

  const loadUsers = useCallback(async () => {
    setError(null);
    if (getCachedAdminData("/api/v1/admin/users") === null) {
      setLoading(true);
    }
    try {
      const res = await apiFetch<{ users: PublicUser[] }>("/api/v1/admin/users");
      setCachedAdminData("/api/v1/admin/users", res.users);
      setUsers(res.users);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Error cargando usuarios.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    try {
      setCreating(true);
      await apiFetch("/api/v1/admin/users", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          phone: phone || null,
          password,
          role
        })
      });
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setRole("EDITOR");
      setFeedback("Usuario creado correctamente.");
      await loadUsers();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "No se pudo crear el usuario.");
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (userId: string, nextRole: Role) => {
    setError(null);
    setFeedback(null);
    try {
      await apiFetch(`/api/v1/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role: nextRole })
      });
      setFeedback("Rol actualizado.");
      await loadUsers();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "No se pudo cambiar el rol.");
    }
  };

  const handlePasswordReset = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!resetUserId) {
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      await apiFetch(`/api/v1/admin/users/${resetUserId}`, {
        method: "PATCH",
        body: JSON.stringify({ password: resetPasswordValue })
      });
      setResetUserId(null);
      setResetPasswordValue("");
      setFeedback("Contraseña actualizada correctamente.");
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "No se pudo actualizar la contraseña.");
    }
  };

  const handleDelete = async (userId: string) => {
    if (!window.confirm("¿Eliminar permanentemente esta cuenta de usuario?")) {
      return;
    }
    setError(null);
    setFeedback(null);
    try {
      await apiFetch(`/api/v1/admin/users/${userId}`, { method: "DELETE" });
      setFeedback("Usuario eliminado.");
      await loadUsers();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "No se pudo eliminar el usuario.");
    }
  };

  const filtered =
    filterRole === "ALL" ? users : users.filter((u) => u.role === filterRole);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-micapa-navy">Gestión de Usuarios</h1>
        <p className="mt-1 text-sm text-slate-600">
          Crea editores o administradores, gestiona roles y restablece contraseñas de oyentes o personal.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleCreate(e)}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
      >
        <h2 className="text-lg font-bold text-micapa-navy">Crear nuevo usuario</h2>

        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </div>
        ) : null}
        {feedback ? (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            {feedback}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="usr-name" className="block text-sm font-semibold text-micapa-navy">
              Nombre completo
            </label>
            <input
              id="usr-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre del colaborador"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="usr-email" className="block text-sm font-semibold text-micapa-navy">
              Correo electrónico
            </label>
            <input
              id="usr-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@micapa.net"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="usr-phone" className="block text-sm font-semibold text-micapa-navy">
              Teléfono (opcional)
            </label>
            <input
              id="usr-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+504 ..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="usr-password" className="block text-sm font-semibold text-micapa-navy">
              Contraseña inicial
            </label>
            <input
              id="usr-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="usr-role" className="block text-sm font-semibold text-micapa-navy">
              Rol
            </label>
            <select
              id="usr-role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            >
              <option value="EDITOR">Editor (contenido, ads y push)</option>
              <option value="SUPER_ADMIN">Super Administrador (acceso total)</option>
              <option value="LISTENER">Oyente</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="inline-flex min-h-[44px] items-center rounded-xl bg-micapa-blue px-6 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {creating ? "Creando..." : "Crear usuario"}
        </button>
      </form>

      {resetUserId ? (
        <form
          onSubmit={(e) => void handlePasswordReset(e)}
          className="rounded-2xl border border-micapa-blue/30 bg-blue-50/50 p-5 space-y-3"
        >
          <p className="text-sm font-bold text-micapa-navy">
            Restablecer contraseña
          </p>
          <div className="flex flex-wrap gap-3">
            <input
              type="password"
              required
              minLength={8}
              value={resetPasswordValue}
              onChange={(e) => setResetPasswordValue(e.target.value)}
              placeholder="Nueva contraseña (mínimo 8 caracteres)"
              className="min-w-[260px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-micapa-blue px-4 text-xs font-bold text-white"
            >
              Guardar contraseña
            </button>
            <button
              type="button"
              onClick={() => {
                setResetUserId(null);
                setResetPasswordValue("");
              }}
              className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700"
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-micapa-navy">Cuentas registradas</h2>
          <div className="flex flex-wrap gap-2">
            {(["ALL", "SUPER_ADMIN", "EDITOR", "LISTENER"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterRole(tab)}
                className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold ${
                  filterRole === tab
                    ? "bg-micapa-navy text-white"
                    : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {tab === "ALL" ? "Todos" : ROLE_LABELS[tab]}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-slate-600">Cargando usuarios...</p>
        ) : filtered.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">No hay usuarios en este filtro.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">Nombre y correo</th>
                  <th className="py-2.5 pr-4">Rol</th>
                  <th className="py-2.5 pr-4">Registro</th>
                  <th className="py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((usr) => (
                  <tr key={usr.id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-micapa-navy">{usr.name}</p>
                      <p className="text-xs text-slate-500">
                        {usr.email}
                        {usr.phone ? ` · ${usr.phone}` : ""}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        aria-label={`Rol de ${usr.name}`}
                        value={usr.role}
                        onChange={(e) =>
                          void handleRoleChange(usr.id, e.target.value as Role)
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <option value="LISTENER">Oyente</option>
                        <option value="EDITOR">Editor</option>
                        <option value="SUPER_ADMIN">Super Admin</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {formatShortDate(usr.createdAt)}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setResetUserId(usr.id);
                            setResetPasswordValue("");
                          }}
                          className="min-h-[36px] rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-micapa-navy hover:bg-slate-50"
                        >
                          Clave
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(usr.id)}
                          className="min-h-[36px] rounded-lg border border-red-200 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
