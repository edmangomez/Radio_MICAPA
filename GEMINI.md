# GEMINI.md — Ecosistema Radio MICAPA

Proyecto integral para **MICAPA — Ministerio el Camino de la Palabra / Radio del Camino** (Comayagua, Honduras).

## Estructura del Monorepo

- `packages/shared` (`@micapa/shared`): tipos TypeScript, constantes de marca, esquemas Zod, parser de AzuraCast y helpers de publicidad/CTR compartidos entre backend y móvil.
- `apps/web-admin`: Next.js App Router + Tailwind CSS + Prisma 6 + PostgreSQL 16. Incluye:
  - Landing pública (`/`), `/privacy`, `/delete-account`.
  - API REST (`/api/v1/*`).
  - Panel web administrativo (`/admin/*`).
- `apps/mobile`: React Native + Expo SDK 52 + Expo Router + `react-native-track-player` (iOS y Android).
- `docs/`: guías de despliegue en VPS con Cloudflare Tunnel (`DEPLOY_VPS.md`) y checklist de tiendas (`STORES_CHECKLIST.md`).

## Identidad Visual MICAPA

| Uso | Hex | Token |
| :--- | :--- | :--- |
| Primario Oscuro (Navy) | `#0B1426` | `micapa.navy` |
| Azul Ministerial | `#0055A4` | `micapa.blue` |
| Acento Ámbar | `#F59E0B` | `micapa.amber` |
| Fondo Cálido | `#FDFBF7` | `micapa.cream` |
| Superficie Tarjeta | `#FFFFFF` | `white` |

## Endpoints AzuraCast (Radio en Vivo)

- Stream MP3 (192kbps): `https://hoststream.micapa.net/listen/radiomicapa/radio.mp3`
- Now Playing JSON: `https://hoststream.micapa.net/api/nowplaying/radiomicapa`
- **Nota de normalización**: muchas pistas llegan desde AzuraCast con `song.artist` vacío (`""`), prefijo `" - "` en `song.text` o tildes descompuestas (NFD). Siempre usar el parser de `@micapa/shared` para normalizar Unicode NFC, separar `artist - title` cuando corresponda y aplicar fallback al nombre de la estación.

## Reglas por Capa

- Backend y API: ver [`.agents/rules/backend.md`](./.agents/rules/backend.md)
- App Móvil (iOS / Android): ver [`.agents/rules/mobile.md`](./.agents/rules/mobile.md)

## Comandos Obligatorios de Verificación

Ejecutar al cerrar cada fase desde la raíz del monorepo:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm --filter web-admin build
```

## Convención de Commits

Usar formato `subsistema: descripción imperativa en inglés o español consistente`:
- Ejemplos: `chore: initialize phase 1 monorepo`, `api: add ad tracking and range media endpoint`, `mobile: configure track player background service`.
