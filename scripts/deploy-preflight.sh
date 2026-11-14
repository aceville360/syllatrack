#!/usr/bin/env bash
# Run this on the target VPS after creating .env and pointing DNS at the host.
set -euo pipefail

if [[ ! -f .env ]]; then
  echo "Missing .env. Copy .env.example and fill the production values first." >&2
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is not installed on this host." >&2
  exit 1
fi

echo "== Validating compose configuration =="
docker compose config >/dev/null

echo "== Building images =="
docker compose build

echo "== Starting services =="
docker compose up -d

echo "== Waiting for PocketBase health =="
for i in $(seq 1 60); do
  if docker compose exec -T pocketbase wget -qO- http://127.0.0.1:8090/api/health >/dev/null 2>&1; then
    break
  fi
  sleep 2
  if [[ "$i" == "60" ]]; then
    echo "PocketBase did not become healthy. Run: docker compose logs --tail=200 pocketbase" >&2
    exit 1
  fi
done

APP_URL_VALUE=$(grep -E '^APP_URL=' .env | cut -d= -f2- | tr -d '"' | tr -d "'")
echo "== Checking public endpoints at ${APP_URL_VALUE} =="
curl -fsS "${APP_URL_VALUE}/hcgi/api/health"
echo
curl -fsS "${APP_URL_VALUE}/hcgi/platform/api/health"
echo

echo "== Container status =="
docker compose ps
echo
echo "Deployment preflight complete. Next: run scripts/bug-sweep.mjs against ${APP_URL_VALUE}/hcgi/api, then run the smoke test for director and teacher roles."
