// Спільне для публічних сторінок: CSS у сторінку, версія скриптів, заголовки безпеки й кешу.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const read = f => { try { return readFileSync(path.join(ROOT, 'public', f), 'utf8'); } catch { return ''; } };
const minCss = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}');
const hash = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);

let assets;
export function siteAssets() {
  if (assets && process.env.NODE_ENV === 'production') return assets;
  const css = read('styles.css'), js = read('main.js');
  return (assets = { css: minCss(css), jsSrc: '/main.js?v=' + hash(js) });
}

export function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const u = new URL(req.url); return u.origin;
}
// Індексується лише основний домен. Тимчасові адреси деплоїв Google не бачить.
export function isMainHost(req) {
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').toLowerCase();
  try { return new URL(siteUrl(req)).host === host || !process.env.VERCEL; } catch { return true; }
}

export const CSP_SITE = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'";
export const SEC = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains'
};
export const CACHE_TAG = 'pages';
export function pageHeaders(req, extra = {}) {
  const h = { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': CSP_SITE, ...SEC,
    'Cache-Control': 'public, max-age=0, must-revalidate',
    'Vercel-CDN-Cache-Control': 'max-age=86400, stale-while-revalidate=60',
    'Vercel-Cache-Tag': CACHE_TAG,
    // Chrome/Edge: сторінка під курсором готується наперед, перехід миттєвий разом із фото
    'Speculation-Rules': '"/speculation-rules.json"', ...extra };
  if (!isMainHost(req)) h['X-Robots-Tag'] = 'noindex';
  return h;
}
