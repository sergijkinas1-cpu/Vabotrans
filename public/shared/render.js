// Єдиний код рендеру сторінок. Ним користуються і сервер (сайт), і адмінка (живий перегляд).
import { HUB, oblastBySlug, cityPath } from './geo.js';
import { ISO } from './iso.js';
/* іконки блоку «Що врахувати?» за порядком питань */
const TIP_IC = {
  'orenda-avtokraniv': ['<path d="M12 10a4 4 0 1 1 8 0"/><path d="M9 10h14l4 18H5z"/><path d="M13 20h6"/>', '<path d="M4 28V11l12-7 12 7v17"/><path d="M10 28v-9h12v9"/><path d="M10 23.5h12" stroke-dasharray="2 3"/>', '<path d="M4 22l12-6 12 6-12 6z"/><path d="M16 16V4M11.5 7.5L16 4l4.5 3.5"/>'],
  'orenda-ekskavatoriv': ['<path d="M3 10h8v14h10V10h8"/><path d="M16 13v8M13 18l3 3 3-3"/>', '<path d="M4 28V11l12-7 12 7v17"/><path d="M10 28v-9h12v9"/><path d="M10 23.5h12" stroke-dasharray="2 3"/>', '<path d="M3 26c3-8 7-12 11-12s9 5 15 12z"/><path d="M19 8l4-4 4 4M23 4v9"/>'],
  'orenda-avtovyshok': ['<path d="M10 28V4M6 8l4-4 4 4M6 24l4 4 4-4"/><path d="M18 28h10M18 4h10M22 10v12" stroke-dasharray="2 3"/>', '<path d="M4 22h24M8 18l-4 4 4 4M24 18l4 4-4 4"/><path d="M4 6v10M28 6v10" stroke-dasharray="2 3"/>', '<circle cx="11" cy="8" r="3"/><circle cx="21" cy="8" r="3"/><path d="M6 18c0-3 2-5 5-5s5 2 5 5M16 18c0-3 2-5 5-5s5 2 5 5"/><path d="M4 18h24v10H4z"/>']
};

import { safeUrl, safeImg } from './schema.js';

/* ---------- текст ---------- */
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
// текст з адмінки → HTML: екранування + переноси + нерозривні пробіли
export const fmt = s => esc(s).replace(/ /g, '&nbsp;').replace(/\[к\]/g, '<br class="d-br">').replace(/\[т\]/g, '<br class="m-br">').replace(/\n/g, '<br>');
export const plain = s => String(s ?? '').replace(/\[[кт]\]/g, '').replace(/[\n ]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
const attr = s => esc(plain(s));
const tpl = (s, c) => String(s ?? '').replace(/\{у місті\}/g, c.loc).replace(/\{місто\}/g, c.name).replace(/\{в області\}/g, c.oblLoc || '').replace(/\{області\}/g, String(c.oblLoc || '').replace(/^[ув]\s+/, '')).replace(/\{область\}/g, c.oblName || '');
const telHref = p => 'tel:+' + String(p).replace(/\D/g, '');

/* ---------- картинки ---------- */
const WIDTHS = [640, 828, 1080, 1200, 1920, 2048, 2800];
function srcset(src, o, maxW) {
  if (!o.imgOpt || !src) return '';
  return WIDTHS.filter(w => w <= (maxW || 2800)).map(w => `/_vercel/image?url=${encodeURIComponent(src)}&amp;w=${w}&amp;q=75 ${w}w`).join(', ');
}
function img(src, o, { alt = '', cls = '', w, h, sizes, lazy = true, hi = false, maxW, extra = '' } = {}) {
  src = safeImg(src);
  const ss = srcset(src, o, maxW);
  return `<img${cls ? ` class="${cls}"` : ''} src="${esc(src)}"${ss ? ` srcset="${ss}" sizes="${sizes}"` : ''} alt="${attr(alt)}"${w ? ` width="${w}" height="${h}"` : ''}${lazy ? ' loading="lazy" decoding="async"' : hi ? '' : ' decoding="async"'}${hi ? ' fetchpriority="high"' : ''}${extra}>`;
}

/* ---------- статичні шматки дизайну ---------- */
const CHEV = '<i class="chev" aria-hidden="true"><svg viewBox="0 0 5 8"><path d="M.565 8 4.8 4 .565 0 0 .534 3.67 4 0 7.466z"/></svg><svg viewBox="0 0 5 8"><path d="M.565 8 4.8 4 .565 0 0 .534 3.67 4 0 7.466z"/></svg></i>';
const PIN = `<svg width="16" height="20" viewBox="0 0 16 20" fill="none">
<path d="M8.00025 0C4.73005 0 2.05005 2.672 2.05005 5.9332C2.05005 7.1968 2.45365 8.3712 3.13665 9.3364L7.27405 16.489C7.85345 17.246 8.23865 17.1022 8.72045 16.449L13.284 8.683C13.376 8.5162 13.4484 8.3386 13.5114 8.1572C13.8009 7.45146 13.9499 6.696 13.9498 5.9332C13.95 2.672 11.2708 0 8.00025 0ZM8.00025 2.78C9.76145 2.78 11.1618 4.1772 11.1618 5.9332C11.1618 7.6892 9.76145 9.086 8.00025 9.086C6.23925 9.086 4.83825 7.6896 4.83825 5.9334C4.83825 4.1772 6.23945 2.78 8.00025 2.78Z" fill="#575757"/>
<path d="M11.7826 9.78161L11.773 9.80681L11.7814 9.78381L11.7826 9.78161ZM4.8012 13.8114C1.976 14.2106 0 15.1656 0 16.5714C0 18.465 3.3016 20 8 20C12.6984 20 16 18.465 16 16.5714C16 15.1656 14.0242 14.2106 11.1992 13.8114L10.8078 14.4778C12.937 14.7732 14.4 15.394 14.4 16.1144C14.4 17.1244 11.5346 17.943 8 17.943C4.4654 17.943 1.6 17.1244 1.6 16.1144C1.5998 15.3964 3.0532 14.7762 5.189 14.4796L4.8012 13.8114Z" fill="#575757"/>
</svg>`;
const ICONS = [
  `<div class="ico ico--people" aria-hidden="true">
          <i style="--cx:17.5px;--x:0px"></i><i style="--cx:33.5px;--x:16px"></i><i style="--cx:45.5px;--x:28px"></i><i style="--cx:57.5px;--x:40px"></i>
        </div>`,
  `<div class="ico ico--plate ico--flat" aria-hidden="true"><svg viewBox="-2 -2 68 68" xmlns="http://www.w3.org/2000/svg"><path d="M6 47h34a5 5 0 0 1 0 10H6a5 5 0 0 1 0-10z" fill="#2b2b2b" stroke="#2b2b2b" stroke-width="2.4" stroke-linejoin="round"/><path d="M7 35h33v12H7z" fill="#d3f869" stroke="#2b2b2b" stroke-width="2.4" stroke-linejoin="round"/><path d="M22 35V22h11l6 8v5z" fill="#d3f869" stroke="#2b2b2b" stroke-width="2.4" stroke-linejoin="round"/><path d="M25.5 25h6.5l3.6 5h-10.1z" fill="#fff"/><path d="M36 39 47 15l6 2.5L43 41z" fill="#d3f869" stroke="#2b2b2b" stroke-width="2.4" stroke-linejoin="round"/><path d="M47.5 15.5 59 29l-4.5 3.5-10-12z" fill="#d3f869" stroke="#2b2b2b" stroke-width="2.4" stroke-linejoin="round"/><path d="M54 32l7-3 1.5 11c-4 4-9 3.5-11.5 0z" fill="#2b2b2b" stroke="#2b2b2b" stroke-width="2.4" stroke-linejoin="round"/><circle cx="11" cy="52" r="2.6" fill="#fff"/><circle cx="35" cy="52" r="2.6" fill="#fff"/><circle cx="23" cy="52" r="2" fill="#fff"/></svg></div>`,
  `<div class="ico ico--plate ico--flat" aria-hidden="true"><svg viewBox="-6 -6 268 268"><path d="M200,152l-40,40L96,176,40,136,72.68,70.63,128,56l55.32,14.63L183.6,72H144L98.34,116.29a8,8,0,0,0,1.38,12.42C117.23,139.9,141,139.13,160,120Z" fill="#d3f869"/><path d="M250.73,109.69l-25.53-51a12,12,0,0,0-16.1-5.37L182.88,66.38,129,52.14a3.92,3.92,0,0,0-2,0L73.12,66.38,46.9,53.27a12,12,0,0,0-16.1,5.37L5.27,109.69a12,12,0,0,0,5.37,16.1l27.29,13.65,55.75,39.82a3.87,3.87,0,0,0,1.35.62l64,16a4,4,0,0,0,3.8-1l55.54-55.54,27-13.5a12,12,0,0,0,5.37-16.1Zm-51,36.95-37.2-29.8a4,4,0,0,0-5.34.3c-19.49,19.64-41.34,17.11-55.29,8.2a4.07,4.07,0,0,1-1.85-3,3.91,3.91,0,0,1,1.11-3.21L145.62,76h35.91l29.6,59.21ZM12.21,116.32a4,4,0,0,1,.22-3L38,62.22h0A4,4,0,0,1,41.54,60a4,4,0,0,1,1.78.43l24,12L38.21,130.64l-24-12A4,4,0,0,1,12.21,116.32Zm146.56,71.25L97.71,172.3l-52.6-37.57L75.45,74,128,60.14,157.72,68H144a4,4,0,0,0-2.79,1.13l-45.7,44.33a12,12,0,0,0,2.06,18.62c19.88,12.71,44.13,10,62.66-6.81L194,152.33Zm85-71.25a4,4,0,0,1-2,2.32l-24,12L188.68,72.43l24-12A4,4,0,0,1,218,62.22l25.53,51.05A4,4,0,0,1,243.79,116.32Z" fill="#2b2b2b" stroke="#2b2b2b" stroke-width="4" stroke-linejoin="round"/></svg></div>`,
  `<div class="ico ico--live" aria-hidden="true"><em><i></i>онлайн</em></div>`
];
const SOC = { telegram: 'Telegram', viber: 'Viber', whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook' };
const SYMBOLS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><symbol id="i-telegram" viewBox="0 0 256 256" class="phi"><path d="M227.57,27.7a7,7,0,0,0-7.13-1.22L17.78,105.79a12.23,12.23,0,0,0,2.1,23.39L74,139.81V200a14,14,0,0,0,24.08,9.71l26.64-27.63,41.58,36.45a13.9,13.9,0,0,0,9.2,3.49,14.33,14.33,0,0,0,4.36-.69,13.86,13.86,0,0,0,9.34-10.17L229.82,34.57A7,7,0,0,0,227.57,27.7ZM22.05,117.37h0a.46.46,0,0,1,0-.32.51.51,0,0,1,.15-.08L181.91,54.45l-103.3,74L22.2,117.41Zm67.39,84A2,2,0,0,1,86,200V148.11l29.69,26Zm88.07,7.08a1.93,1.93,0,0,1-1.34,1.44,2,2,0,0,1-2-.4L89.64,135.34,215,45.5Z"/></symbol><symbol id="i-whatsapp" viewBox="0 0 256 256" class="phi"><path d="M186.68,146.63l-32-16a6,6,0,0,0-6,.38L133,141.46A42.49,42.49,0,0,1,114.54,123L125,107.33a6,6,0,0,0,.38-6l-16-32A6,6,0,0,0,104,66a38,38,0,0,0-38,38,86.1,86.1,0,0,0,86,86,38,38,0,0,0,38-38A6,6,0,0,0,186.68,146.63ZM152,178a74.09,74.09,0,0,1-74-74,26,26,0,0,1,22.42-25.75l12.66,25.32-10.39,15.58a6,6,0,0,0-.54,5.63,54.43,54.43,0,0,0,29.07,29.07,6,6,0,0,0,5.63-.54l15.58-10.39,25.32,12.66A26,26,0,0,1,152,178ZM128,26A102,102,0,0,0,38.35,176.69L26.73,211.56a14,14,0,0,0,17.71,17.71l34.87-11.62A102,102,0,1,0,128,26Zm0,192a90,90,0,0,1-45.06-12.08,6.09,6.09,0,0,0-3-.81,6.2,6.2,0,0,0-1.9.31L40.65,217.88a2,2,0,0,1-2.53-2.53L50.58,178a6,6,0,0,0-.5-4.91A90,90,0,1,1,128,218Z"/></symbol><symbol id="i-instagram" viewBox="0 0 256 256" class="phi"><path d="M128,82a46,46,0,1,0,46,46A46.06,46.06,0,0,0,128,82Zm0,80a34,34,0,1,1,34-34A34,34,0,0,1,128,162ZM176,26H80A54.06,54.06,0,0,0,26,80v96a54.06,54.06,0,0,0,54,54h96a54.06,54.06,0,0,0,54-54V80A54.06,54.06,0,0,0,176,26Zm42,150a42,42,0,0,1-42,42H80a42,42,0,0,1-42-42V80A42,42,0,0,1,80,38h96a42,42,0,0,1,42,42ZM190,76a10,10,0,1,1-10-10A10,10,0,0,1,190,76Z"/></symbol><symbol id="i-facebook" viewBox="0 0 256 256" class="phi"><path d="M128,26A102,102,0,1,0,230,128,102.12,102.12,0,0,0,128,26Zm6,191.8V150h26a6,6,0,0,0,0-12H134V112a18,18,0,0,1,18-18h16a6,6,0,0,0,0-12H152a30,30,0,0,0-30,30v26H96a6,6,0,0,0,0,12h26v67.8a90,90,0,1,1,12,0Z"/></symbol><symbol id="i-viber" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19q -.515 0 -1 -.015l-4 3.015v-3.5c-2.5 -.75 -4 -2.904 -4 -7.5c0 -6.5 3 -8 9 -8s9 1.5 9 8s-3 8 -9 8" /> <path d="M11.729 14.664c.725 .396 1.379 .65 1.802 .793a.84 .84 0 0 0 .863 -.215l.606 -.606l-1.633 -1.089a.46 .46 0 0 0 -.58 .058l-1.058 1.059" /> <path d="M11.729 14.664a9.8 9.8 0 0 1 -2.243 -1.65a9.8 9.8 0 0 1 -1.65 -2.242" /> <path d="M7.836 10.772a12 12 0 0 1 -.793 -1.803a.84 .84 0 0 1 .215 -.863l.606 -.606l1.089 1.633a.46 .46 0 0 1 -.058 .58l-1.059 1.059" /> <path d="M17 10a4 4 0 0 0 -4 -4" /> <path d="M14 10a1 1 0 0 0 -1 -1" /></g></symbol><symbol id="i-arr" viewBox="0 0 20 20"><path d="M3 0h17v17h-3.2V5.5L2.3 20 0 17.7 14.5 3.2H3z"/></symbol></defs></svg>`;

const FONTS = [['Inter', 400], ['Inter', 500], ['Inter', 600], ['Roboto', 500]];
const RANGE = { cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116', latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' };
// запасні шрифти з підігнаними метриками: до завантаження Inter/Roboto текст займає те саме місце, без стрибків
const FALLBACK = `@font-face{font-family:'Inter fb';src:local('Arial'),local('Helvetica');size-adjust:107.1%;ascent-override:90.4%;descent-override:22.5%;line-gap-override:0%}@font-face{font-family:'Roboto fb';src:local('Arial'),local('Helvetica');size-adjust:100.3%;ascent-override:92.5%;descent-override:24.3%;line-gap-override:0%}`;
export const fontFaces = () => FALLBACK + FONTS.flatMap(([f, w]) => ['cyrillic', 'latin'].map(s =>
  `@font-face{font-family:'${f}';font-style:normal;font-weight:${w};font-display:swap;src:url(/assets/fonts/${f.toLowerCase()}-${s}-${w}-normal.woff2) format('woff2');unicode-range:${RANGE[s]}}`)).join('');

/* ---------- маршрути ---------- */
export const LEGAL = { 'polityka-konfidentsiinosti': 'policy', 'publichna-oferta': 'offer' };
export const CITIES_PATH = 'mista';
export const THANKS_PATH = 'dyakuyemo';
// Повертає опис сторінки за шляхом або null (404).
export function resolve(doc, path) {
  path = ('/' + String(path || '/').split(/[?#]/)[0].replace(/^\/+|\/+$/g, '')).replace(/^\/$/, '/');
  if (path === '/') return { type: 'home', path: '/' };
  const p = path.slice(1).split('/');
  if (p.length === 1 && p[0] === THANKS_PATH) return { type: 'thanks', path };
  if (p.length === 1 && LEGAL[p[0]]) return { type: 'legal', path, legal: LEGAL[p[0]] };
  if (p.length === 1 && p[0] === CITIES_PATH) return (doc.cities || []).some(c => c.show) ? { type: 'cities', path } : null;
  if (p.length === 1) {
    const i = (doc.equipment?.cards || []).findIndex(c => c.slug && c.slug === p[0]);
    if (i >= 0) return { type: 'equipment', path, card: i };
  }
  // лише сторінки міст; область — це підпис біля міста, окремих сторінок областей немає
  if (p.length === 1) {
    const city = (doc.cities || []).find(c => c.slug === p[0]);
    if (city) { const ob = oblastBySlug(city.oblast); if (ob) return { type: 'city', path, oblast: ob, city, hidden: !city.show }; }
    return null;
  }
  // сторінка техніки в місті: /<місто>/<техніка>
  if (p.length === 2) {
    const city = (doc.cities || []).find(c => c.slug === p[0]);
    const i = (doc.equipment?.cards || []).findIndex(c => c.slug && c.slug === p[1]);
    const ob = city && oblastBySlug(city.oblast);
    if (ob && i >= 0) return { type: 'equipment', path, card: i, oblast: ob, city, hidden: !city.show };
  }
  // старі довгі адреси /orenda-spetstekhniky/<область>/<місто> ведуть на нові короткі
  if (p[0] === HUB && p.length === 3) {
    const city = (doc.cities || []).find(c => c.oblast === p[1] && c.slug === p[2]);
    return city && city.show ? { type: 'redirect', to: cityPath(city) } : null;
  }
  return null;
}

/* ---------- сторінка ---------- */
export function render(doc, route, o = {}) {
  route = route || { type: 'home', path: '/' };
  const S = doc.site, home = route.type === 'home';
  const thanks = route.type === 'thanks'; // сторінка подяки після заявки: та сама проста розкладка, що й 404
  const is404 = route.type === '404' || thanks;
  const eqPage = route.type === 'equipment';
  const cityList = route.type === 'cities';
  const legal = route.type === 'legal' || cityList;
  const L = doc.legal, LT = cityList ? doc.cityTpl.listTitle : legal ? L[route.legal + 'Title'] : '';
  const EC = eqPage ? doc.equipment.cards[route.card] : null;
  // сторінка техніки: головний екран як на головній, свої заголовок, текст і фото
  const H = EC ? { ...doc.hero, title: inCity(EC.pageTitle || doc.hero.title), sub: inCity(EC.pageSub || doc.hero.sub), photo: EC.pagePhoto || doc.hero.photo, btn: doc.header.cta, btnHref: doc.header.ctaHref } : doc.hero;
  // у місті кожна згадка «по всій Україні» стає «у Львові»
  function inCity(t) { return route.city ? String(t || '').replace(/по(?:&nbsp;|\s)+всій(?:&nbsp;|\s)+Україні/g, route.city.loc || route.city.name) : t; }
  const cityHome = route.type === 'city';
  const homePath = route.city ? cityPath(route.city) : '/';
  const nameNoun = route.city ? route.city.name : route.oblast ? route.oblast.name : S.city;
  const ctx = route.city ? { name: route.city.name, loc: route.city.loc || route.city.name, oblName: route.oblast.name, oblLoc: route.oblast.loc }
    : route.oblast ? { name: route.oblast.name, loc: route.oblast.loc, oblName: route.oblast.name, oblLoc: route.oblast.loc }
    : { name: 'Україна', loc: 'у містах України', oblName: 'Україна', oblLoc: 'по всій Україні' };
  const geoPage = route.type === 'city' || route.type === 'oblast';
  const T = doc.cityTpl;
  const pill = geoPage ? tpl(T.pill, ctx) : H.pill;
  const h1 = is404 ? 'Сторінку не знайдено' : route.type === 'city' && route.city.h1 ? route.city.h1 : geoPage ? tpl(T.title, ctx) : H.title;
  const sub = is404 ? 'Можливо, адресу змінено. Почніть з головної сторінки або залиште заявку.' : geoPage ? tpl(T.sub, ctx) : H.sub;
  const paragraphs = doc.about.paragraphs.map(p => p.text);
  if (route.city) paragraphs[0] = tpl(T.about, ctx);
  if (route.type === 'city' && route.city.text) paragraphs.splice(1, 0, route.city.text);
  const link = h => { h = safeUrl(h); if (!home && !cityHome && h === '#home') return homePath; if ((eqPage || legal) && h.startsWith('#') && h !== '#contacts' && h.length > 1) return homePath + h; return h; };
  // картка з власною сторінкою веде на неї; пункт меню з назвою картки — теж
  const pageOf = c => c && c.slug ? (route.city ? homePath + '/' : '/') + c.slug : '';
  const cardHref = c => pageOf(c) || link(c.href);
  const navHref = n => { const c = /^#(equipment)?$/.test(String(n.href || '').trim()) && doc.equipment.cards.find(x => x.slug && plain(x.title).toLowerCase() === plain(n.label).toLowerCase()); return c ? pageOf(c) : link(n.href); };
  const sec = id => id; // ідентифікатори блоків для якорів і для перегляду в адмінці

  /* ----- SEO ----- */
  const phone = S.phone;
  const where = route.city ? (route.city.loc || route.city.name) : route.oblast ? route.oblast.loc : 'по всій Україні';
  const title = thanks ? `Дякуємо за заявку | ${S.name}` : is404 ? `Сторінку не знайдено | ${S.name}`
    : legal ? `${plain(LT)} | ${S.name}`
    : home ? `Оренда спецтехніки по всій Україні | ${S.name}`
    : eqPage ? `Оренда ${gen(plain(EC.title).toLowerCase())} ${where} | ${S.name}`
    : `Оренда спецтехніки ${where}: автокрани, екскаватори | ${S.name}`;
  const kinds = doc.equipment.cards.map(c => plain(c.title).toLowerCase()).filter(Boolean);
  const desc = cityList ? plain(doc.cityTpl.listIntro).slice(0, 160)
    : legal ? legalPlain(L[route.legal]).slice(0, 160).replace(/\s+\S*$/, '') + '…'
    : eqPage ? `${plain(inCity(EC.pageSub || EC.sub))}. Працюємо ${where}. ☎ ${phone}`
    : home ? `Оренда ${kinds.map(gen).join(', ')} та іншої спецтехніки з доставкою на об’єкт по всій Україні. ☎ ${phone}`
    : `Оренда ${list(kinds.map(gen))} ${where} з доставкою на об’єкт. Техніка з оператором, погодинна оплата, заявки 24/7. ☎ ${phone}`;
  const base = (o.siteUrl || '').replace(/\/$/, '');
  const canonical = base + route.path;
  const noindex = is404 || route.hidden || o.noindex;
  const ogImg = base + (safeImg(H.photo).startsWith('/') ? safeImg(H.photo) : '') || safeImg(H.photo);
  // хлібні крихти: видимі на всіх сторінках, крім головної, і ті самі в розмітці для Google
  // «Головна / Автокрани»; у місті «Головна» веде на головну цього міста. На головних крихт немає.
  const crumbs = home || cityHome || is404 ? [] : [['Головна', homePath]];
  if (legal) crumbs.push([plain(LT), route.path]);
  else if (EC) crumbs.push([plain(EC.title), route.path]);
  const crumbsHtml = crumbs.length ? `<nav class="crumbs" aria-label="Хлібні крихти"><ol>${crumbs.map(([n, u], i) => i === crumbs.length - 1 ? `<li><span aria-current="page">${esc(n)}</span></li>` : `<li><a href="${esc(u)}">${esc(n)}</a></li>`).join('')}</ol></nav>` : '';
  const ld = is404 ? '' : `<script type="application/ld+json">${jsonld(doc, route, { base, canonical, title, desc, ctx, crumbs })}</script>`;

  const heroSizes = '(max-width:640px) 680px, (max-width:1440px) calc(100vw - 40px), 1400px';
  const heroSet = srcset(safeImg(H.photo), o);
  // головні фото інших сторінок: браузер тихо завантажує їх наперед, щоб при переході фото було одразу
  const heroPf = (() => {
    if (!o.imgOpt) return '';
    const cur = safeImg(H.photo);
    const list = [...new Set([doc.hero.photo, ...doc.equipment.cards.map(c => c.pagePhoto)].map(safeImg).filter(x => x && x !== cur))];
    return list.length ? ` data-pf="${esc(list.map(x => srcset(x, o).replace(/&amp;/g, '&')).join('|'))}" data-pf-sizes="${heroSizes}"` : '';
  })();
  const head = `<!DOCTYPE html>
<html lang="uk"${o.preview ? ' data-preview' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex, follow">' : `<meta name="robots" content="index, follow, max-image-preview:large">\n<link rel="canonical" href="${esc(canonical)}">`}
<meta property="og:type" content="website">
<meta property="og:locale" content="uk_UA">
<meta property="og:site_name" content="${esc(S.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImg)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f6f6f6">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/inter-cyrillic-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/roboto-cyrillic-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter-cyrillic-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
${is404 || legal ? '' : `<link rel="preload" as="image" href="${esc(safeImg(H.photo))}"${heroSet ? ` imagesrcset="${heroSet}" imagesizes="${heroSizes}"` : ''} fetchpriority="high">`}
${o.css != null ? `<style>${fontFaces()}${o.css}</style>` : `<style>${fontFaces()}</style><link rel="stylesheet" href="${esc(o.cssHref || '/styles.css')}">`}
${ld}
</head>
<body>
`;

  /* ----- HERO ----- */
  const navHtml = doc.header.nav.map(n => `      <a href="${esc(navHref(n))}">${esc(n.label)}</a>\n`).join('');
  const headerHtml = `<header class="header">
    <a class="logo" href="${home || cityHome ? '#home' : homePath}" aria-label="${esc(S.name)} — на головну"><img src="/assets/img/logo.svg?v=2" alt="${esc(S.brand)}" width="1248" height="684"></a>
    <nav class="nav" id="nav">
${navHtml}          <a class="btn btn--lime nav__cta" href="${esc(link(doc.header.ctaHref))}">${esc(doc.header.cta)}</a>
    </nav>
    <a class="btn btn--outline header__cta" href="${esc(link(doc.header.ctaHref))}" data-frame="btn" data-cut="12">
      <span>${esc(doc.header.cta)}</span>${CHEV}
    </a>
    <a class="hcall" href="${esc(telHref(phone))}" aria-label="Зателефонувати ${esc(phone)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg></a>
    <button class="burger" id="burger" aria-label="Меню" aria-expanded="false"><span></span><span></span></button>
  </header>`;
  const hero = is404 ? `
<!-- ============ 404 ============ -->
<section class="hero container hero--doc" id="${sec('home')}">
  ${headerHtml}
</section>
${thanks ? `<main class="nf ty container section" id="thanks">
  <div class="ty__mark" aria-hidden="true"><svg viewBox="0 0 120 120"><path class="ty__frame" pathLength="1" d="M24.5 .5H119.5V95.5L95.5 119.5H.5V24.5Z"/><path class="ty__plate" d="M30 12H108V84L84 108H12V30Z"/><path class="ty__tick" pathLength="1" d="M38 61l15 15 30-32"/></svg></div>
  <h1 class="h1 nf__title">Дякуємо за заявку!</h1>
  <p class="nf__txt">Менеджер зв’яжеться з&nbsp;вами найближчим часом, уточнить деталі та&nbsp;підбере техніку під ваше завдання</p>
  <a class="btn btn--lime nf__btn" href="/">На головну</a>
  <p class="ty__call">Термінове питання? <a href="${esc(telHref(phone))}">${esc(phone)}</a></p>
</main>` : `<main class="nf container section" id="notfound">
  <div class="nf__code" aria-hidden="true">404</div>
  <h1 class="h1 nf__title">Сторінку не знайдено</h1>
  <p class="nf__txt">Можливо, адресу змінено або в ній помилка. Почніть з головної сторінки.</p>
  <a class="btn btn--lime nf__btn" href="/">На головну</a>
</main>`}
` : legal ? `
<!-- ============ ДОКУМЕНТ ============ -->
<section class="hero container hero--doc" id="${sec('home')}">
  ${headerHtml}
</section>
<main class="legal container section" id="legal">
  ${crumbsHtml}
  <h1 class="h2 legal__title">${esc(LT)}</h1>
  ${cityList ? citiesHtml(doc) : `${L[route.legal + 'Date'] ? `<p class="legal__date">${esc(L[route.legal + 'Date'])}</p>` : ''}
  <div class="legal__body">${legalHtml(L[route.legal])}</div>`}
</main>
` : `
<!-- ============ HERO ============ -->
<section class="hero container${eqPage ? ' hero--eq' : ''}" id="${sec('home')}">
  ${headerHtml}
${crumbsHtml ? `  ${crumbsHtml}
` : ''}
  <div class="hero__top">
    <div class="hero__left">
${eqPage ? '' : `      <div class="pill">
        <span class="pill__icon" aria-hidden="true">${PIN}</span>
        ${fmt(pill)}
      </div>
`}      <h1 class="h1">${fmt(h1)}</h1>
      <p class="hero__sub">${fmt(sub)}</p>
    </div>
    <div class="hero__right">
      <div class="clients">
        <img src="/assets/img/avatars.png?v=3" alt="" width="74" height="42">
        <div><b>+<span data-hero-count="${esc(num(H.clients))}">${esc(num(H.clients))}</span></b><span>${esc(H.clientsLabel)}</span></div>
      </div>
      <a class="btn btn--lime" href="${esc(is404 ? '/' : link(H.btnHref))}">${esc(is404 ? 'На головну' : H.btn)}</a>
    </div>
  </div>

  <div class="hero__cranes" aria-hidden="true"><i class="hero__crane hero__crane--back"></i><i class="hero__crane hero__crane--front"></i></div>
  <div class="hero__media">
    <div class="hero__photo"${heroPf}>
      ${img(H.photo, o, { alt: eqPage ? plain(H.title) : `Оренда спецтехніки ${ctx.loc === 'у містах України' ? 'по всій Україні' : ctx.loc}`, w: 2800, h: 1048, sizes: heroSizes, lazy: false, hi: true })}
    </div>
  </div>
</section>
`;

  /* ----- ТЕХНІКА ----- */
  const E = doc.equipment;
  const eqTitle = E.titleMobile && plain(E.titleMobile) !== plain(E.title)
    ? `<span class="d-txt">${fmt(E.title)}</span><span class="m-txt">${fmt(E.titleMobile)}</span>` : fmt(E.title);
  const cards = E.cards.map(c => `
    <article class="card${c.slug ? ' card--' + esc(c.slug) : ''}" data-frame="tab">
      <a class="card__link" href="${esc(cardHref(c))}" tabindex="-1" aria-hidden="true"></a>
      <div class="card__img">${img(c.photo, o, { lazy: false, alt: `${plain(c.title)} — оренда ${where}`, w: 1240, h: 750, sizes: '(max-width:640px) calc(100vw - 40px), (max-width:1440px) 31vw, 450px', maxW: 1240 })}</div>
      <h3 class="card__title">${fmt(c.title)}</h3>
      <p class="card__sub">${fmt(c.sub)}</p>
      <div class="card__bottom">
        <a class="btn btn--outline btn--card" href="${esc(cardHref(c))}" data-frame="btn" data-cut="9"><span>${esc(c.btn)}</span>${CHEV}</a>
      </div>
    </article>`).join('');
  const equipment = !E.show || is404 || eqPage || legal ? '' : `
<!-- ============ EQUIPMENT ============ -->
<section class="equipment container section" id="${sec('equipment')}">
  <div class="sec-head">
    <h2 class="h2 sec-head__title">${eqTitle}</h2>
    <div class="sec-head__right">
      <p class="sec-head__text">${fmt(E.text)}</p>
      <a class="btn btn--lime btn--sm" href="${esc(link(E.btnHref))}">${esc(E.btn)}</a>
    </div>
  </div>

  <div class="cards">${cards}
  </div>
  <a class="btn btn--lime equipment__cta" href="${esc(link(E.btnHref))}">${esc(E.btn)}</a>
</section>
`;

  /* ----- ХАРАКТЕРИСТИКИ (сторінка техніки, другий блок) ----- */
  const specsBlock = !EC || !(EC.specsItems || []).length ? '' : `
<!-- ============ SPECS ============ -->
<section class="sx container section" id="${sec('specs')}">
  <div class="sec-head">
    <h2 class="h2 sec-head__title">${fmt(EC.specsTitle)}</h2>
    <div class="sec-head__right">
      <p class="sec-head__text">${fmt(EC.specsText)}</p>
      <a class="btn btn--lime btn--sm" href="${esc(link(E.btnHref))}">${esc(E.btn)}</a>
    </div>
  </div>
  <div class="sx__grid">
${EC.specsItems.map(it => `    <article class="sx__item">
      ${img(it.photo, o, { lazy: false, alt: `${plain(it.label)} ${plain(it.value)}`, w: 1240, h: 1054, sizes: '(max-width:900px) calc(100vw - 40px), (max-width:1440px) 31vw, 450px', maxW: 1240 })}
      <div class="sx__plate"><div class="sx__k">${esc(it.label)}</div><div class="sx__v">${esc(it.value)}</div></div>
    </article>`).join('\n')}
  </div>
  <a class="btn btn--lime equipment__cta" href="${esc(link(E.btnHref))}">${esc(E.btn)}</a>
</section>
`;

  /* ----- ЕТАПИ ----- */
  const W = doc.how;
  const how = !W.show || is404 || eqPage || legal ? '' : `
<!-- ============ HOW WE WORK (pinned + crane hook) ============ -->
<section class="how section" id="${sec('about')}">
  <div class="crane" aria-hidden="true">
    <img class="crane__boom" src="/assets/img/crane-boom.webp" alt="" width="786" height="868">
    <div class="crane__pin">
      <div class="crane__rope"></div>
      <img class="crane__hook" src="/assets/img/crane-hook.webp" alt="" width="381" height="660">
    </div>
  </div>
  <div class="how__content">
    <h2 class="how__title">${fmt(W.title)}</h2>
    <p class="how__sub">${fmt(W.sub)}</p>
    <ol class="steps">
${W.steps.map((s, i) => `        <li class="step" data-frame="tab" data-s="24" data-a="0.4" data-b="0.508" data-d="40">
          <h3>${fmt(s.title)}</h3>
          <p>${fmt(s.text)}</p>
          <span class="step__num">${String(i + 1).padStart(2, '0')}</span>
        </li>`).join('\n')}
    </ol>
  </div>
</section>
`;

  /* ----- ДЛЯ ЯКИХ РОБІТ (на всіх сторінках) ----- */
  const J = doc.jobs;
  const JI = EC && (EC.jobs || []).filter(it => it.title).length ? EC.jobs : null;
  const JS = JI && (ISO[EC.slug] || Object.values(ISO)[route.card % 3]);
  const jobs = !J || !J.show || !JI ? '' : `
<!-- ============ JOBS ============ -->
<section class="jb container section" id="${sec('jobs')}">
  <div class="sec-head">
    <h2 class="h2 sec-head__title">${fmt(J.title)}</h2>
    <div class="sec-head__right"><p class="sec-head__text">${fmt(EC.jobsText)}</p></div>
  </div>
  <div class="jb__g">
${JI.map((it, i) => `    <div class="jb__i" style="--i:${i}">
      <div class="jb__top"><span>${esc(it.label)}</span><span class="jb__n">[0${i + 1}]</span></div>
      <div class="jb__pic">${JS[i] || ''}</div>
      <div class="jb__txt"><h3>${fmt(it.title)}</h3><p>${fmt(it.text)}</p></div>
    </div>`).join('\n')}
  </div>
</section>
`;

  /* ----- ЩО ВРАХУВАТИ (акордеон, на сторінках техніки) ----- */
  const TP = doc.tips;
  const TI = EC && (EC.tips || []).filter(it => it.title).length ? EC.tips.filter(it => it.title) : null;
  const TIC = TI && (TIP_IC[EC.slug] || Object.values(TIP_IC)[route.card % 3]);
  const tips = !TP || !TP.show || !TI ? '' : `
<!-- ============ TIPS ============ -->
<section class="tp container section" id="${sec('tips')}">
  <div class="sec-head">
    <h2 class="h2 sec-head__title">${fmt(TP.title)}</h2>
    <div class="sec-head__right"><p class="sec-head__text">${fmt(EC.tipsText)}</p></div>
  </div>
  <div class="tp__w">
    <div class="tp__ph">${EC.tipsPhoto ? img(EC.tipsPhoto, o, { alt: `${plain(EC.title)} на об’єкті`, w: 1600, h: 1200, sizes: '(max-width:900px) calc(100vw - 40px), 50vw', maxW: 1920 }) : ''}</div>
    <div class="tp__r">
      <div class="tp__l">
${TI.map((it, i) => `        <div class="tp__i${i ? '' : ' is-open'}">
          <button class="tp__h" type="button" aria-expanded="${i ? 'false' : 'true'}" aria-controls="tp-${i}"><span class="tp__ic"><svg viewBox="0 0 32 32" aria-hidden="true">${TIC[i] || TIC[0]}</svg></span><h3>${fmt(it.title)}</h3><span class="tp__pm" aria-hidden="true"></span></button>
          <div class="tp__b" id="tp-${i}"><div><p>${fmt(it.text)}</p></div></div>
        </div>`).join('\n')}
      </div>
      ${EC.tipsCta || TP.btn ? `<a class="tp__cta" href="#contacts"><span>${fmt(EC.tipsCta)}</span><b>${fmt(TP.btn)}&nbsp;<i aria-hidden="true">»»</i></b></a>` : ''}
    </div>
  </div>
</section>
`;

  /* ----- ПРО НАС ----- */
  const A = doc.about;
  const facts = A.facts.map((f, i) => {
    const n = String(f.num).trim();
    const val = /^\d{1,6}$/.test(n) ? `<span data-count="${n}">${n}</span>${esc(f.suffix)}` : esc(n + f.suffix);
    return `
      <div class="fact3">
        ${ICONS[i] || ''}
        <b>${val}</b><span class="fact3__label">${fmt(f.label)}</span>
      </div>`;
  }).join('');
  const about = !A.show || is404 || eqPage || legal ? '' : `
<!-- ============ ABOUT + FACTS ============ -->
<section class="about-b container section" id="${sec('about-us')}">
  <div class="about-b__photo">
    ${img(A.photo, o, { lazy: false, alt: `Спецтехніка ${S.name} на об’єкті`, w: 1600, h: 1200, sizes: '(max-width:900px) 100vw, 720px', maxW: 1920 })}
  </div>
  <div class="about-b__body">
    <h2 class="about-b__title">${fmt(A.title)}</h2>
    <div class="about-b__text">
${paragraphs.map(p => `      <p>${fmt(p)}</p>`).join('\n')}
    </div>
    <a class="btn btn--lime about-b__btn" href="${esc(link(A.btnHref))}">${esc(A.btn)}</a>

    <div class="facts">${facts}
    </div>
  </div>
</section>
`;


  /* ----- ФОРМА + НИЗ ----- */
  const F = doc.form, Ft = doc.footer;
  const socs = S.socials.filter(s => s.show).map(s => `<a class="ff__soc" href="${esc(safeUrl(s.url, true))}" target="_blank" rel="noopener" aria-label="${SOC[s.k]}"><svg><use href="#i-${s.k}"/></svg></a>`).join('');
  const mq = Array.from({ length: 6 }, () => `<span>${esc(S.marquee)}</span><i></i>`).join('');
  const footer = `
<footer class="ff${thanks ? ' ff--thanks' : ''}" id="contacts">
  ${SYMBOLS}
  <div class="container">
    <div class="ff__lead">
      <h2 class="ff__title">${fmt(F.title)}</h2>
      <form class="ff__form" id="lead-form" novalidate>
        <label class="ff__fld"><span>${esc(F.nameLabel)}</span><input name="name" autocomplete="name" placeholder="${esc(F.namePh)}" required></label>
        <label class="ff__fld"><span>${esc(F.phoneLabel)}</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+380 (__) ___-__-__" required></label>
        <label class="ff__hp" aria-hidden="true">Сайт<input name="website" tabindex="-1" autocomplete="off"></label>
        <button class="btn btn--lime ff__go" type="submit">${esc(F.btn)}</button>
        <p class="ff__pp">${fmt(F.consent)}<a href="${esc(safeUrl(S.policyUrl, true))}">${esc(F.consentLink)}</a></p>
        <p class="ff__ok" hidden>${fmt(F.ok)}</p>
        <p class="ff__err" hidden>Не вдалося надіслати заявку. Спробуйте ще раз або зателефонуйте: <a href="${esc(telHref(phone))}">${esc(phone)}</a></p>
      </form>
    </div>
    <div class="ff__mid">
      <div class="ff__row">
        <a class="ff__logo" href="${home || cityHome ? '#home' : homePath}" aria-label="${esc(S.brand)}"></a>
        <nav class="ff__nav">${Ft.nav.map(n => `<a href="${esc(navHref(n))}">${esc(n.label)}</a>`).join('')}</nav>
      </div>
      <div class="ff__row ff__info">
        <div><div class="ff__lbl">${esc(Ft.phoneLabel)}</div><a class="ff__phone" href="${esc(telHref(phone))}"><span>${esc(phone)}</span><span class="ff__arrw" aria-hidden="true"><svg class="ff__arr"><use href="#i-arr"/></svg></span></a></div>
        <div class="ff__pair"><div><div class="ff__lbl">${esc(Ft.contactsLabel)}</div><p class="ff__txt">${fmt(route.city && T.address ? tpl(T.address, ctx) : route.type === "oblast" && T.oblAddress ? tpl(T.oblAddress, ctx) : S.address)}</p></div><div class="ff__mid-c"><div class="ff__lbl">${esc(Ft.scheduleLabel)}</div><p class="ff__txt">${fmt(S.schedule)}</p></div><div><div class="ff__lbl">${esc(Ft.socialsLabel)}</div><div class="ff__socs">${socs}</div></div></div>
      </div>
    </div>
  </div>
  <div class="ff__mq" aria-hidden="true"><div class="ff__mq-in"><div class="ff__mq-t">${mq}</div></div></div>
  <div class="container ff__bot"><span class="ff__copy">${esc(S.copyright)}</span><a class="ff__pol" href="${esc(safeUrl(S.policyUrl, true))}">${esc(S.policyLabel)}</a><a class="ff__off" href="${esc(safeUrl(S.offerUrl, true))}">${esc(S.offerLabel)}</a>${(doc.cities || []).some(c => c.show) && doc.cityTpl.listLink ? `<a class="ff__cities" href="/${CITIES_PATH}">${esc(doc.cityTpl.listLink)}</a>` : ''}<a class="ff__dev" href="https://www.instagram.com/serhii.kinash/" target="_blank" rel="noopener">Розробка сайтів: <b>Кінаш Сергій</b></a></div>
</footer>

<script src="/botid.js" defer></script>
<script src="${esc(o.jsSrc || '/main.js')}" defer></script>
</body>
</html>`;

  // одна область <main> на кожній сторінці (у 404 і документів вона вже всередині)
  const body = hero + specsBlock + equipment + jobs + tips + how + about;
  return head + (is404 || legal ? body : `<main id="main">${body}</main>\n`) + footer;

  function num(v) { const d = String(v ?? '').replace(/\D/g, ''); return d || '0'; }
}

/* ---------- допоміжне ---------- */
const GEN = { 'автокрани': 'автокранів', 'екскаватори': 'екскаваторів', 'підйомники': 'підйомників', 'автовишки': 'автовишок', 'маніпулятори': 'маніпуляторів', 'самоскиди': 'самоскидів', 'навантажувачі': 'навантажувачів' };
const gen = w => GEN[w] || w;
// Текст документа: порожній рядок — абзац, «## » — підзаголовок, «- » — пункт списку.
function legalHtml(t) {
  const out = []; let ul = null;
  const close = () => { if (ul) { out.push(`<ul>${ul.join('')}</ul>`); ul = null; } };
  for (const raw of String(t || '').split('\n')) {
    const l = raw.trim();
    if (!l) { close(); continue; }
    if (l.startsWith('## ')) { close(); out.push(`<h2>${esc(l.slice(3))}</h2>`); continue; }
    if (/^[-•]\s/.test(l)) { (ul = ul || []).push(`<li>${esc(l.replace(/^[-•]\s+/, ''))}</li>`); continue; }
    close(); out.push(`<p>${esc(l)}</p>`);
  }
  close();
  return out.join('\n');
}
// Сторінка «Міста»: усі видимі міста за областями, за абеткою.
function citiesHtml(doc) {
  const vis = (doc.cities || []).filter(c => c.show);
  const groups = {};
  vis.forEach(c => (groups[c.oblast] = groups[c.oblast] || []).push(c));
  const obls = Object.keys(groups).map(oblastBySlug).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'uk'));
  return `${doc.cityTpl.listIntro ? `<p class="cl__intro">${fmt(doc.cityTpl.listIntro)}</p>` : ''}
  ${obls.map(ob => `<section class="cl__g"><h2>${esc(ob.name)}</h2><div class="cl__l">${groups[ob.slug].sort((a, b) => a.name.localeCompare(b.name, 'uk')).map(c => `<a href="${esc(cityPath(c))}">${esc(c.name)}</a>`).join('')}</div></section>`).join('\n  ')}`;
}
const legalPlain = t => String(t || '').split('\n').filter(l => l.trim() && !l.startsWith('## ')).join(' ').replace(/^[-•]\s+/gm, '').replace(/\s+/g, ' ').trim();
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' і ' + a[a.length - 1];


function jsonld(doc, route, { base, canonical, title, desc, ctx, crumbs }) {
  const S = doc.site;
  const hours = (() => {
    const m = String(S.schedule).match(/(\d{1,2}:\d{2})\s*[–—-]\s*(\d{1,2}:\d{2})/);
    if (!m) return undefined;
    const pad = t => t.padStart(5, '0');
    const all = /пн\s*[–—-]\s*нд|щодня|без вихідних/i.test(S.schedule);
    const days = all ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] : /пн\s*[–—-]\s*сб/i.test(S.schedule) ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    return [{ '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens: pad(m[1]), closes: pad(m[2]) }];
  })();
  const sameAs = S.socials.filter(s => s.show && /^https:\/\/[^/]+\/.+/.test(s.url)).map(s => s.url);
  const img = safeImg(doc.hero.photo);
  const org = {
    '@type': 'LocalBusiness', '@id': base + '/#org', name: S.name, alternateName: S.brand, url: base + '/',
    logo: base + '/assets/img/logo.svg', image: img.startsWith('/') ? base + img : img,
    telephone: '+' + String(S.phone).replace(/\D/g, ''),
    address: { '@type': 'PostalAddress', addressLocality: S.city, addressRegion: S.region, addressCountry: 'UA' },
    areaServed: route.city ? [{ '@type': 'City', name: route.city.name }, { '@type': 'AdministrativeArea', name: route.oblast.name }]
      : route.oblast ? { '@type': 'AdministrativeArea', name: route.oblast.name } : { '@type': 'Country', name: 'Україна' },
    priceRange: '₴₴',
    openingHoursSpecification: hours,
    sameAs: sameAs.length ? sameAs : undefined,
    hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Оренда спецтехніки', itemListElement: doc.equipment.cards.map(c => ({
      '@type': 'Offer', itemOffered: { '@type': 'Service', name: `Оренда: ${plain(c.title)}`, description: plain(c.sub), areaServed: ctx.name } })) }
  };
  const graph = [org, { '@type': 'WebSite', '@id': base + '/#site', url: base + '/', name: S.name, inLanguage: 'uk' },
    { '@type': 'WebPage', '@id': canonical + '#page', url: canonical, name: title, description: desc, inLanguage: 'uk', isPartOf: { '@id': base + '/#site' }, about: { '@id': base + '/#org' } }];
  if (crumbs.length) graph.push({ '@type': 'BreadcrumbList', itemListElement: crumbs.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: base + u })) });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
