# Despliegue en VPS con Docker Compose y Cloudflare Tunnel

Esta guía explica cómo desplegar el backend API, el panel web administrativo y PostgreSQL en tu VPS Linux sin abrir puertos 80/443 ni gestionar certificados TLS locales.

## 1. Requisitos Previos

- VPS Ubuntu/Debian con **Docker Engine** y **Docker Compose v2** (`docker compose version`).
- Dominio gestionado en **Cloudflare** (ejemplo: `micapa.net`, usando el subdominio `api.micapa.net` o `admin.micapa.net`).
- Git instalado en el VPS para clonar o actualizar el repositorio.

## 2. Configurar Cloudflare Zero Trust Tunnel

1. Ingresa al panel de **Cloudflare Zero Trust** -> **Networks** -> **Tunnels**.
2. Haz clic en **Create a tunnel**, elige **Cloudflared** y nómbralo `micapa-radio-vps`.
3. Copia el **Tunnel Token** (comienza por `eyJ...`) para colocarlo en `CLOUDFLARE_TUNNEL_TOKEN`.
4. En **Public Hostname**, agrega:
   - **Subdomain**: `api` (o `admin`)
   - **Domain**: `micapa.net`
   - **Service Type**: `HTTP`
   - **URL**: `web-admin:3000`
5. Guarda el hostname. Cloudflare se encargará del HTTPS automático hacia los usuarios y hacia las apps móviles.

## 3. Preparar Variables de Entorno en el VPS

```bash
git clone <TU_REPOSITORIO> /opt/micapa-radio
cd /opt/micapa-radio
cp .env.example .env
```

Genera secretos seguros antes de editar `.env`:

```bash
openssl rand -hex 32   # Usar para JWT_SECRET
openssl rand -hex 20   # Usar para POSTGRES_PASSWORD
```

Edita `.env` con valores reales de producción:

```env
POSTGRES_USER=micapa
POSTGRES_PASSWORD=TU_PASSWORD_SEGURO
POSTGRES_DB=micapa_radio
DATABASE_URL=postgresql://micapa:TU_PASSWORD_SEGURO@postgres:5432/micapa_radio?schema=public

JWT_SECRET=TU_SECRETO_HEX_DE_64_CARACTERES
UPLOAD_DIR=/app/uploads
NEXT_PUBLIC_APP_URL=https://api.micapa.net

SEED_ADMIN_EMAIL=admin@micapa.net
SEED_ADMIN_PASSWORD=CAMBIA_ESTA_CONTRASENA
SEED_ADMIN_NAME=Administrador MICAPA

CLOUDFLARE_TUNNEL_TOKEN=TU_TOKEN_DE_CLOUDFLARE
```

## 4. Levantar Contenedores y Ejecutar Migraciones + Seed

El perfil `prod` inicia `postgres`, `web-admin` (que ejecuta automáticamente `prisma migrate deploy` al arrancar) y `cloudflared`:

```bash
docker compose --profile prod up -d --build
```

Verifica los logs del contenedor web:

```bash
docker compose logs -f web-admin
```

Para crear el usuario `SUPER_ADMIN` inicial y `StationSettings` por primera vez:

```bash
docker compose exec web-admin sh -c "npx prisma db seed"
```

*(Si prefieres crearlo o cambiar contraseñas después, inicia sesión en `/admin/login` con el usuario inicial y cámbiala desde `/admin/users`.)*

## 5. Verificación Post-Despliegue

Comprueba cada ruta desde tu navegador o con `curl`:

- `https://api.micapa.net/api/v1/health` -> debe responder `200 OK` con `"database":"ok"`.
- `https://api.micapa.net/` -> landing de Radio MICAPA con reproductor en vivo.
- `https://api.micapa.net/privacy` -> Política de Privacidad pública.
- `https://api.micapa.net/delete-account` -> Formulario público de eliminación de cuenta.
- `https://api.micapa.net/admin/login` -> Acceso al panel administrativo.

## 6. Respaldo Diario Automático (PostgreSQL + Uploads)

Copia y da permisos de ejecución al script de respaldo incluido en el repositorio:

```bash
chmod +x /opt/micapa-radio/scripts/backup-vps.sh
```

Verifica el nombre exacto del volumen de uploads (`docker volume ls | grep uploads_data`) y programa un cron diario a las 3:00 AM (`crontab -e`):

```cron
0 3 * * * UPLOADS_VOLUME=micapa-radio_uploads_data /opt/micapa-radio/scripts/backup-vps.sh >> /var/log/micapa-backup.log 2>&1
```

### Restaurar un respaldo de base de datos

```bash
gunzip -c /var/backups/micapa-radio/db-YYYYMMDD-HHMMSS.sql.gz | docker exec -i micapa-postgres psql -U micapa -d micapa_radio
```

## 7. Escalamiento Futuro a Cloudflare R2 / S3

Todo el manejo de archivos multimedia en `apps/web-admin` está encapsulado detrás de la interfaz `StorageService` en `apps/web-admin/src/lib/storage.ts`. Cuando el volumen de audios MP3 o imágenes crezca, solo debes implementar `R2StorageService` cumpliendo esa misma interfaz y actualizar `getStorageService()` sin modificar los endpoints REST ni las aplicaciones móviles.
