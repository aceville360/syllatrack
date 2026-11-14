# Local production-mode deployment

Docker and Caddy are not available in this workspace, so the production build is
served by a small Node reverse proxy that mirrors the Caddy routing:

- static SPA from `dist/apps/web`
- `/hcgi/platform/*` → PocketBase `127.0.0.1:8090`
- `/hcgi/api/*` → Express API `127.0.0.1:3001`

## Run

```bash
npm run build --prefix apps/web
node scripts/serve-production.mjs
```

Open <http://127.0.0.1:4000>.

Environment overrides:

```bash
PORT=4000 HOST=127.0.0.1 POCKETBASE_URL=http://127.0.0.1:8090 \
  API_SERVER_URL=http://127.0.0.1:3001 node scripts/serve-production.mjs
```

The preview server handles SPA history fallback, long-lived cache headers for
built assets, and streaming responses (including AI SSE and PocketBase realtime).

## Real server deployment

The Docker/Caddy files remain the target for a VPS:

```bash
cp .env.example .env
# fill DOMAIN, APP_URL, PB_SUPERUSER_*, PB_ENCRYPTION_KEY, SMTP_*, OPENAI_*
docker compose up -d --build
```

This workspace has no Docker daemon, so the container build/first boot still
needs to be exercised on the target host.
