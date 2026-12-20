// Serves the mobile app's web export (`expo export --platform web`) and proxies /api and /healthz to the API,
// so the Expo app can be exercised in a phone-sized browser against the real REST API without a device.
// Development aid only — not a deployment target. The Origin header is dropped on proxied requests so the
// API's CSRF origin check treats them like native app requests (which send no Origin).
//
// Usage: node scripts/mobile-web-preview.mjs [exportDir]   (env: PORT=8090, API_URL=http://localhost:4000)
import { createServer, request } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';

const ROOT = resolve(process.argv[2] ?? 'apps/mobile/dist');
const PORT = Number(process.env.PORT ?? 8090);
const API = new URL(process.env.API_URL ?? 'http://localhost:4000');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};
if (!existsSync(join(ROOT, 'index.html'))) {
  console.error(`No index.html in ${ROOT}. Run: pnpm --filter @tenderdekho/mobile exec expo export --platform web`);
  process.exit(1);
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname.startsWith('/api/') || url.pathname === '/healthz') {
    const headers = { ...req.headers, host: API.host };
    delete headers.origin;
    const up = request({ hostname: API.hostname, port: API.port, path: req.url, method: req.method, headers }, (r) => {
      res.writeHead(r.statusCode ?? 502, r.headers);
      r.pipe(res);
    });
    up.on('error', () => { res.writeHead(502, { 'content-type': 'application/json' }); res.end('{"error":"api_unreachable"}'); });
    req.pipe(up);
    return;
  }
  let file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
  if (!file.startsWith(ROOT) || !existsSync(file) || statSync(file).isDirectory()) file = join(ROOT, 'index.html'); // SPA fallback
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`Mobile web preview on http://localhost:${PORT} (serving ${ROOT}, API ${API.origin})`));
