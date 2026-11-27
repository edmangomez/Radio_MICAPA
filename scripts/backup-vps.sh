#!/usr/bin/env bash
set -euo pipefail

BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/micapa-radio}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
POSTGRES_CONTAINER="${POSTGRES_CONTAINER:-micapa-postgres}"
POSTGRES_USER="${POSTGRES_USER:-micapa}"
POSTGRES_DB="${POSTGRES_DB:-micapa_radio}"
UPLOADS_VOLUME="${UPLOADS_VOLUME:-app_radio_micapa_uploads_data}"

TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "${BACKUP_ROOT}"

DB_BACKUP_FILE="${BACKUP_ROOT}/db-${TIMESTAMP}.sql.gz"
UPLOADS_BACKUP_FILE="${BACKUP_ROOT}/uploads-${TIMESTAMP}.tar.gz"

echo "Respaldando base de datos PostgreSQL (${POSTGRES_DB})..."
docker exec "${POSTGRES_CONTAINER}" pg_dump -U "${POSTGRES_USER}" "${POSTGRES_DB}" | gzip > "${DB_BACKUP_FILE}"

if docker volume inspect "${UPLOADS_VOLUME}" >/dev/null 2>&1; then
  echo "Respaldando volumen multimedia (${UPLOADS_VOLUME})..."
  docker run --rm \
    -v "${UPLOADS_VOLUME}:/source:ro" \
    -v "${BACKUP_ROOT}:/backup" \
    alpine:3.21 \
    tar czf "/backup/uploads-${TIMESTAMP}.tar.gz" -C /source .
else
  echo "Aviso: no se encontró el volumen ${UPLOADS_VOLUME}; ajusta UPLOADS_VOLUME si tu carpeta del proyecto tiene otro nombre."
fi

echo "Eliminando respaldos con más de ${RETENTION_DAYS} días..."
find "${BACKUP_ROOT}" -type f -name "*.gz" -mtime +"${RETENTION_DAYS}" -delete

echo "Respaldo completado: ${DB_BACKUP_FILE}"
