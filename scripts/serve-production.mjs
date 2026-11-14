/**
 * Local production-mode server.
 *
 * Serves the built SPA and reverse-proxies the two prefixes the frontend uses:
 *   /hcgi/platform/* -> PocketBase :8090
 *   /hcgi/api/*      -> Express API :3001
 *
 * This mirrors the Caddy deployment without requiring Docker or TLS.
 * Usage: node scripts/serve-production.mjs
 */
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '../dist/apps/web');
const PORT = Number(process.env.PORT || 4000);
const HOST = process.env.HOST || '127.0.0.1';
const PB = process.env.POCKETBASE_URL || 'http://127.0.0.1:8090';
const API = process.env.API_SERVER_URL || 'http://127.0.0.1:3001';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

const sendFile = (res, filePath, cacheControl = 'no-cache') => {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
  });
  createReadStream(filePath).pipe(res);
};

const proxy = (req, res, target, stripPrefix) => {
  const incoming = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const targetUrl = new URL(target);
  const upstreamPath = incoming.pathname.startsWith(stripPrefix)
    ? incoming.pathname.slice(stripPrefix.length) || '/'
    : incoming.pathname;
  const upstream = http.request(
    {
      hostname: targetUrl.hostname,
      port: targetUrl.port || 80,
      method: req.method,
      path: `${upstreamPath}${incoming.search}`,
      headers: {
        ...req.headers,
        host: targetUrl.host,
        'x-forwarded-host': req.headers.host || '',
        'x-forwarded-proto': 'http',
      },
    },
    (upstreamRes) => {
      res.writeHead(upstreamRes.statusCode || 502, upstreamRes.headers);
      upstreamRes.pipe(res);
    }
  );

  upstream.on('error', (error) => {
    console.error(`Proxy error for ${req.url}:`, error.message);
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    }
    res.end(JSON.stringify({ error: 'Upstream service unavailable' }));
  });

  req.pipe(upstream);
};

const server = http.createServer((req, res) => {
  try {
    if (req.url.startsWith('/hcgi/platform/')) {
      proxy(req, res, PB, '/hcgi/platform');
      return;
    }
    if (req.url.startsWith('/hcgi/api/')) {
      proxy(req, res, API, '/hcgi/api');
      return;
    }

    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
    let filePath = path.join(WEB_ROOT, safePath);

    if (pathname === '/' || !existsSync(filePath) || statSync(filePath).isDirectory()) {
      filePath = path.join(WEB_ROOT, 'index.html');
    }

    if (!filePath.startsWith(WEB_ROOT) || !existsSync(filePath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const cache =
      pathname.startsWith('/assets/') || /\.[a-f0-9]{8,}\.(js|css|woff2?|png|svg)$/i.test(pathname)
        ? 'public, max-age=31536000, immutable'
        : 'no-cache';
    sendFile(res, filePath, cache);
  } catch (error) {
    console.error('Production server error:', error);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal server error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`SyllaTrack production preview listening on http://${HOST}:${PORT}`);
  console.log(`  web: ${WEB_ROOT}`);
  console.log(`  PocketBase: ${PB}`);
  console.log(`  API: ${API}`);
});
