#!/usr/bin/env bash
# Creates a PocketBase backup. Run from the host (cron/CI) with the stack up.
# Backups land in ./pb_data/backups; copy them off-box with restic/rclone/rsync.
set -euo pipefail

PB_URL="${PB_URL:-http://127.0.0.1:8090}"
: "${PB_SUPERUSER_EMAIL:?set PB_SUPERUSER_EMAIL}"
: "${PB_SUPERUSER_PASSWORD:?set PB_SUPERUSER_PASSWORD}"

TOKEN=$(curl -fsS -X POST "$PB_URL/api/collections/_superusers/auth-with-password" \
  -H 'Content-Type: application/json' \
  -d "{\"identity\":\"$PB_SUPERUSER_EMAIL\",\"password\":\"$PB_SUPERUSER_PASSWORD\"}" \
  | grep -o '"token":"[^"]*"' | head -n1 | cut -d'"' -f4)

if [[ -z "$TOKEN" ]]; then
  echo "Could not authenticate to PocketBase." >&2
  exit 1
fi

NAME="backup-$(date +%Y%m%d-%H%M%S)"
curl -fsS -X POST "$PB_URL/api/backups" \
  -H "Authorization: $TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"name\":\"$NAME\"}" >/dev/null

echo "Created PocketBase backup: $NAME"
echo "Stored in ./pb_data/backups/"
