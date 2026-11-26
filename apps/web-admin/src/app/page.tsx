import Link from "next/link";
import { buildAdActionUrl, DEFAULT_STATION_CONFIG } from "@micapa/shared";
import { WebRadioPlayer } from "@/components/public/WebRadioPlayer";
import { formatShortDate } from "@/lib/admin-client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function loadPublicHomeData() {
  try {
    const [station, events, messages] = await Promise.all([
      prisma.stationSettings.findUnique({
        where: { id: DEFAULT_STATION_CONFIG.id }
      }),
      prisma.event.findMany({
        where: { isPublished: true },
        orderBy: [{ eventDate: "asc" }, { createdAt: "desc" }],
        take: 3
      }),
      prisma.pastorMessage.findMany({
        where: { isPublished: true },
        orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
        take: 3
      })
    ]);

    return {
      station: station ?? DEFAULT_STATION_CONFIG,
      events,
      messages
    };
  } catch {
    return {
      station: DEFAULT_STATION_CONFIG,
      events: [],
      messages: []
    };
  }
}

export default async function HomePage() {
  const { station, events, messages } = await loadPublicHomeData();
  const whatsappLink = station.whatsapp
    ? buildAdActionUrl("WHATSAPP", station.whatsapp, "Hola, me comunico desde Radio MICAPA")
    : null;
  const phoneLink = station.phone ? buildAdActionUrl("PHONE", station.phone) : null;

  return (
    <div className="min-h-screen bg-micapa-cream text-micapa-navy">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <Link
            href="/"
            className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-micapa-blue rounded-md"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-micapa-navy text-sm font-bold text-micapa-amber">
              M
            </span>
            <div>
              <span className="block text-base font-bold leading-tight text-micapa-navy">
                Radio del Camino
              </span>
              <span className="block text-xs text-slate-600">
                Ministerio el Camino de la Palabra
              </span>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-2 sm:gap-4" aria-label="Navegación principal">
            <a
              href="#escuchar"
              className="inline-flex min-h-[44px] items-center px-3 text-sm font-medium text-slate-700 hover:text-micapa-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-micapa-blue rounded-md"
            >
              Escuchar
            </a>
            <a
              href="#agenda"
              className="inline-flex min-h-[44px] items-center px-3 text-sm font-medium text-slate-700 hover:text-micapa-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-micapa-blue rounded-md"
            >
              Agenda
            </a>
            <a
              href="#mensajes"
              className="inline-flex min-h-[44px] items-center px-3 text-sm font-medium text-slate-700 hover:text-micapa-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-micapa-blue rounded-md"
            >
              Mensajes
            </a>
            <Link
              href="/privacy"
              className="inline-flex min-h-[44px] items-center px-3 text-sm font-medium text-slate-700 hover:text-micapa-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-micapa-blue rounded-md"
            >
              Privacidad
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-micapa-navy hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-micapa-blue"
            >
              Panel Admin
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section id="escuchar" className="bg-micapa-navy py-14 text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                {station.stationName.replace("—", "|")}
              </h1>
              <p className="mt-3 text-lg text-slate-200">{station.slogan}</p>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                Transmisión cristiana las 24 horas desde {station.address || "Comayagua, Honduras"}.
                Música de adoración, palabra pastoral y actividades de nuestra congregación.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                {whatsappLink ? (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center rounded-xl bg-micapa-blue px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-micapa-amber"
                  >
                    Escribir por WhatsApp
                  </a>
                ) : null}
                {phoneLink ? (
                  <a
                    href={phoneLink}
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-white/25 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-micapa-amber"
                  >
                    Llamar: {station.phone}
                  </a>
                ) : null}
              </div>

              <p className="mt-6 text-xs text-slate-400">
                Aplicación móvil para iOS y Android: próximamente disponible en App Store y Google Play.
              </p>
            </div>

            <div className="lg:col-span-6">
              <WebRadioPlayer
                stationName={station.stationName}
                slogan={station.slogan}
                streamUrl={station.streamUrl}
                nowPlayingUrl={station.nowPlayingUrl}
                showListenerCount={station.showListenerCount}
              />
            </div>
          </div>
        </section>

        <section id="agenda" className="mx-auto max-w-6xl px-6 py-14">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-2xl font-bold text-micapa-navy">
                Eventos, Actividades y Avisos
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Agenda actual de la iglesia y convocatorias publicadas desde el panel.
              </p>
            </div>
          </div>

          {events.length === 0 ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
              Aún no hay eventos publicados en este momento. Cuando un administrador publique una actividad o aviso, aparecerá aquí automáticamente.
            </div>
          ) : (
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {events.map((evt) => (
                <article
                  key={evt.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
                >
                  {evt.imageUrl ? (
                    <img
                      src={evt.imageUrl}
                      alt={evt.title}
                      className="h-44 w-full object-cover"
                    />
                  ) : null}
                  <div className="flex flex-1 flex-col p-5">
                    <span className="text-xs font-semibold uppercase tracking-wide text-micapa-blue">
                      {evt.type === "WEEKLY_ACTIVITY"
                        ? evt.dayOfWeek || "Actividad semanal"
                        : evt.type === "NOTICE"
                          ? "Aviso"
                          : "Evento"}
                    </span>
                    <h3 className="mt-1 text-lg font-bold text-micapa-navy">
                      {evt.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm text-slate-700 line-clamp-3">
                      {evt.description}
                    </p>
                    <p className="mt-4 text-xs text-slate-500">
                      {evt.eventDate ? formatShortDate(evt.eventDate) : evt.dayOfWeek || "Horario regular"}
                      {evt.location ? ` · ${evt.location}` : ""}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section id="mensajes" className="border-t border-slate-200 bg-white py-14">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-2xl font-bold text-micapa-navy">
              Mensajes del Pastor
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Devocionales, prédicas y reflexiones bíblicas recientes.
            </p>

            {messages.length === 0 ? (
              <div className="mt-6 rounded-xl border border-slate-200 bg-micapa-cream p-6 text-sm text-slate-600">
                Todavía no hay mensajes pastorales publicados. Se mostrarán aquí en cuanto se agreguen desde el panel administrativo.
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                {messages.map((msg) => (
                  <article
                    key={msg.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-micapa-cream p-5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-micapa-blue">
                        {msg.category} · {formatShortDate(msg.publishedAt)}
                      </span>
                      <h3 className="mt-1 text-lg font-bold text-micapa-navy">
                        {msg.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-700 line-clamp-2">
                        {msg.body}
                      </p>
                    </div>
                    <div className="shrink-0 text-xs font-medium text-slate-600">
                      {msg.audioUrl ? "Audio disponible" : msg.videoUrl ? "Video disponible" : "Lectura"}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-micapa-navy py-10 text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold text-white">
              MICAPA: Ministerio el Camino de la Palabra
            </p>
            <p className="mt-1 text-sm text-slate-400">
              {station.address || "Comayagua, Honduras"} · {station.phone || "+504 2772-0872"}
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href="/privacy" className="hover:text-white underline-offset-4 hover:underline">
              Política de Privacidad
            </Link>
            <Link href="/delete-account" className="hover:text-white underline-offset-4 hover:underline">
              Eliminar Cuenta
            </Link>
            <Link href="/admin/login" className="hover:text-white underline-offset-4 hover:underline">
              Acceso Administrativo
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
