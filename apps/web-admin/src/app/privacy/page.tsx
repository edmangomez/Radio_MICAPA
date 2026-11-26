import Link from "next/link";

export const metadata = {
  title: "Política de Privacidad | Radio MICAPA",
  description: "Política de privacidad de Radio del Camino MICAPA para aplicaciones móviles y sitio web."
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-micapa-cream px-6 py-12 text-micapa-navy">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center text-sm font-semibold text-micapa-blue hover:underline"
        >
          Volver a Radio del Camino
        </Link>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-micapa-navy">
          Política de Privacidad
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Ministerio el Camino de la Palabra (MICAPA) · Última actualización: noviembre de 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="text-lg font-bold text-micapa-navy">
              1. Acceso libre sin registro obligatorio
            </h2>
            <p className="mt-2">
              Puedes escuchar la transmisión en vivo de Radio del Camino, consultar eventos y actividades de la iglesia y leer o escuchar los mensajes del pastor sin crear una cuenta ni iniciar sesión.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-micapa-navy">
              2. Datos que recopilamos
            </h2>
            <ul className="mt-2 list-disc space-y-2 pl-5">
              <li>
                <strong>Registro opcional de oyentes:</strong> si decides crear una cuenta voluntariamente, almacenamos tu nombre, correo electrónico, teléfono opcional y tu contraseña cifrada mediante hash seguro.
              </li>
              <li>
                <strong>Notificaciones Push y métricas técnicas:</strong> la aplicación registra un identificador de notificación del dispositivo (Expo Push Token) y la plataforma (iOS o Android) para enviar avisos de la iglesia y contar dispositivos activos de forma agregada.
              </li>
              <li>
                <strong>Métricas de anuncios:</strong> registramos conteos anónimos de impresiones y clics en los anuncios patrocinados mostrados dentro de la aplicación.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-micapa-navy">
              3. Uso y resguardo de la información
            </h2>
            <p className="mt-2">
              MICAPA no vende, alquila ni comparte datos personales con terceros con fines comerciales. La información se utiliza exclusivamente para operar la radio en línea, entregar mensajes pastorales, notificar eventos de la congregación y administrar la plataforma.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-micapa-navy">
              4. Eliminación de cuenta y derechos del usuario
            </h2>
            <p className="mt-2">
              Si creaste una cuenta de oyente, puedes eliminarla de forma inmediata y permanente en cualquier momento desde la pestaña <strong>Perfil</strong> dentro de la aplicación móvil (opción &quot;Eliminar mi cuenta&quot;) o desde la página web{" "}
              <Link href="/delete-account" className="font-semibold text-micapa-blue underline">
                /delete-account
              </Link>
              . Al eliminar tu cuenta, tus datos personales se borran y tu dispositivo queda desvinculado de cualquier perfil.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-micapa-navy">
              5. Contacto
            </h2>
            <p className="mt-2">
              Ministerio el Camino de la Palabra (MICAPA), Comayagua, Honduras. Teléfono: +504 2772-0872.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
