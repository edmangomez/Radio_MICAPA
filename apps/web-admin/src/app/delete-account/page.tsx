import Link from "next/link";
import { DeleteAccountForm } from "@/components/public/DeleteAccountForm";

export const metadata = {
  title: "Eliminar Cuenta | Radio MICAPA",
  description: "Solicitud directa para eliminar permanentemente tu cuenta de oyente en Radio MICAPA."
};

export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-micapa-cream px-6 py-12 text-micapa-navy">
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center text-sm font-semibold text-micapa-blue hover:underline"
        >
          Volver a Radio del Camino
        </Link>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-micapa-navy">
          Eliminar mi cuenta de Radio MICAPA
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Al confirmar tus credenciales, eliminaremos tu registro de usuario (nombre, correo, teléfono y credenciales). El token push del dispositivo quedará desvinculado de tu identidad.
        </p>

        <DeleteAccountForm />
      </div>
    </main>
  );
}
