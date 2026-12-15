// API адмінки. Без входу все, крім config/login, відповідає 401.
import { currentAdmin, sameOrigin, sessionCookie, clearCookie, verifyGoogle, isAdmin, owners, devLogin } from '../lib/auth.js';
import { getPublished, getDraft, saveDraft, dropDraft, publish, history, getVersion, admins, setAdmins } from '../lib/content.js';
import { media } from '../lib/store.js';
import { CACHE_TAG } from '../lib/site.js';

const H = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff' };
const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { ...H, ...extra } });
const err = (msg, status = 400) => json({ error: msg }, status);
const MAX_BODY = 4 * 1024 * 1024;

async function body(req) {
  const t = await req.text();
  if (t.length > MAX_BODY) throw Object.assign(new Error('Завеликий запит'), { status: 413 });
  try { return JSON.parse(t || '{}'); } catch { throw Object.assign(new Error('Некоректні дані'), { status: 400 }); }
}
async function purge() {
  if (!process.env.VERCEL) return;
  try { const { dangerouslyDeleteByTag } = await import('@vercel/functions'); await dangerouslyDeleteByTag(CACHE_TAG, { revalidationDeadlineSeconds: 0 }); }
  catch (e) { console.error('cache purge failed', e); }
}
const fmtDate = t => new Date(t).toLocaleString('uk-UA', { timeZone: 'Europe/Kyiv', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,}$/i;

function imageType(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

export default {
  async fetch(req) {
    const url = new URL(req.url);
    const a = url.searchParams.get('a') || url.pathname.split('/').pop();
    const m = req.method;
    try {
      if (m !== 'GET' && m !== 'HEAD' && !sameOrigin(req)) return err('Заборонено', 403);

      /* ----- без входу ----- */
      if (a === 'config' && m === 'GET') return json({ clientId: process.env.GOOGLE_CLIENT_ID || '', dev: devLogin() });
      if (a === 'login' && m === 'POST') {
        const b = await body(req);
        let email;
        if (b.dev) { if (!devLogin()) return err('Заборонено', 403); email = String(b.email || '').toLowerCase(); }
        else { try { email = await verifyGoogle(b.credential); } catch (e) { console.warn('login rejected', e.message); return err('Не вдалося перевірити вхід Google', 401); } }
        if (!(await isAdmin(email))) return err(`Пошта ${email} не має доступу до адмінки`, 403);
        return json({ email }, 200, { 'Set-Cookie': sessionCookie(email) });
      }
      if (a === 'logout' && m === 'POST') return json({ ok: true }, 200, { 'Set-Cookie': clearCookie() });

      /* ----- далі лише для адмінів ----- */
      const me = await currentAdmin(req);
      if (a === 'me') return json({ email: me, owner: !!me && owners().includes(me) });
      if (!me) return err('Потрібно увійти', 401);

      if (a === 'state' && m === 'GET') {
        const [pub, draft, hist] = await Promise.all([getPublished(), getDraft(), history()]);
        return json({ published: { doc: pub.doc, at: pub.at, by: pub.by }, draft, history: hist, me, owner: owners().includes(me) });
      }
      if (a === 'draft') {
        if (m === 'PUT') { const b = await body(req); const d = await saveDraft(b.doc, me, b.base); return json({ at: d.at }); }
        if (m === 'DELETE') { await dropDraft(); return json({ ok: true }); }
      }
      if (a === 'publish' && m === 'POST') {
        const b = await body(req);
        const e = await publish(b.doc, me, b.note);
        await purge();
        const pub = await getPublished();
        return json({ entry: e, published: { doc: pub.doc, at: pub.at, by: pub.by }, history: await history() });
      }
      if (a === 'version' && m === 'GET') {
        const v = await getVersion(url.searchParams.get('id'));
        return v ? json(v) : err('Версію не знайдено', 404);
      }
      if (a === 'rollback' && m === 'POST') {
        const b = await body(req);
        const v = await getVersion(b.id);
        if (!v) return err('Версію не знайдено', 404);
        const e = await publish(v.doc, me, `Повернуто версію від ${fmtDate(v.at)}`);
        await purge();
        const pub = await getPublished();
        return json({ entry: e, published: { doc: pub.doc, at: pub.at, by: pub.by }, history: await history() });
      }

      if (a === 'media') {
        if (m === 'GET') return json({ items: await media.list() });
        if (m === 'DELETE') { const b = await body(req); await media.del(String(b.url || '')); return json({ ok: true }); }
      }
      if (a === 'upload' && m === 'POST') {
        const buf = Buffer.from(await req.arrayBuffer());
        if (!buf.length || buf.length > MAX_BODY) return err('Файл завеликий (максимум 4 МБ після стиснення)', 413);
        const type = imageType(buf);
        if (!type) return err('Це не схоже на фото (JPG, PNG або WebP)', 415);
        const base = String(url.searchParams.get('name') || 'photo').toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'photo';
        const r = await media.put(base + '.' + type.split('/')[1].replace('jpeg', 'jpg'), buf, type);
        return json(r);
      }

      if (a === 'admins') {
        const list = await admins();
        if (m === 'GET') return json({ owners: owners(), admins: list });
        const b = await body(req);
        const email = String(b.email || '').trim().toLowerCase();
        if (!EMAIL.test(email)) return err('Перевірте адресу пошти');
        if (m === 'POST') {
          if (owners().includes(email) || list.some(x => x.email === email)) return json({ owners: owners(), admins: list });
          const next = [...list, { email, by: me, at: Date.now() }].slice(0, 50);
          await setAdmins(next); return json({ owners: owners(), admins: next });
        }
        if (m === 'DELETE') {
          if (owners().includes(email)) return err('Власника не можна видалити');
          const next = list.filter(x => x.email !== email);
          await setAdmins(next); return json({ owners: owners(), admins: next });
        }
      }
      return err('Невідома дія', 404);
    } catch (e) {
      console.error(e);
      return err(e.status ? e.message : 'Помилка сервера, спробуйте ще раз', e.status || 500);
    }
  }
};
