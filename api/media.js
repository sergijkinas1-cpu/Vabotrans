// Віддає завантажені в адмінці фото (/media/…) з довгим кешем.
import { media } from '../lib/store.js';
export default {
  async fetch(req) {
    const name = new URL(req.url).searchParams.get('name') || '';
    const f = await media.get(name);
    if (!f) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=60' } });
    return new Response(f.stream, { headers: { 'Content-Type': f.type || 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox" } });
  }
};
