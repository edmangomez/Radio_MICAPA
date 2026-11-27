#!/bin/sh
set -e

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  echo "Aplicando migraciones pendientes de Prisma..."
  prisma migrate deploy --schema=/app/apps/web-admin/prisma/schema.prisma
fi

echo "Iniciando servidor Next.js (Radio MICAPA)..."
exec node /app/apps/web-admin/server.js
