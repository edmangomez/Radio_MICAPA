# Radio MICAPA — Ecosistema Completo

Ecosistema multiplataforma para **MICAPA (Ministerio el Camino de la Palabra / Radio del Camino)**, compuesto por:

- `packages/shared` (`@micapa/shared`): esquemas Zod, parser normalizador para AzuraCast (`hoststream.micapa.net`), helpers de publicidad y constantes de identidad visual.
- `apps/web-admin`: API REST (`/api/v1/*`), web pública (`/`, `/privacy`, `/delete-account`) y Panel Administrativo (`/admin/*`) con Next.js App Router, Tailwind CSS, Prisma 6 y PostgreSQL 16.
- `apps/mobile`: App nativa iOS y Android con React Native + Expo SDK 52, `react-native-track-player`, publicidad rotativa con tracking real, notificaciones Push (`expo-notifications`) y Apartado Administrativo Móvil Ágil.

## Identidad Visual

- **Navy**: `#0B1426`
- **Azul Ministerial**: `#0055A4`
- **Ámbar**: `#F59E0B`
- **Fondo Cálido**: `#FDFBF7`
- **Superficie**: `#FFFFFF`

## Desarrollo Local

```powershell
# 1. Instalar dependencias
pnpm.cmd install

# 2. Iniciar PostgreSQL con Docker Compose
docker compose up -d postgres

# 3. Aplicar migraciones y seed inicial
pnpm.cmd --filter web-admin exec prisma migrate dev --name init
pnpm.cmd db:seed

# 4. Iniciar servidor web y panel admin
pnpm.cmd dev
```

Panel administrativo local: `http://localhost:3000/admin/login` (credenciales por defecto en `.env.example`: `admin@micapa.net` / `MicapaAdmin2026!`).

## Verificación del Monorepo

```powershell
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd test
pnpm.cmd --filter web-admin build
```

## Producción y Tiendas

- Despliegue en VPS + Cloudflare Tunnel + backups diarios: [docs/DEPLOY_VPS.md](./docs/DEPLOY_VPS.md)
- Compilación `.aab` / `.ipa` con EAS Build desde Windows y checklist de tiendas: [docs/STORES_CHECKLIST.md](./docs/STORES_CHECKLIST.md)
