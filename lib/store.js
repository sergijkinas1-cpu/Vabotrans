// Сховище з кількома драйверами. Обирається змінними середовища:
//  - BLOB_READ_WRITE_TOKEN (приватне сховище Vercel Blob) для даних і фото;
//  - інакше локальні файли в DATA_DIR (за замовчуванням ./.data) — для звичайного хостингу чи розробки.
import { promises as fs } from 'node:fs';
import path from 'node:path';

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), '.data');
const MEDIA_DIR = process.env.MEDIA_DIR || path.join(DATA_DIR, 'uploads');
const useBlob = !!process.env.BLOB_READ_WRITE_TOKEN;
let blobMod;
const blob = async () => (blobMod ||= await import('@vercel/blob'));
const safeKey = k => { if (!/^[\w./-]+$/.test(k) || k.includes('..')) throw new Error('bad key'); return k; };
// Тестові деплої (preview) працюють у своїй папці сховища і не чіпають живий сайт.
const NS = process.env.VERCEL_ENV === 'preview' ? 'preview/' : '';

/* ---------- JSON дані (приватні) ---------- */
export const data = {
  driver: useBlob ? 'blob' : 'fs',
  async get(key) {
    safeKey(key);
    if (useBlob) {
      const { get } = await blob();
      const r = await get(NS + key, { access: 'private', useCache: false }).catch(e => { if (/not.?found/i.test(e.message)) return null; throw e; });
      if (!r || r.statusCode !== 200) return null;
      return JSON.parse(await new Response(r.stream).text());
    }
    try { return JSON.parse(await fs.readFile(path.join(DATA_DIR, key), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
  },
  async put(key, value) {
    safeKey(key);
    const body = JSON.stringify(value);
    if (useBlob) {
      const { put } = await blob();
      await put(NS + key, body, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60 });
      return;
    }
    const f = path.join(DATA_DIR, key);
    await fs.mkdir(path.dirname(f), { recursive: true });
    await fs.writeFile(f + '.tmp', body); await fs.rename(f + '.tmp', f);
  },
  async del(key) {
    safeKey(key);
    if (useBlob) { const { del, head } = await blob(); const h = await head(NS + key).catch(() => null); if (h) await del(h.url); return; }
    await fs.rm(path.join(DATA_DIR, key), { force: true });
  }
};

/* ---------- Фото ----------
   Vercel Blob: лежать у тому ж приватному сховищі (media/…), а віддає їх /media/… через api/media.js
   з довгим кешем CDN. Локальні файли: MEDIA_DIR, віддаються як /uploads/…  */
export const media = {
  driver: useBlob ? 'blob' : 'fs',
  async put(name, bytes, type) {
    if (useBlob) {
      const { put } = await blob();
      const r = await put(NS + 'media/' + name, bytes, { access: 'private', addRandomSuffix: true, contentType: type, cacheControlMaxAge: 31536000 });
      return { url: '/' + r.pathname.slice(NS.length), size: bytes.length };
    }
    await fs.mkdir(MEDIA_DIR, { recursive: true });
    const n = Date.now().toString(36) + '-' + name;
    await fs.writeFile(path.join(MEDIA_DIR, n), bytes);
    return { url: '/uploads/' + n, size: bytes.length };
  },
  async list() {
    if (useBlob) {
      const { list } = await blob();
      const out = []; let cursor;
      do { const r = await list({ prefix: NS + 'media/', cursor, limit: 1000 }); out.push(...r.blobs); cursor = r.hasMore ? r.cursor : null; } while (cursor);
      return out.map(b => ({ url: '/' + b.pathname.slice(NS.length), size: b.size, at: new Date(b.uploadedAt).getTime() })).sort((a, b) => b.at - a.at);
    }
    try {
      const fsl = await fs.readdir(MEDIA_DIR);
      const out = await Promise.all(fsl.map(async f => { const s = await fs.stat(path.join(MEDIA_DIR, f)); return { url: '/uploads/' + f, size: s.size, at: s.mtimeMs }; }));
      return out.sort((a, b) => b.at - a.at);
    } catch { return []; }
  },
  async get(name) {
    if (!/^[\w.-]+$/.test(name)) return null;
    if (useBlob) {
      const { get } = await blob();
      const r = await get(NS + 'media/' + name, { access: 'private' }).catch(() => null);
      return r && r.statusCode === 200 ? { stream: r.stream, type: r.blob.contentType } : null;
    }
    try { return { stream: await fs.readFile(path.join(MEDIA_DIR, name)), type: 'image/' + (name.split('.').pop().replace('jpg', 'jpeg')) }; } catch { return null; }
  },
  async del(url) {
    const m = String(url).match(/^\/(media|uploads)\/([\w.-]+)$/);
    if (!m) throw new Error('bad name');
    if (useBlob) { const { del } = await blob(); await del(NS + 'media/' + m[2]); return; }
    await fs.rm(path.join(MEDIA_DIR, m[2]), { force: true });
  },
  dir: MEDIA_DIR
};
