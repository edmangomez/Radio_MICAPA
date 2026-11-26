# Reglas de Backend (`apps/web-admin` y `@micapa/shared`)

1. **Validación estricta con Zod**:
   - Todos los payloads de entrada (`POST`, `PUT`, `PATCH`) y query params relevantes en `/api/v1/**` deben validarse con esquemas compartidos de `@micapa/shared`.
   - Devolver `400 Bad Request` con mensajes claros ante errores de validación.

2. **Control de Acceso por Roles (RBAC)**:
   - Toda ruta bajo `/api/v1/admin/**` debe invocar `requireRole(...)` antes de operar.
   - `EDITOR` y `SUPER_ADMIN`: gestión de eventos, avisos, actividades semanales, mensajes del pastor, anuncios patrocinados, subida de archivos y envío de push.
   - Solo `SUPER_ADMIN`: estadísticas globales (`/admin/stats`), gestión de usuarios/roles (`/admin/users`) y configuración de la estación (`/admin/station`).
   - Nunca exponer `passwordHash` en ninguna respuesta JSON ni Server Component.

3. **Almacenamiento Multimedia (`StorageService`)**:
   - Prohibido leer o escribir archivos directamente con `fs` desde route handlers. Usar siempre la abstracción `StorageService` (`LocalDiskStorage` en v1).
   - Validar tipo MIME, extensión y tamaño antes de guardar: imágenes (`jpeg`, `png`, `webp`) ≤ 5 MB; audio (`mp3`, `m4a`, `mpeg`) ≤ 50 MB.
   - Generar claves seguras basadas en UUID y sanitizar rutas para evitar path traversal.
   - Servir multimedia mediante `GET /api/v1/media/[...key]` con soporte completo **HTTP `Range` (`206 Partial Content`, `Accept-Ranges: bytes`)** obligatorio para reproducción y adelantamiento de MP3 en iOS, además de `Cache-Control` adecuado para Cloudflare.

4. **Métricas e Integridad de Datos**:
   - Usar incrementos atómicos (`{ increment: 1 }`) en Prisma para `impressionsCount` y `clicksCount` de anuncios.
   - Filtrar anuncios públicos activos por `isActive: true` y ventana `[startsAt <= now <= endsAt]`.
   - Mantener `Device.userId` con `onDelete: SetNull` para preservar métricas anónimas cuando un oyente elimine su cuenta (`DELETE /api/v1/auth/me`).
