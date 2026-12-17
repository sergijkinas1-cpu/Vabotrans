// Локальний сервер для розробки: ті самі функції й маршрути, що на Vercel. node dev/server.mjs
import http from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';

process.env.ALLOW_DEV_LOGIN ??= '1';
process.env.OWNER_EMAILS ??= 'owner@example.com';
const ROOT = process.cwd();
const PORT = +process.env.PORT || 3000;
const fn = async n => (await import(path.join(ROOT, 'api', n + '.js') + '?t=' + Date.now())).default;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.json': 'application/json' };

async function serveFile(res, file, headers = {}) {
  try {
    const st = await fs.stat(file);
    if (st.isDirectory()) return serveFile(res, path.join(file, 'index.html'), headers);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', ...headers });
    res.end(await fs.readFile(file)); return true;
  } catch { return false; }
}

http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://${req.headers.host}`);
  let p = decodeURIComponent(u.pathname);
  const chunks = []; for await (const c of req) chunks.push(c);
  const call = async (name, search = '') => {
    const h = new Headers(); for (const [k, v] of Object.entries(req.headers)) h.set(k, Array.isArray(v) ? v.join(', ') : v);
    const r = new Request(`http://${req.headers.host}/api/${name}${search}`, { method: req.method, headers: h, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
    const out = await (await fn(name)).fetch(r);
    const hd = {}; out.headers.forEach((v, k) => { hd[k] = v; });
    if (out.headers.getSetCookie) { const sc = out.headers.getSetCookie(); if (sc.length) hd['set-cookie'] = sc; }
    res.writeHead(out.status, hd); res.end(Buffer.from(await out.arrayBuffer()));
  };
  try {
    if (p.startsWith('/api/admin/')) return call('admin', '?a=' + p.split('/').pop() + (u.search ? '&' + u.search.slice(1) : ''));
    if (p === '/api/lead') return call('lead');
    if (p === '/sitemap.xml') return call('sitemap');
    if (p === '/robots.txt') return call('robots');
    if (p.startsWith('/media/')) return call('media', '?name=' + encodeURIComponent(p.slice(7)));
    if (p.startsWith('/uploads/')) { if (await serveFile(res, path.join(process.env.DATA_DIR || path.join(ROOT, '.data'), p))) return; }
    if (p !== '/' && !p.includes('..')) {
      if (p === '/admin') p = '/admin/index.html';
      if (await serveFile(res, path.join(ROOT, 'public', p))) return;
    }
    return call('page', '?path=' + encodeURIComponent(p));
  } catch (e) { console.error(e); res.writeHead(500); res.end(String(e.stack)); }
}).listen(PORT, () => console.log('http://localhost:' + PORT));
