import { DEFAULT_STATION_CONFIG } from "@micapa/shared";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-micapa-navy px-6 py-16 text-white">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl">
        <span className="inline-block rounded-full bg-micapa-amber/20 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-micapa-amber">
          En Construcción — Fase 1
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">
          {DEFAULT_STATION_CONFIG.stationName}
        </h1>
        <p className="mt-2 text-base text-slate-300">
          {DEFAULT_STATION_CONFIG.slogan}
        </p>
        <p className="mt-6 text-sm text-slate-400">
          {DEFAULT_STATION_CONFIG.address} · {DEFAULT_STATION_CONFIG.phone}
        </p>
      </div>
    </main>
  );
}
