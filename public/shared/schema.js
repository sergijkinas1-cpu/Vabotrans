// Опис розділів адмінки + очищення і міграція даних. Один файл для браузера і сервера.
import { DEFAULTS, SCHEMA_VERSION } from './defaults.js';
import { slugify, OBLASTS } from './geo.js';

export const ANCHORS = [
  ['#home', 'Головний екран'], ['#equipment', 'Блок «Техніка»'], ['#about', 'Блок «З нами ви можете бути спокійні»'],
  ['#about-us', 'Блок «Про нас»'], ['#contacts', 'Форма заявки і контакти']
];
const BR = 'Enter — новий рядок. [к] — перенос лише на комп’ютері, [т] — лише на телефоні.';
const TPL = 'Замість {у місті} підставиться, наприклад, «у Стрию», {місто} — «Стрий», {область} — «Львівська область», {в області} — «у Львівській області», {області} — «Львівській області».';

// type: text | area | link | image | toggle | list | select
export const SECTIONS = [
  { id: 'hero', title: 'Головний екран', anchor: '#home', fields: [
    { k: 'pill', type: 'text', label: 'Плашка з локацією', max: 60, hint: 'Біла плашка над заголовком. На сторінках міст підставляється текст із розділу «Сторінки міст».' },
    { k: 'title', type: 'area', label: 'Заголовок', max: 60, rows: 2, hint: BR },
    { k: 'sub', type: 'area', label: 'Текст під заголовком', max: 140, rows: 3, hint: BR },
    { k: 'clients', type: 'text', label: 'Кількість клієнтів', max: 5, hint: 'Лише цифри. Рахується від нуля при відкритті сторінки.' },
    { k: 'clientsLabel', type: 'text', label: 'Підпис під кількістю', max: 24 },
    { k: 'btn', type: 'text', label: 'Кнопка', max: 24 },
    { k: 'btnHref', type: 'link', label: 'Куди веде кнопка' },
    { k: 'photo', type: 'image', label: 'Фото для комп’ютера', crop: [2800, 1048], hint: 'Якщо немає окремого фото для телефону, там показується середина цього фото.' },
    { k: 'photoM', type: 'image', label: 'Фото для телефону', crop: [1200, 1200], hint: 'Необов’язково. Якщо порожньо, на телефоні показується основне фото.' }
  ] },
  { id: 'equipment', title: 'Техніка', anchor: '#equipment', toggle: true, fields: [
    { k: 'title', type: 'area', label: 'Заголовок на комп’ютері', max: 40, rows: 2, hint: BR },
    { k: 'titleMobile', type: 'area', label: 'Заголовок на телефоні', max: 40, rows: 2 },
    { k: 'text', type: 'area', label: 'Текст праворуч', max: 140, rows: 3, hint: BR },
    { k: 'btn', type: 'text', label: 'Кнопка', max: 24 },
    { k: 'btnHref', type: 'link', label: 'Куди веде кнопка' },
    { k: 'cards', type: 'list', label: 'Картки техніки', min: 1, max: 6, itemTitle: 'title', itemName: 'картку',
      minHint: 'Має лишитися хоча б одна картка. Щоб прибрати весь блок, вимкніть «Показувати блок».', fields: [
      { k: 'photo', type: 'image', label: 'Фото для комп’ютера', crop: [1240, 750], hint: 'На сайті фото чорно-біле, кольорове при наведенні.' },
      { k: 'photoM', type: 'image', label: 'Фото для телефону', crop: [800, 484], hint: 'Необов’язково. Якщо порожньо, на телефоні показується основне фото.' },
      { k: 'title', type: 'text', label: 'Назва', max: 22 },
      { k: 'sub', type: 'text', label: 'Опис', max: 44 },
      { k: 'btn', type: 'text', label: 'Кнопка', max: 16 },
      { k: 'href', type: 'link', label: 'Куди веде кнопка', hint: 'Якщо в картки є своя сторінка (адреса нижче), кнопка веде на неї.' },
      { k: 'slug', type: 'text', label: 'Адреса сторінки техніки', max: 60, hint: 'Латиницею, наприклад orenda-avtokraniv. Порожньо — сторінки немає. Пункти меню з такою самою назвою теж ведуть на неї.' },
      { k: 'pageTitle', type: 'area', label: 'Сторінка: заголовок', max: 60, rows: 2, hint: BR },
      { k: 'pageSub', type: 'area', label: 'Сторінка: текст під заголовком', max: 140, rows: 3, hint: BR },
      { k: 'pagePhoto', type: 'image', label: 'Сторінка: фото на головному екрані (комп’ютер)', crop: [2800, 1048], hint: 'Якщо немає окремого фото для телефону, там показується середина цього фото.' },
      { k: 'pagePhotoM', type: 'image', label: 'Сторінка: фото на головному екрані (телефон)', crop: [1200, 1200], hint: 'Необов’язково. Якщо порожньо, на телефоні показується основне фото.' },
      { k: 'specsTitle', type: 'area', label: 'Сторінка: заголовок блоку характеристик', max: 50, rows: 2, hint: BR },
      { k: 'specsText', type: 'area', label: 'Сторінка: текст біля заголовка характеристик', max: 140, rows: 3, hint: BR },
      { k: 'tipsText', type: 'area', label: 'Сторінка: текст біля заголовка «Що врахувати?»', max: 100, rows: 2, hint: BR + ' На телефоні переноси не діють.' },
      { k: 'tipsPhoto', type: 'image', label: 'Сторінка: фото в блоці «Що врахувати?» (комп’ютер)', crop: [1600, 1200] },
      { k: 'tipsPhotoM', type: 'image', label: 'Сторінка: фото в блоці «Що врахувати?» (телефон)', crop: [800, 600], hint: 'Необов’язково. Якщо порожньо, на телефоні показується основне фото.' },
      { k: 'tips', type: 'list', label: 'Сторінка: що врахувати', min: 3, max: 3, fixed: true, itemTitle: 'title', itemName: 'питання', hint: 'Іконки стоять за порядком питань. Відкритим спочатку показується перше питання.', fields: [
        { k: 'title', type: 'text', label: 'Питання', max: 45 },
        { k: 'text', type: 'area', label: 'Відповідь', max: 180, rows: 3 }
      ] },
      { k: 'tipsCta', type: 'text', label: 'Сторінка: текст на темній кнопці під питаннями', max: 50 },
      { k: 'jobsText', type: 'area', label: 'Сторінка: текст біля заголовка «Для яких робіт?»', max: 140, rows: 3, hint: 'До 140 знаків, 3 рядки. Переносіть рядки клавішею Enter: найдовший рядок стає по правому краю блоку. Гарно, коли другий рядок найдовший, а третій трохи коротший за перший. На телефоні переноси не діють.' },
      { k: 'jobs', type: 'list', label: 'Сторінка: для яких робіт', min: 4, max: 4, fixed: true, itemTitle: 'title', itemName: 'пункт', hint: 'Малюнки стоять за порядком пунктів. Номер [01]–[04] ставиться сам.', fields: [
        { k: 'label', type: 'text', label: 'Підпис зверху', max: 20 },
        { k: 'title', type: 'text', label: 'Назва', max: 40 },
        { k: 'text', type: 'area', label: 'Опис', max: 120, rows: 2 }
      ] },
      { k: 'specsItems', type: 'list', label: 'Сторінка: характеристики', min: 0, max: 3, itemTitle: 'label', itemName: 'характеристику', hint: 'Блок з’являється другим на сторінці техніки, коли тут є хоча б одна характеристика. Кнопка в ньому та сама, що в блоці «Техніка».', fields: [
        { k: 'photo', type: 'image', label: 'Фото для комп’ютера', crop: [1240, 1054] },
        { k: 'photoM', type: 'image', label: 'Фото для телефону', crop: [800, 680], hint: 'Необов’язково. Якщо порожньо, на телефоні показується основне фото.' },
        { k: 'label', type: 'text', label: 'Назва', max: 30 },
        { k: 'value', type: 'text', label: 'Значення', max: 24 }
      ] }
    ] }
  ] },
  { id: 'jobs', title: 'Блок «Для яких робіт?» на сторінках техніки', anchor: '#jobs', toggle: true, fields: [
    { k: 'title', type: 'area', label: 'Заголовок', max: 50, rows: 2, hint: BR + ' Текст і пункти для кожної техніки — у блоці «Техніка», у картці потрібної техніки.' }
  ] },
  { id: 'tips', title: 'Блок «Що врахувати?» на сторінках техніки', anchor: '#tips', toggle: true, fields: [
    { k: 'title', type: 'area', label: 'Заголовок', max: 50, rows: 2, hint: BR + ' Питання, фото й текст для кожної техніки — у блоці «Техніка», у картці потрібної техніки.' },
    { k: 'btn', type: 'text', label: 'Салатовий текст на темній кнопці', max: 40, hint: 'Кнопка веде до форми заявки внизу сторінки. Знак »» додається сам.' }
  ] },
  { id: 'how', title: 'З нами ви можете бути спокійні', anchor: '#about', toggle: true, fields: [
    { k: 'title', type: 'area', label: 'Заголовок', max: 50, rows: 2, hint: BR },
    { k: 'sub', type: 'area', label: 'Текст під заголовком', max: 140, rows: 3, hint: BR },
    { k: 'steps', type: 'list', label: 'Етапи', min: 2, max: 6, itemTitle: 'title', itemName: 'етап',
      minHint: 'Гак крана опускається між етапами, тому їх має бути щонайменше два.', fields: [
      { k: 'title', type: 'text', label: 'Назва', max: 30, hint: 'Номер (01, 02…) ставиться сам.' },
      { k: 'text', type: 'area', label: 'Опис', max: 170, rows: 3 }
    ] }
  ] },
  { id: 'about', title: 'Про нас', anchor: '#about-us', toggle: true, fields: [
    { k: 'photo', type: 'image', label: 'Фото для комп’ютера', crop: [1600, 1200] },
    { k: 'photoM', type: 'image', label: 'Фото для телефону', crop: [1200, 1200], hint: 'Необов’язково. Якщо порожньо, на телефоні показується основне фото.' },
    { k: 'title', type: 'area', label: 'Заголовок', max: 70, rows: 2, hint: BR },
    { k: 'paragraphs', type: 'list', label: 'Абзаци тексту', min: 1, max: 3, itemTitle: 'text', itemName: 'абзац', fields: [
      { k: 'text', type: 'area', label: 'Текст', max: 320, rows: 4 }
    ] },
    { k: 'btn', type: 'text', label: 'Кнопка', max: 24 },
    { k: 'btnHref', type: 'link', label: 'Куди веде кнопка' },
    { k: 'facts', type: 'list', label: 'Цифри', min: 4, max: 4, fixed: true, itemTitle: 'num', itemName: 'цифру', fields: [
      { k: 'num', type: 'text', label: 'Число', max: 6, hint: 'Якщо тут лише цифри, число рахується від нуля, коли блок з’являється.' },
      { k: 'suffix', type: 'text', label: 'Знак після числа', max: 2, hint: 'Наприклад + або %.' },
      { k: 'label', type: 'text', label: 'Підпис', max: 40 }
    ] }
  ] },
  { id: 'form', title: 'Форма заявки', anchor: '#contacts', fields: [
    { k: 'title', type: 'area', label: 'Заголовок', max: 70, rows: 2, hint: BR },
    { k: 'nameLabel', type: 'text', label: 'Підпис поля імені', max: 30 },
    { k: 'namePh', type: 'text', label: 'Підказка в полі імені', max: 40 },
    { k: 'phoneLabel', type: 'text', label: 'Підпис поля телефону', max: 30 },
    { k: 'btn', type: 'text', label: 'Кнопка', max: 24 },
    { k: 'consent', type: 'text', label: 'Текст під кнопкою', max: 60 },
    { k: 'consentLink', type: 'text', label: 'Посилання в тексті під кнопкою', max: 40, hint: 'Веде на сторінку політики конфіденційності з розділу «Контакти».' },
    { k: 'ok', type: 'text', label: 'Повідомлення після відправки', max: 90 }
  ] },
  { id: 'header', title: 'Меню вгорі', anchor: '#home', fields: [
    { k: 'nav', type: 'list', label: 'Пункти меню', min: 2, max: 7, itemTitle: 'label', itemName: 'пункт', fields: [
      { k: 'label', type: 'text', label: 'Назва', max: 16 },
      { k: 'href', type: 'link', label: 'Куди веде' }
    ] },
    { k: 'cta', type: 'text', label: 'Кнопка праворуч', max: 20 },
    { k: 'ctaHref', type: 'link', label: 'Куди веде кнопка' }
  ] },
  { id: 'footer', title: 'Низ сайту', anchor: '#contacts', fields: [
    { k: 'nav', type: 'list', label: 'Пункти меню', min: 7, max: 7, fixed: true, itemTitle: 'label', itemName: 'пункт',
      minHint: 'На телефоні меню складається у дві колонки під сім пунктів.', fields: [
      { k: 'label', type: 'text', label: 'Назва', max: 16 },
      { k: 'href', type: 'link', label: 'Куди веде' }
    ] },
    { k: 'phoneLabel', type: 'text', label: 'Підпис над телефоном', max: 24 },
    { k: 'contactsLabel', type: 'text', label: 'Заголовок адреси', max: 20 },
    { k: 'scheduleLabel', type: 'text', label: 'Заголовок графіка', max: 20 },
    { k: 'socialsLabel', type: 'text', label: 'Заголовок соцмереж', max: 20 }
  ] },
  { id: 'site', title: 'Контакти і соцмережі', anchor: '#contacts', fields: [
    { k: 'phone', type: 'text', label: 'Телефон', max: 24, hint: 'Показується внизу сайту і в пошуковій видачі. Viber і WhatsApp не змінюються самі: перевірте їх нижче.' },
    { k: 'address', type: 'area', label: 'Адреса', max: 60, rows: 2 },
    { k: 'email', type: 'text', label: 'Імейл', max: 40, hint: 'Показується внизу сайту під адресою. Порожнє поле — імейл не показується.' },
    { k: 'schedule', type: 'text', label: 'Графік роботи', max: 30, hint: 'Формат «Пн–Нд, 10:00–19:00» потрапляє і в Google.' },
    { k: 'socials', type: 'list', label: 'Соцмережі', min: 5, max: 5, fixed: true, itemTitle: 'k', itemName: 'соцмережу', fields: [
      { k: 'show', type: 'toggle', label: 'Показувати' },
      { k: 'url', type: 'link', label: 'Посилання', free: true }
    ] },
    { k: 'marquee', type: 'text', label: 'Бігучий рядок', max: 24 },
    { k: 'copyright', type: 'text', label: 'Копірайт', max: 40 },
    { k: 'policyLabel', type: 'text', label: 'Назва політики конфіденційності', max: 40 },
    { k: 'policyUrl', type: 'link', label: 'Посилання на політику', free: true },
    { k: 'offerLabel', type: 'text', label: 'Назва публічної оферти', max: 40 },
    { k: 'offerUrl', type: 'link', label: 'Посилання на оферту', free: true }
  ] },
  { id: 'legal', title: 'Політика й оферта', anchor: '#legal', fields: [
    { k: 'policyTitle', type: 'text', label: 'Політика: заголовок', max: 60 },
    { k: 'policyDate', type: 'text', label: 'Політика: дата під заголовком', max: 60 },
    { k: 'policy', type: 'doc', label: 'Політика: текст', max: 20000, hint: 'Порожній рядок — новий абзац. Рядок з «## » на початку — підзаголовок, з «- » — пункт списку.' },
    { k: 'offerTitle', type: 'text', label: 'Оферта: заголовок', max: 60 },
    { k: 'offerDate', type: 'text', label: 'Оферта: дата під заголовком', max: 60 },
    { k: 'offer', type: 'doc', label: 'Оферта: текст', max: 20000, hint: 'Порожній рядок — новий абзац. Рядок з «## » на початку — підзаголовок, з «- » — пункт списку.' }
  ] },
  { id: 'cityTpl', title: 'Шаблон сторінок міст', anchor: '#home', fields: [
    { k: 'pill', type: 'text', label: 'Плашка з локацією', max: 70, hint: TPL },
    { k: 'title', type: 'area', label: 'Заголовок', max: 70, rows: 2, hint: TPL + ' ' + BR },
    { k: 'sub', type: 'area', label: 'Текст під заголовком', max: 160, rows: 3, hint: TPL },
    { k: 'about', type: 'area', label: 'Перший абзац у блоці «Про нас»', max: 340, rows: 4, hint: TPL },
    { k: 'address', type: 'area', label: 'Адреса внизу сайту', max: 70, rows: 2, hint: 'Замість {місто} підставиться «Стрий», замість {область} — «Львівська область».' },
    { k: 'listLink', type: 'text', label: 'Посилання на список міст унизу сайту', max: 40, hint: 'Стоїть поруч із політикою та офертою і веде на сторінку /mista. Порожньо — посилання немає.' },
    { k: 'listTitle', type: 'text', label: 'Сторінка «Міста»: заголовок', max: 60 },
    { k: 'listIntro', type: 'area', label: 'Сторінка «Міста»: текст під заголовком', max: 240, rows: 3 }
  ] }
];

export const CITY_FIELDS = [
  { k: 'show', type: 'toggle', label: 'Показувати на сайті', hint: 'Поки вимкнено, сторінки немає в пошуку і в списках міст.' },
  { k: 'name', type: 'text', label: 'Назва', max: 40 },
  { k: 'loc', type: 'text', label: 'Як пишеться з «у/в»', max: 50, hint: 'Наприклад «у Стрию», «в Ужгороді». Підставляється в заголовки замість {у місті}.' },
  { k: 'oblast', type: 'select', label: 'Область', options: OBLASTS.map(o => [o.slug, o.name]) },
  { k: 'district', type: 'text', label: 'Район', max: 40, hint: 'Необов’язково.' },
  { k: 'slug', type: 'text', label: 'Адреса сторінки', max: 80, hint: 'Латиницею, створюється з назви.' },
  { k: 'h1', type: 'area', label: 'Свій заголовок', max: 70, rows: 2, hint: 'Необов’язково. Якщо порожньо, береться із шаблону.' },
  { k: 'text', type: 'area', label: 'Свій текст про місто', max: 600, rows: 5, hint: 'Необов’язково, але дуже бажано: унікальний текст допомагає сторінці в Google. Стає другим абзацом у «Про нас».' }
];
export const CITY_MAX = 5000;

/* ---------- Безпечні значення ---------- */
const decodeEnt = s => s.replace(/&#x?([0-9a-f]+);?/gi, (m, n) => { const c = parseInt(n, /x/i.test(m) ? 16 : 10); return isFinite(c) ? String.fromCharCode(c) : ''; })
  .replace(/&(colon|tab|newline);?/gi, (m, n) => ({ colon: ':', tab: '\t', newline: '\n' })[n.toLowerCase()]);
export function safeUrl(u, free) {
  u = String(u ?? '').trim().slice(0, 500);
  if (!u) return '#';
  const probe = decodeEnt(u).replace(/[\u0000- \u007f- ]/g, '').toLowerCase();
  if (/^[#/]/.test(probe) && !probe.startsWith('//')) return u;
  const m = probe.match(/^([a-z][a-z0-9+.-]*):/);
  if (!m) return free ? 'https://' + u.replace(/^\/+/, '') : '#';
  return ['http', 'https', 'tel', 'mailto', 'viber'].includes(m[1]) ? u : '#';
}
const MEDIA_RE = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[\w./-]+$/i;
export function safeImg(u) {
  u = String(u ?? '').trim();
  if (/^\/(assets|uploads|media)\/[\w./-]+$/.test(u) && !u.includes('..')) return u;
  if (MEDIA_RE.test(u)) return u;
  return '';
}
const str = (v, max) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, max || 200);

function cleanFields(fields, src, def) {
  const out = {};
  src = src && typeof src === 'object' ? src : {};
  for (const f of fields) {
    const v = src[f.k], d = def ? def[f.k] : undefined;
    if (f.type === 'list') {
      let arr = Array.isArray(v) ? v : (Array.isArray(d) ? d : []);
      arr = arr.slice(0, f.max).map((it, i) => ({ ...(f.fixed && d && d[i] && 'k' in d[i] && !f.fields.some(x => x.k === 'k') ? { k: d[i].k } : {}), ...cleanFields(f.fields, it, Array.isArray(d) ? d[i] || d[0] : null) }));
      if (arr.length < f.min && Array.isArray(d)) arr = arr.concat(d.slice(arr.length, f.min).map(x => cleanFields(f.fields, x, x)));
      out[f.k] = arr;
    } else if (f.type === 'toggle') out[f.k] = v === undefined ? (d === undefined ? true : !!d) : !!v;
    else if (f.type === 'link') out[f.k] = safeUrl(v === undefined ? d : v, f.free);
    else if (f.type === 'image') out[f.k] = safeImg(v === undefined ? d : v) || safeImg(d) || '';
    else if (f.type === 'select') out[f.k] = f.options.some(o => o[0] === v) ? v : (d ?? f.options[0][0]);
    else out[f.k] = str(v === undefined ? d : v, f.max);
  }
  return out;
}

let seq = 0;
export const newId = () => Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

export function cleanCity(c) {
  const o = cleanFields(CITY_FIELDS, c, { show: false, featured: false, oblast: 'lvivska-oblast' });
  o.id = /^[\w-]{1,40}$/.test(c && c.id) ? c.id : newId();
  o.slug = slugify(o.slug || o.name) || o.id;
  const lat = +c?.lat, lng = +c?.lng;
  if (isFinite(lat) && isFinite(lng) && c?.lat !== '' && c?.lat != null) { o.lat = Math.round(lat * 1e5) / 1e5; o.lng = Math.round(lng * 1e5) / 1e5; }
  return o;
}

// Нормалізує будь-який документ: невідомі ключі відкидаються, відсутні беруться з defaults,
// довжини обрізаються, посилання і картинки перевіряються. Викликається при читанні і при збереженні.
// Старі тексти з Львовом на головній, які версія 2 замінює на «по всій Україні» (лише якщо їх не змінювали).
const norm = t => String(t ?? '').replace(/&nbsp;|\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const V1 = {
  address: 'м.Львів, та Львівська область',
  pill: 'Працюємо у м.Львові та Львівській області',
  about: 'VaboTrans — компанія з оренди спецтехніки у Львові та по всій Україні. Надаємо автокрани, екскаватори та підйомники з досвідченими операторами для будівництва, монтажу, земляних і висотних робіт.',
  homeTitle: 'Працюємо по всій Україні',
  regionTitle: 'Міста, де ми працюємо'
};
function upgrade(doc) {
  const v = +doc.v || 1;
  if (v >= SCHEMA_VERSION) return doc;
  doc = JSON.parse(JSON.stringify(doc));
  if (v < 4) upgrade4(doc, v);
  if (v < 5) upgrade5(doc);
  if (v < 6) upgrade6(doc);
  if (v < 7 && doc.cityTpl && norm(doc.cityTpl.address) === '{місто}, та {область}') doc.cityTpl.address = DEFAULTS.cityTpl.address;
  // версія 8: нове головне фото сторінки автовишок (вантажівка з вишкою)
  if (v < 8) (doc.equipment?.cards || []).forEach(c => { if (c.pagePhoto === '/assets/img/hero-avtovyshky.webp') c.pagePhoto = '/assets/img/hero-avtovyshky-2.webp'; });
  // версія 9: «По всій Україні» у футері в один рядок
  if (v < 9 && doc.site && String(doc.site.address).replace(/\s+/g, ' ').trim() === 'По всій Україні') doc.site.address = DEFAULTS.site.address;
  // версія 10: довший підпис картки автовишок
  if (v < 10) (doc.equipment?.cards || []).forEach(c => { if (c.slug === 'orenda-avtovyshok' && norm(c.sub) === 'Для робіт на висоті') c.sub = 'Для монтажних робіт на висоті'; });
  // версія 11: новий номер телефону скрізь, і в посиланнях Viber / WhatsApp
  if (v < 11 && doc.site) {
    if (String(doc.site.phone).replace(/\D/g, '') === '380672145839') doc.site.phone = DEFAULTS.site.phone;
    (doc.site.socials || []).forEach(x => { if (typeof x.url === 'string') x.url = x.url.replace(/380672145839/g, '380972303535'); });
  }
  return doc;
}
function upgrade4(doc, v) {
  // версія 3: посилання на сторінки політики й оферти замість «#»
  if (doc.site && /^#?$/.test(String(doc.site.policyUrl ?? '').trim())) doc.site.policyUrl = DEFAULTS.site.policyUrl;
  if (doc.site && /^#?$/.test(String(doc.site.offerUrl ?? '').trim())) doc.site.offerUrl = DEFAULTS.site.offerUrl;
  if (doc.cityTpl && norm(doc.cityTpl.pill) === 'Працюємо {у місті} та околицях') doc.cityTpl.pill = DEFAULTS.cityTpl.pill;
  if (v >= 2) return;
  if (doc.site && norm(doc.site.address) === V1.address) doc.site.address = DEFAULTS.site.address;
  if (doc.hero && norm(doc.hero.pill) === V1.pill) doc.hero.pill = DEFAULTS.hero.pill;
  const p0 = doc.about?.paragraphs?.[0];
  if (p0 && norm(p0.text) === V1.about) p0.text = DEFAULTS.about.paragraphs[0].text;
  if (!Array.isArray(doc.cities) || !doc.cities.length) doc.cities = DEFAULTS.cities;
}
// Версія 5: «Підйомники» стають «Автовишками» (назви, тексти, сторінка й адреса).
const LIFT = [[/Автовишки та(&nbsp;|\u00a0| )підйомники для робіт \n?на(&nbsp;|\u00a0| )висоті /g, 'Автовишки для робіт на&nbsp;висоті \n'], [/Автовишки та(&nbsp;|\u00a0| )підйомники/g, 'Автовишки'], [/Підйомників/g, 'Автовишок'], [/підйомників/g, 'автовишок'], [/Підйомники/g, 'Автовишки'], [/підйомники/g, 'автовишки'], [/Підйомник/g, 'Автовишку'], [/підйомник/g, 'автовишку']];
function relift(x) {
  if (typeof x === 'string') return LIFT.reduce((t, [re, to]) => t.replace(re, to), x);
  if (Array.isArray(x)) return x.map(relift);
  if (x && typeof x === 'object') { for (const k of Object.keys(x)) x[k] = relift(x[k]); return x; }
  return x;
}
function upgrade5(doc) {
  for (const k of Object.keys(doc)) if (k !== 'cities' && k !== 'oblasts') doc[k] = relift(doc[k]);
  (doc.equipment?.cards || []).forEach(c => {
    if (c.slug === 'orenda-pidiomnykiv') { c.slug = 'orenda-avtovyshok'; if (typeof c.pageSub === 'string') c.pageSub = c.pageSub.replace(/висоті \n(з.{1,6}оператором) \[т\]прямо/, 'висоті \n$1 прямо'); }
    if (c.photo === '/assets/img/card-3.jpg') c.photo = '/assets/img/card-avtovyshky.jpg';
    if (c.pagePhoto === '/assets/img/hero-pidiomnyky.webp') c.pagePhoto = '/assets/img/hero-avtovyshky.webp';
  });
}

// Версія 6: додано міста Броди й Жовква (якщо їх ще немає).
function upgrade6(doc) {
  if (!Array.isArray(doc.cities)) doc.cities = [];
  for (const id of ['brody', 'zhovkva']) {
    const c = DEFAULTS.cities.find(x => x.id === id);
    if (!doc.cities.some(x => x.id === id || x.slug === c.slug)) doc.cities.push({ ...c });
  }
}

export function clean(doc) {
  doc = doc && typeof doc === 'object' ? upgrade(doc) : {};
  const out = { v: SCHEMA_VERSION };
  for (const s of SECTIONS) {
    const fields = s.toggle ? [{ k: 'show', type: 'toggle' }, ...s.fields] : s.fields;
    out[s.id] = cleanFields(fields, doc[s.id], DEFAULTS[s.id]);
  }
  // поля, яких немає в адмінці, але які потрібні сайту
  out.site.name = str(doc.site?.name ?? DEFAULTS.site.name, 40);
  out.site.brand = str(doc.site?.brand ?? DEFAULTS.site.brand, 40);
  out.site.city = DEFAULTS.site.city; out.site.region = DEFAULTS.site.region;
  out.site.socials = out.site.socials.map((s, i) => ({ ...s, k: DEFAULTS.site.socials[i].k }));
  // сторінки техніки: адреса латиницею, унікальна, не збігається з розділом міст
  const used = new Set(['orenda-spetstekhniky', 'mista', 'polityka-konfidentsiinosti', 'publichna-oferta', 'admin', 'api', 'assets', 'shared', 'media']);
  out.equipment.cards.forEach(c => {
    let sl = slugify(c.slug);
    if (sl) { let k = sl, n = 2; while (used.has(k)) k = sl + '-' + n++; sl = k; used.add(sl); }
    c.slug = sl;
  });
  // міста: коротка адреса (/lviv), унікальна на весь сайт; однакові назви в різних областях отримують назву області (/mykolaiv-lvivska)
  OBLASTS.forEach(o => { if (o.slug !== 'kyiv') used.add(o.slug); });
  out.cities = (Array.isArray(doc.cities) ? doc.cities : []).slice(0, CITY_MAX).map(cleanCity).filter(c => {
    if (!c.name) return false;
    if (used.has(c.slug)) {
      const base = c.slug + '-' + c.oblast.replace(/-oblast$/, '');
      let k = base, n = 2;
      while (used.has(k)) k = base + '-' + n++;
      c.slug = k;
    }
    used.add(c.slug); return true;
  });
  return out;
}
export const migrate = clean;
