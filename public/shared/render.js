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
/* графік: «Пн–Нд, 10:00–19:00» → «Пн-Нд (10:00-19:00)» */
const schedFmt = v => String(v ?? '').replace(/\s*[–—]\s*/g, '-').replace(/,?\s*\(?(\d{1,2}:\d{2}-\d{1,2}:\d{2})\)?/, ' ($1)').trim();
const telHref = p => 'tel:+' + String(p).replace(/\D/g, '');

/* ---------- картинки ---------- */
const WIDTHS = [640, 828, 1080, 1200, 1920, 2048, 2800];
function srcset(src, o, maxW) {
  if (!o.imgOpt || !src) return '';
  return WIDTHS.filter(w => w <= (maxW || 2800)).map(w => `/_vercel/image?url=${encodeURIComponent(src)}&amp;w=${w}&amp;q=75 ${w}w`).join(', ');
}
// m — окреме фото для телефону (до 640px); без нього на телефоні те саме фото
function img(src, o, { alt = '', cls = '', w, h, sizes, lazy = true, hi = false, maxW, extra = '', m = '', mw, mh } = {}) {
  src = safeImg(src); m = safeImg(m);
  const ss = srcset(src, o, maxW);
  const tag = imgTag();
  if (!m || m === src) return tag;
  const ms = srcset(m, o, 2048);
  return `<picture><source media="(max-width:640px)" srcset="${ms || esc(m)}"${ms ? ' sizes="100vw"' : ''}${mw ? ` width="${mw}" height="${mh}"` : ''}>${tag}</picture>`;
  function imgTag() { return `<img${cls ? ` class="${cls}"` : ''} src="${esc(src)}"${ss ? ` srcset="${ss}" sizes="${sizes}"` : ''} alt="${attr(alt)}"${w ? ` width="${w}" height="${h}"` : ''}${lazy ? ' loading="lazy" decoding="async"' : hi ? '' : ' decoding="async"'}${hi ? ' fetchpriority="high"' : ''}${extra}>`; }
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
const SYMBOLS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><symbol id="i-telegram" viewBox="0 0 24 24"><path d="M12 0C5.376 0 0 5.376 0 12C0 18.624 5.376 24 12 24C18.624 24 24 18.624 24 12C24 5.376 18.624 0 12 0ZM17.568 8.16C17.388 10.056 16.608 14.664 16.212 16.788C16.044 17.688 15.708 17.988 15.396 18.024C14.7 18.084 14.172 17.568 13.5 17.124C12.444 16.428 11.844 15.996 10.824 15.324C9.636 14.544 10.404 14.112 11.088 13.416C11.268 13.236 14.34 10.44 14.4 10.188C14.4083 10.1498 14.4072 10.1102 14.3968 10.0726C14.3863 10.0349 14.3668 10.0004 14.34 9.972C14.268 9.912 14.172 9.936 14.088 9.948C13.98 9.972 12.3 11.088 9.024 13.296C8.544 13.62 8.112 13.788 7.728 13.776C7.296 13.764 6.48 13.536 5.868 13.332C5.112 13.092 4.524 12.96 4.572 12.54C4.596 12.324 4.896 12.108 5.46 11.88C8.964 10.356 11.292 9.348 12.456 8.868C15.792 7.476 16.476 7.236 16.932 7.236C17.028 7.236 17.256 7.26 17.4 7.38C17.594 7.5352 17.5747 7.82996 17.5713 8.07838C17.5709 8.10627 17.5699 8.13372 17.568 8.16Z"/></symbol><symbol id="i-whatsapp" viewBox="0 0 25 25"><path d="M21.3568 3.63756C20.2049 2.48019 18.8329 1.56252 17.321 0.938018C15.809 0.313515 14.1873 -0.00532895 12.5502 6.73687e-05C5.69095 6.73687e-05 0.100503 5.56255 0.100503 12.3875C0.100503 14.575 0.678392 16.7 1.75879 18.575L0 25L6.59548 23.275C8.41708 24.2625 10.4648 24.7875 12.5502 24.7875C19.4095 24.7875 25 19.225 25 12.4C25 9.08754 23.706 5.97505 21.3568 3.63756ZM12.5502 22.6875C10.691 22.6875 8.86935 22.1875 7.27387 21.25L6.89698 21.025L2.97739 22.05L4.0201 18.25L3.76884 17.8625C2.73561 16.2213 2.18709 14.3241 2.18593 12.3875C2.18593 6.71255 6.83417 2.08756 12.5377 2.08756C15.3015 2.08756 17.902 3.16256 19.8492 5.11255C20.8136 6.06738 21.5778 7.20323 22.0975 8.45421C22.6172 9.70518 22.8822 11.0464 22.8769 12.4C22.902 18.075 18.2538 22.6875 12.5502 22.6875ZM18.2286 14.9875C17.9146 14.8375 16.3819 14.0875 16.1055 13.975C15.8166 13.875 15.6156 13.825 15.402 14.125C15.1884 14.4375 14.598 15.1375 14.4221 15.3375C14.2462 15.55 14.0578 15.575 13.7437 15.4125C13.4296 15.2625 12.4246 14.925 11.2437 13.875C10.3141 13.05 9.69849 12.0375 9.51005 11.725C9.33417 11.4125 9.48492 11.25 9.64824 11.0875C9.78643 10.95 9.96231 10.725 10.1131 10.55C10.2638 10.375 10.3266 10.2375 10.4271 10.0375C10.5276 9.82504 10.4774 9.65004 10.402 9.50004C10.3266 9.35004 9.69849 7.82505 9.44723 7.20005C9.19598 6.60005 8.93216 6.67505 8.74372 6.66255H8.1407C7.92713 6.66255 7.6005 6.73755 7.31156 7.05005C7.03517 7.36255 6.23115 8.11255 6.23115 9.63754C6.23115 11.1625 7.34925 12.6375 7.5 12.8375C7.65075 13.05 9.69849 16.175 12.8141 17.5125C13.5553 17.8375 14.1332 18.025 14.5854 18.1625C15.3266 18.4 16.005 18.3625 16.5452 18.2875C17.1482 18.2 18.392 17.5375 18.6432 16.8125C18.907 16.0875 18.907 15.475 18.8191 15.3375C18.7312 15.2 18.5427 15.1375 18.2286 14.9875Z"/></symbol><symbol id="i-instagram" viewBox="0 0 24 24"><path d="M6.96 0H17.04C20.88 0 24 3.12 24 6.96V17.04C24 18.8859 23.2667 20.6562 21.9615 21.9615C20.6562 23.2667 18.8859 24 17.04 24H6.96C3.12 24 0 20.88 0 17.04V6.96C0 5.11409 0.733284 3.34379 2.03854 2.03854C3.34379 0.733284 5.11409 0 6.96 0ZM6.72 2.4C5.57427 2.4 4.47546 2.85514 3.6653 3.6653C2.85514 4.47546 2.4 5.57427 2.4 6.72V17.28C2.4 19.668 4.332 21.6 6.72 21.6H17.28C18.4257 21.6 19.5245 21.1449 20.3347 20.3347C21.1449 19.5245 21.6 18.4257 21.6 17.28V6.72C21.6 4.332 19.668 2.4 17.28 2.4H6.72ZM18.3 4.2C18.6978 4.2 19.0794 4.35804 19.3607 4.63934C19.642 4.92064 19.8 5.30218 19.8 5.7C19.8 6.09783 19.642 6.47936 19.3607 6.76066C19.0794 7.04197 18.6978 7.2 18.3 7.2C17.9022 7.2 17.5206 7.04197 17.2393 6.76066C16.958 6.47936 16.8 6.09783 16.8 5.7C16.8 5.30218 16.958 4.92064 17.2393 4.63934C17.5206 4.35804 17.9022 4.2 18.3 4.2ZM12 6C13.5913 6 15.1174 6.63214 16.2426 7.75736C17.3679 8.88258 18 10.4087 18 12C18 13.5913 17.3679 15.1174 16.2426 16.2426C15.1174 17.3679 13.5913 18 12 18C10.4087 18 8.88258 17.3679 7.75736 16.2426C6.63214 15.1174 6 13.5913 6 12C6 10.4087 6.63214 8.88258 7.75736 7.75736C8.88258 6.63214 10.4087 6 12 6ZM12 8.4C11.0452 8.4 10.1295 8.77928 9.45442 9.45442C8.77928 10.1295 8.4 11.0452 8.4 12C8.4 12.9548 8.77928 13.8705 9.45442 14.5456C10.1295 15.2207 11.0452 15.6 12 15.6C12.9548 15.6 13.8705 15.2207 14.5456 14.5456C15.2207 13.8705 15.6 12.9548 15.6 12C15.6 11.0452 15.2207 10.1295 14.5456 9.45442C13.8705 8.77928 12.9548 8.4 12 8.4Z"/></symbol><symbol id="i-facebook" viewBox="0 0 24 24"><path d="M24 12.0301C24 5.38947 18.624 0 12 0C5.376 0 0 5.38947 0 12.0301C0 17.8526 4.128 22.7008 9.6 23.8195V15.6391H7.2V12.0301H9.6V9.02256C9.6 6.70075 11.484 4.81203 13.8 4.81203H16.8V8.42105H14.4C13.74 8.42105 13.2 8.96241 13.2 9.62406V12.0301H16.8V15.6391H13.2V24C19.26 23.3985 24 18.2737 24 12.0301Z"/></symbol><symbol id="i-viber" viewBox="0 0 22 24"><path d="M16.5912 0.618345C12.9088 -0.206115 9.09003 -0.206115 5.40758 0.618345L5.0108 0.706268C3.97469 0.937602 3.02301 1.45241 2.26172 2.19339C1.50042 2.93436 0.959392 3.87242 0.698857 4.90313C-0.232952 8.58734 -0.232952 12.4461 0.698857 16.1303C0.947349 17.1133 1.45119 18.0129 2.1592 18.7376C2.8672 19.4624 3.75414 19.9866 4.72989 20.2569L5.27415 23.5112C5.29152 23.6145 5.33624 23.7113 5.40364 23.7915C5.47104 23.8716 5.55867 23.9322 5.65739 23.9669C5.75611 24.0016 5.86231 24.0092 5.96495 23.9888C6.06758 23.9685 6.16289 23.9209 6.24094 23.8511L9.43745 20.9872C11.837 21.1323 14.2449 20.9401 16.5912 20.4163L16.9892 20.3284C18.0253 20.097 18.977 19.5822 19.7383 18.8412C20.4996 18.1003 21.0406 17.1622 21.3011 16.1315C22.233 12.4473 22.233 8.58852 21.3011 4.9043C21.0405 3.87345 20.4993 2.93528 19.7378 2.1943C18.9763 1.45331 18.0244 0.938581 16.988 0.70744L16.5912 0.618345ZM6.39544 4.80817C6.17791 4.77627 5.95603 4.82014 5.76691 4.93244H5.75052C5.31161 5.19035 4.91599 5.51508 4.5789 5.89725C4.298 6.22198 4.14584 6.55022 4.10604 6.86675C4.08263 7.05432 4.09902 7.24423 4.15403 7.42359L4.1751 7.43532C4.49112 8.36496 4.90312 9.25943 5.40641 10.1011C6.05566 11.2832 6.85423 12.3766 7.78243 13.3543L7.81052 13.3942L7.855 13.427L7.88192 13.4586L7.91469 13.4868C8.89433 14.4191 9.98853 15.2228 11.1709 15.8783C12.5228 16.6157 13.3432 16.9638 13.836 17.1092V17.1162C13.98 17.1608 14.1111 17.1807 14.2433 17.1807C14.6632 17.1505 15.0607 16.9796 15.3716 16.6954C15.752 16.3578 16.0739 15.9603 16.3244 15.5184V15.5102C16.5596 15.0647 16.4801 14.645 16.1406 14.3601C15.4594 13.7628 14.7221 13.2328 13.939 12.7775C13.4146 12.4927 12.8821 12.665 12.6667 12.9534L12.2067 13.5348C11.9703 13.8232 11.5419 13.7834 11.5419 13.7834L11.5302 13.7904C8.33371 12.9733 7.48045 9.73187 7.48045 9.73187C7.48045 9.73187 7.44066 9.29108 7.73678 9.066L8.31264 8.60176C8.58887 8.37668 8.78082 7.84445 8.4847 7.31926C8.03124 6.53548 7.50325 5.79741 6.9081 5.11532C6.77792 4.95515 6.59559 4.846 6.3931 4.807M11.7959 3.39906C11.6407 3.39906 11.4918 3.46082 11.3821 3.57074C11.2723 3.68067 11.2107 3.82976 11.2107 3.98521C11.2107 4.14067 11.2723 4.28976 11.3821 4.39969C11.4918 4.50961 11.6407 4.57137 11.7959 4.57137C13.2765 4.57137 14.5055 5.05553 15.4781 5.984C15.9779 6.49161 16.3677 7.093 16.6228 7.75184C16.8792 8.41185 16.9962 9.11641 16.9658 9.82214C16.9626 9.89911 16.9745 9.97597 17.0009 10.0483C17.0274 10.1207 17.0678 10.1871 17.1198 10.2438C17.225 10.3584 17.3712 10.4264 17.5264 10.4329C17.6816 10.4394 17.8331 10.3839 17.9475 10.2786C18.0618 10.1733 18.1297 10.0268 18.1362 9.87137C18.1712 9.00335 18.0273 8.13741 17.7137 7.32746C17.3986 6.5134 16.9188 5.77341 16.3045 5.15401L16.2928 5.14228C15.086 3.98756 13.5586 3.39906 11.7959 3.39906ZM11.7561 5.32633C11.6009 5.32633 11.452 5.38809 11.3423 5.49802C11.2325 5.60794 11.1709 5.75703 11.1709 5.91249C11.1709 6.06795 11.2325 6.21704 11.3423 6.32696C11.452 6.43689 11.6009 6.49864 11.7561 6.49864H11.776C12.8435 6.57484 13.6206 6.93122 14.1649 7.51621C14.7232 8.11877 15.0123 8.86788 14.9901 9.794C14.9865 9.94946 15.0447 10.1 15.152 10.2124C15.2592 10.3249 15.4066 10.3901 15.5618 10.3936C15.717 10.3972 15.8673 10.3389 15.9796 10.2315C16.0919 10.1241 16.157 9.97642 16.1605 9.82096C16.1886 8.60528 15.7977 7.55606 15.0228 6.71904V6.71669C14.2304 5.8656 13.1431 5.41543 11.8345 5.32751L11.8146 5.32516L11.7561 5.32633ZM11.7339 7.28995C11.6556 7.28303 11.5766 7.29199 11.5019 7.31628C11.4271 7.34058 11.3579 7.37973 11.2986 7.43138C11.2392 7.48303 11.1909 7.54612 11.1564 7.6169C11.122 7.68769 11.1021 7.7647 11.098 7.84334C11.0939 7.92198 11.1057 8.00064 11.1326 8.07462C11.1595 8.14861 11.2011 8.2164 11.2548 8.27395C11.3084 8.3315 11.3731 8.37762 11.445 8.40957C11.5168 8.44153 11.5944 8.45865 11.673 8.45992C12.1623 8.48571 12.4748 8.63342 12.6714 8.83154C12.8692 9.03083 13.0167 9.35087 13.0436 9.85144C13.0451 9.9301 13.0623 10.0077 13.0943 10.0795C13.1264 10.1513 13.1725 10.216 13.23 10.2696C13.2875 10.3232 13.3552 10.3647 13.429 10.3915C13.5029 10.4184 13.5813 10.43 13.6598 10.4259C13.7382 10.4217 13.815 10.4018 13.8856 10.3672C13.9562 10.3327 14.0191 10.2843 14.0706 10.2249C14.1221 10.1655 14.1611 10.0963 14.1854 10.0215C14.2096 9.94664 14.2186 9.86769 14.2117 9.78931C14.1743 9.08593 13.9542 8.4646 13.5036 8.0074C13.0506 7.5502 12.4338 7.32747 11.7339 7.28995Z" fill-rule="evenodd" clip-rule="evenodd"/></symbol><symbol id="i-arr" viewBox="0 0 20 20"><path d="M3 0h17v17h-3.2V5.5L2.3 20 0 17.7 14.5 3.2H3z"/></symbol></defs></svg>`;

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
  const H = EC ? { ...doc.hero, title: inCity(EC.pageTitle || doc.hero.title), sub: inCity(EC.pageSub || doc.hero.sub), photo: EC.pagePhoto || doc.hero.photo, photoM: EC.pagePhoto ? EC.pagePhotoM : doc.hero.photoM, btn: doc.header.cta, btnHref: doc.header.ctaHref } : doc.hero;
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
  const heroM = safeImg(H.photoM) !== safeImg(H.photo) ? safeImg(H.photoM) : '';
  const heroMSet = heroM ? srcset(heroM, o, 2048) : '';
  // головні фото інших сторінок: браузер тихо завантажує їх наперед, щоб при переході фото було одразу
  const heroPf = (() => {
    if (!o.imgOpt) return '';
    const cur = safeImg(H.photo);
    const pairs = [[doc.hero.photo, doc.hero.photoM], ...doc.equipment.cards.map(c => [c.pagePhoto, c.pagePhotoM])].map(([d, m]) => [safeImg(d), safeImg(m) || safeImg(d)]).filter(([d]) => d && d !== cur);
    const uniq = a => [...new Set(a)];
    const set = x => srcset(x, o).replace(/&amp;/g, '&');
    return pairs.length ? ` data-pf="${esc(uniq(pairs.map(p => p[0])).map(set).join('|'))}" data-pf-m="${esc(uniq(pairs.map(p => p[1])).map(set).join('|'))}" data-pf-sizes="${heroSizes}"` : '';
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
${is404 || legal ? '' : heroM ? `<link rel="preload" as="image" media="(min-width:641px)" href="${esc(safeImg(H.photo))}"${heroSet ? ` imagesrcset="${heroSet}" imagesizes="${heroSizes}"` : ''} fetchpriority="high">
<link rel="preload" as="image" media="(max-width:640px)" href="${esc(heroM)}"${heroMSet ? ` imagesrcset="${heroMSet}" imagesizes="100vw"` : ''} fetchpriority="high">` : `<link rel="preload" as="image" href="${esc(safeImg(H.photo))}"${heroSet ? ` imagesrcset="${heroSet}" imagesizes="${heroSizes}"` : ''} fetchpriority="high">`}
${o.css != null ? `<style>${fontFaces()}${o.css}</style>` : `<style>${fontFaces()}</style><link rel="stylesheet" href="${esc(o.cssHref || '/styles.css')}">`}
${ld}
</head>
<body>
`;

  /* ----- HERO ----- */
  const navHtml = doc.header.nav.map((n, i) => `      <a href="${esc(navHref(n))}">${esc(n.label)}<i aria-hidden="true">[${String(i + 1).padStart(2, '0')}]</i></a>\n`).join('');
  const SOC_ORD = ['telegram', 'instagram', 'viber', 'whatsapp', 'facebook'];
  const socList = S.socials.filter(s => s.show).slice().sort((a, b) => (SOC_ORD.indexOf(a.k) + 1 || 99) - (SOC_ORD.indexOf(b.k) + 1 || 99));
  const navSocs = socList.filter(s => s.show).map(s => `<a class="nav__soc" href="${esc(safeUrl(s.url, true))}" target="_blank" rel="noopener" aria-label="${SOC[s.k]}"><svg aria-hidden="true"><use href="#i-${s.k}"/></svg></a>`).join('');
  const navBottom = `<div class="nav__b">
        <div class="nav__k">Номер телефону</div><a class="nav__ph" href="${esc(telHref(phone))}">${esc(phone)}</a>
        <div class="nav__row"><div><div class="nav__k">${esc(doc.footer.scheduleLabel)}</div><div class="nav__t">${fmt(schedFmt(S.schedule))}</div></div></div>
        ${navSocs ? `<div class="nav__k nav__k--s">${esc(doc.footer.socialsLabel)}</div><div class="nav__s">${navSocs}</div>` : ''}
      </div>`;
  const headerHtml = `<div class="hbar" id="hbar"><div class="container"><header class="header">
    <a class="logo" href="${home || cityHome ? '#home' : homePath}" aria-label="${esc(S.name)} — на головну"><img src="/assets/img/logo.svg?v=2" alt="${esc(S.brand)}" width="1248" height="684"></a>
    <nav class="nav" id="nav">
      <div class="nav__l">
${navHtml}      </div>
      ${navBottom}
    </nav>
    <a class="btn btn--outline header__cta" href="${esc(link(doc.header.ctaHref))}" data-frame="btn" data-cut="12">
      <span>${esc(doc.header.cta)}</span>${CHEV}
    </a>
    <a class="hcall" href="${esc(telHref(phone))}" aria-label="Зателефонувати ${esc(phone)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg></a>
    <button class="burger" id="burger" aria-label="Меню" aria-expanded="false"><span></span><span></span></button>
  </header></div></div>`;
  const hero = is404 ? `
<!-- ============ 404 ============ -->
${headerHtml}
<section class="hero container hero--doc" id="${sec('home')}"></section>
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
${headerHtml}
<section class="hero container hero--doc" id="${sec('home')}"></section>
<main class="legal container section" id="legal">
  ${crumbsHtml}
  <h1 class="h2 legal__title">${esc(LT)}</h1>
  ${cityList ? citiesHtml(doc) : `${L[route.legal + 'Date'] ? `<p class="legal__date">${esc(L[route.legal + 'Date'])}</p>` : ''}
  <div class="legal__body">${legalHtml(L[route.legal])}</div>`}
</main>
` : `
<!-- ============ HERO ============ -->
${headerHtml}
<section class="hero container${eqPage ? ' hero--eq' : ''}" id="${sec('home')}">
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
      ${img(H.photo, o, { m: H.photoM, mw: 1200, mh: 1200, alt: eqPage ? plain(H.title) : `Оренда спецтехніки ${ctx.loc === 'у містах України' ? 'по всій Україні' : ctx.loc}`, w: 2800, h: 1048, sizes: heroSizes, lazy: false, hi: true })}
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
      <div class="card__img">${img(c.photo, o, { m: c.photoM, mw: 800, mh: 484, lazy: false, alt: `${plain(c.title)} — оренда ${where}`, w: 1240, h: 750, sizes: '(max-width:640px) calc(100vw - 40px), (max-width:1440px) 31vw, 450px', maxW: 1240 })}</div>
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
      ${img(it.photo, o, { m: it.photoM, mw: 800, mh: 680, lazy: false, alt: `${plain(it.label)} ${plain(it.value)}`, w: 1240, h: 1054, sizes: '(max-width:900px) calc(100vw - 40px), (max-width:1440px) 31vw, 450px', maxW: 1240 })}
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
    <div class="tp__ph">${EC.tipsPhoto ? img(EC.tipsPhoto, o, { m: EC.tipsPhotoM, mw: 800, mh: 600, alt: `${plain(EC.title)} на об’єкті`, w: 1600, h: 1200, sizes: '(max-width:900px) calc(100vw - 40px), 50vw', maxW: 1920 }) : ''}</div>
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
    ${img(A.photo, o, { m: A.photoM, mw: 1200, mh: 1200, lazy: false, alt: `Спецтехніка ${S.name} на об’єкті`, w: 1600, h: 1200, sizes: '(max-width:900px) 100vw, 720px', maxW: 1920 })}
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
  const socs = socList.filter(s => s.show).map(s => `<a class="ff__soc" href="${esc(safeUrl(s.url, true))}" target="_blank" rel="noopener" aria-label="${SOC[s.k]}"><svg><use href="#i-${s.k}"/></svg></a>`).join('');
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
        <p class="ff__err" hidden>Не вдалося надіслати заявку. Спробуйте ще раз або зателефонуйте: <a href="${esc(telHref(phone))}">${esc(phone)}</a></p>
      </form>
    </div>
    <div class="ff__mid">
      <div class="ff__row">
        <a class="ff__logo" href="${home || cityHome ? '#home' : homePath}" aria-label="${esc(S.brand)}"></a>
        <nav class="ff__nav">${Ft.nav.map(n => `<a href="${esc(navHref(n))}">${esc(n.label)}</a>`).join('')}</nav>
      </div>
      <div class="ff__row ff__info">
        <div><div class="ff__lbl">${esc(Ft.phoneLabel === 'Зателефонуйте нам' ? 'Номер телефону' : Ft.phoneLabel)}</div><a class="ff__phone" href="${esc(telHref(phone))}"><span>${esc(phone)}</span><span class="ff__arrw" aria-hidden="true"><svg class="ff__arr"><use href="#i-arr"/></svg></span></a></div>
        <div class="ff__pair"><div><div class="ff__lbl">${esc(Ft.contactsLabel)}</div><p class="ff__txt">${fmt(route.city && T.address ? tpl(T.address, ctx) : route.type === "oblast" && T.oblAddress ? tpl(T.oblAddress, ctx) : S.address)}</p>${S.email ? `<a class="ff__txt ff__mail" href="mailto:${esc(S.email.trim())}">${esc(S.email.trim())}</a>` : ''}</div><div class="ff__mid-c"><div class="ff__lbl">${esc(Ft.scheduleLabel)}</div><p class="ff__txt">${fmt(schedFmt(S.schedule))}</p></div><div><div class="ff__lbl">${esc(Ft.socialsLabel)}</div><div class="ff__socs">${socs}</div></div></div>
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
    email: S.email ? S.email.trim() : undefined,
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
