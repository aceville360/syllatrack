#!/usr/bin/env bash
# Starts PocketBase, the Express API and the Vite dev server with the local
# reverse-proxy paths the web app expects. Ctrl-C stops all three.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PB_BIN="${PB_BIN:-$ROOT/.tools/pocketbase}"
PB_APP_DIR="$ROOT/apps/pocketbase"

export PB_SUPERUSER_EMAIL="${PB_SUPERUSER_EMAIL:-admin@syllatrack.local}"
export PB_SUPERUSER_PASSWORD="${PB_SUPERUSER_PASSWORD:-AdminPass123!}"
export PB_ENCRYPTION_KEY="${PB_ENCRYPTION_KEY:-local-dev-encryption-key}"

# Auth emails (password resets, one-time codes) go to the local SMTP sink below.
export APP_URL="${APP_URL:-http://127.0.0.1:3000}"
export APP_NAME="${APP_NAME:-SyllaTrack}"
export SMTP_HOST="${SMTP_HOST:-127.0.0.1}"
export SMTP_PORT="${SMTP_PORT:-1025}"
export SMTP_TLS="${SMTP_TLS:-0}"
export SMTP_FROM_ADDRESS="${SMTP_FROM_ADDRESS:-no-reply@syllatrack.local}"
export SMTP_FROM_NAME="${SMTP_FROM_NAME:-SyllaTrack}"

if [[ ! -x "$PB_BIN" ]]; then
  echo "PocketBase binary not found at $PB_BIN"
  echo "Set PB_BIN=/path/to/pocketbase or see README.md for the download command."
  exit 1
fi

echo "Starting local mail sink on 127.0.0.1:${SMTP_PORT} ..."
node "$ROOT/scripts/dev-mailbox.mjs" \
  --port "$SMTP_PORT" \
  --dir "$ROOT/.dev-mailbox" \
  > "$ROOT/.dev-mailbox.log" 2>&1 &
MAILBOX_PID=$!

echo "Applying PocketBase migrations..."
(
  cd "$PB_APP_DIR"
  "$PB_BIN" migrate up \
    --dir=./pb_data \
    --migrationsDir=./pb_migrations \
    --hooksDir=./pb_hooks \
    --encryptionEnv=PB_ENCRYPTION_KEY
)

echo "Starting PocketBase on http://127.0.0.1:8090 ..."
(
  cd "$PB_APP_DIR"
  "$PB_BIN" serve \
    --http=127.0.0.1:8090 \
    --dir=./pb_data \
    --migrationsDir=./pb_migrations \
    --hooksDir=./pb_hooks \
    --hooksWatch=false \
    --encryptionEnv=PB_ENCRYPTION_KEY \
    > "$ROOT/.dev-pocketbase.log" 2>&1
) &
PB_PID=$!

cleanup() {
  kill "$PB_PID" "$MAILBOX_PID" 2>/dev/null || true
}
trap cleanup EXIT

for _ in $(seq 1 60); do
  if curl -sf http://127.0.0.1:8090/api/health >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

if ! curl -sf http://127.0.0.1:8090/api/health >/dev/null 2>&1; then
  echo "PocketBase did not become healthy. See $ROOT/.dev-pocketbase.log"
  exit 1
fi

echo "Starting web (http://127.0.0.1:3000) and API (http://127.0.0.1:3001) ..."
cd "$ROOT"
npx concurrently --kill-others --raw \
  "npm run dev --prefix apps/web" \
  "npm run dev --prefix apps/api"
