// Вхід через Google, сесія в підписаній cookie, перевірка прав на кожен запит.
import crypto from 'node:crypto';
import { admins } from './content.js';

const COOKIE = '__Host-vt_admin';
const TTL = 7 * 24 * 3600 * 1000;
export const isProd = () => process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
export const devLogin = () => !isProd() && process.env.ALLOW_DEV_LOGIN === '1';
export const owners = () => String(process.env.OWNER_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

function secret() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (isProd()) throw new Error('SESSION_SECRET is not set');
  return 'dev-only-secret-dev-only-secret-dev-only';
}
const b64 = b => Buffer.from(b).toString('base64url');
const sign = p => crypto.createHmac('sha256', secret()).update(p).digest('base64url');

export function sessionCookie(email) {
  const p = b64(JSON.stringify({ e: email, x: Date.now() + TTL }));
  return `${COOKIE}=${p}.${sign(p)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${TTL / 1000}`;
}
export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

function readCookie(req) {
  const c = req.headers.get('cookie') || '';
  const m = c.split(/;\s*/).find(x => x.startsWith(COOKIE + '='));
  if (!m) return null;
  const [p, s] = m.slice(COOKIE.length + 1).split('.');
  if (!p || !s) return null;
  const good = sign(p);
  if (good.length !== s.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(s))) return null;
  try { const o = JSON.parse(Buffer.from(p, 'base64url').toString()); return o.x > Date.now() ? o : null; } catch { return null; }
}

export async function isAdmin(email) {
  email = String(email || '').toLowerCase();
  if (!email) return false;
  if (owners().includes(email)) return true;
  return (await admins()).some(a => a.email === email);
}

// Повертає email адміна або null. Права перевіряються в базі на кожен запит.
export async function currentAdmin(req) {
  const s = readCookie(req);
  if (!s) return null;
  return (await isAdmin(s.e)) ? s.e : null;
}

// Запити, що змінюють дані, мають прийти з нашого ж сайту.
export function sameOrigin(req) {
  const o = req.headers.get('origin');
  if (!o) return false;
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  try { return new URL(o).host === host; } catch { return false; }
}

/* ---------- Перевірка Google ID-токена (RS256 через JWKS) ---------- */
let jwks = { at: 0, keys: [] };
async function keys(force) {
  if (!force && Date.now() - jwks.at < 3600e3 && jwks.keys.length) return jwks.keys;
  const r = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if (!r.ok) throw new Error('jwks ' + r.status);
  jwks = { at: Date.now(), keys: (await r.json()).keys };
  return jwks.keys;
}
export async function verifyGoogle(token) {
  const cid = process.env.GOOGLE_CLIENT_ID;
  if (!cid) throw new Error('GOOGLE_CLIENT_ID is not set');
  const [h, p, s] = String(token || '').split('.');
  if (!h || !p || !s) throw new Error('bad token');
  const head = JSON.parse(Buffer.from(h, 'base64url'));
  if (head.alg !== 'RS256') throw new Error('bad alg');
  let jwk = (await keys()).find(k => k.kid === head.kid);
  if (!jwk) jwk = (await keys(true)).find(k => k.kid === head.kid);
  if (!jwk) throw new Error('unknown key');
  const ok = crypto.verify('RSA-SHA256', Buffer.from(h + '.' + p), crypto.createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(s, 'base64url'));
  if (!ok) throw new Error('bad signature');
  const c = JSON.parse(Buffer.from(p, 'base64url'));
  const now = Date.now() / 1000;
  if (c.aud !== cid) throw new Error('bad aud');
  if (!['accounts.google.com', 'https://accounts.google.com'].includes(c.iss)) throw new Error('bad iss');
  if (!(c.exp > now - 30) || (c.iat && c.iat > now + 300)) throw new Error('expired');
  if (c.email_verified !== true && c.email_verified !== 'true') throw new Error('email not verified');
  return String(c.email).toLowerCase();
}
