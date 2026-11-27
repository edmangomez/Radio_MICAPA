# Radio MICAPA — Ecosistema Completo

Ecosistema multiplataforma para **MICAPA (Ministerio el Camino de la Palabra / Radio del Camino)**, compuesto por:

- `packages/shared` (`@micapa/shared`): esquemas Zod, parser normalizador para AzuraCast (`hoststream.micapa.net`), helpers de publicidad y constantes de identidad visual.
- `apps/web-admin`: API REST (`/api/v1/*`), web pública (`/`, `/privacy`, `/delete-account`) y Panel Administrativo (`/admin/*`) con Next.js App Router, Tailwind CSS, Prisma 6 y PostgreSQL 16.
- `apps/mobile`: App nativa iOS y Android con React Native + Expo SDK 52, `react-native-track-player`, publicidad rotativa con tracking real, notificaciones Push (`expo-notifications`) y Apartado Administrativo Móvil Ágil.
- `apps/ios-xtool`: Cliente iOS nativo en SwiftUI compilado y firmado directamente con `xtool` desde WSL/Ubuntu para instalación por USB en iPhone (`bundleID: net.micapa.radio`).

## Identidad Visual

- **Navy**: `#0B1426`
- **Azul Ministerial**: `#0055A4`
- **Ámbar**: `#F59E0B`
- **Fondo Cálido**: `#FDFBF7`
- **Superficie**: `#FFFFFF`

## Desarrollo Local (en una PC nueva)

```powershell
# 1. Preparar variables de entorno
Copy-Item .env.example .env
Copy-Item .env.example apps\web-admin\.env
Copy-Item apps\mobile\.env.example apps\mobile\.env

# 2. Instalar dependencias del monorepo
pnpm.cmd install

# 3. Iniciar PostgreSQL con Docker Compose
docker compose up -d postgres

# 4. Aplicar migraciones y seed inicial
pnpm.cmd --filter web-admin exec prisma migrate deploy
pnpm.cmd db:seed

# 5. Iniciar servidor web y panel admin (accesible en red local para el teléfono)
pnpm.cmd --filter web-admin exec next dev -H 0.0.0.0 -p 3000
```

Panel administrativo local: `http://localhost:3000/admin/login` (credenciales por defecto en `.env.example`: `admin@micapa.net` / `MicapaAdmin2026!`).

## Compilar e instalar App iOS Nativa (`apps/ios-xtool`)

Desde WSL/Ubuntu con `xtool` configurado:

```bash
rm -rf /tmp/radio-micapa-ios && cp -r /mnt/c/proyectos/app_radio_micapa/apps/ios-xtool /tmp/radio-micapa-ios
cd /tmp/radio-micapa-ios
xtool dev build --sign --ipa
USBMUXD_SOCKET_ADDRESS=<IP_HOST_WINDOWS>:27015 xtool install --usb /tmp/radio-micapa-ios/xtool/RadioMICAPA.ipa
```

## Verificación del Monorepo

```powershell
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd -r --workspace-concurrency=1 --if-present test
pnpm.cmd --filter web-admin build
```

## Producción y Tiendas

- Despliegue en VPS + Cloudflare Tunnel + backups diarios: [docs/DEPLOY_VPS.md](./docs/DEPLOY_VPS.md)
- Compilación `.aab` / `.ipa` con EAS Build desde Windows y checklist de tiendas: [docs/STORES_CHECKLIST.md](./docs/STORES_CHECKLIST.md)
