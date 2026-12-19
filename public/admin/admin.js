// Адмінка VaboTrans. Без фреймворків. Усі значення з даних виводяться через textContent / value,
// а перегляд рендериться тим самим кодом, що й сайт (shared/render.js).
import { SECTIONS, CITY_FIELDS, ANCHORS, clean, cleanCity, newId, safeUrl } from '/shared/schema.js';
import { render, resolve } from '/shared/render.js';
import { OBLASTS, oblastBySlug, slugify, guessLoc, cityPath, HUB } from '/shared/geo.js';

/* ================= утиліти ================= */
// replaceChildren без «null» у тексті, коли частина розмітки умовна
const _rc = Element.prototype.replaceChildren;
Element.prototype.replaceChildren = function (...k) { return _rc.apply(this, k.flat(9).filter(x => x != null && x !== false)); };
const $ = (s, r = document) => r.querySelector(s);
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
const clone = o => JSON.parse(JSON.stringify(o));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const kb = n => n > 1024 * 1024 ? (n / 1024 / 1024).toFixed(1).replace('.', ',') + ' МБ' : Math.max(1, Math.round(n / 1024)) + ' КБ';
const when = t => t ? new Date(t).toLocaleString('uk-UA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
const ICON = {
  up: 'M12 19V5M5 12l7-7 7 7', down: 'M12 5v14M19 12l-7 7-7-7', copy: 'M8 8h12v12H8zM4 16V4h12', del: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  open: 'M6 9l6 6 6-6', ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6'
};
const ico = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.innerHTML = `<path d="${ICON[n]}"/>`; return s; };

async function api(a, { method = 'GET', body, raw, query = '' } = {}) {
  const r = await fetch(`/api/admin/${a}${query}`, {
    method, credentials: 'same-origin', cache: 'no-store',
    headers: raw ? { 'Content-Type': 'application/octet-stream' } : body ? { 'Content-Type': 'application/json' } : {},
    body: raw || (body ? JSON.stringify(body) : undefined)
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && a !== 'login') { S.me = null; boot(); throw new Error('Сесія завершилась, увійдіть знову'); }
  if (!r.ok) throw new Error(j.error || 'Помилка ' + r.status);
  return j;
}

/* ================= стан ================= */
const S = {
  me: null, owner: false, pub: null, pubAt: 0, doc: null, hist: [],
  view: 'hero', device: localStorage.getItem('vt-device') || 'desktop', pvRoute: null, pvVersion: null,
  cityEdit: null, cityQ: '', cityObl: '', cityPage: 0, open: {}, saving: false, savedAt: 0
};
const dirty = () => !same(S.doc, S.pub);
const SECTION_LABEL = Object.fromEntries(SECTIONS.map(s => [s.id, s.title]));
function changedSections(a, b) {
  const out = SECTIONS.filter(s => !same(a[s.id], b[s.id])).map(s => s.title);
  if (!same(a.cities, b.cities)) out.push('Міста');
  return out;
}

/* ================= тости й діалоги ================= */
function toast(msg, { undo, err, ms = 6000 } = {}) {
  let box = $('.toasts'); if (!box) document.body.append(box = h('div', { class: 'toasts' }));
  const t = h('div', { class: 'toast' + (err ? ' is-err' : '') }, h('span', null, msg));
  if (undo) t.append(h('button', { onclick: () => { t.remove(); undo(); } }, 'Повернути'));
  box.append(t); setTimeout(() => t.remove(), undo ? 8000 : ms);
}
function modal(title, body, actions, wide) {
  const m = h('div', { class: 'mod', onclick: e => { if (e.target === m && !actions.sticky) m.remove(); } },
    h('div', { class: 'mod__c' + (wide ? ' is-wide' : '') }, h('h3', null, title), body,
      h('div', { class: 'mod__a' }, (actions.list || actions).map(([label, fn, cls]) => h('button', { class: 'b ' + (cls || 'b--ghost'), onclick: async () => { if ((await fn?.()) !== false) m.remove(); } }, label)))));
  document.body.append(m);
  return m;
}
const confirmDel = (what, fn) => modal('Ви впевнені?', h('p', null, `Видалити ${what}?`), [['Ні'], ['Так', fn, 'b--dark']]);

/* ================= вхід ================= */
async function boot() {
  const app = $('#app');
  try {
    const me = await fetch('/api/admin/me', { credentials: 'same-origin', cache: 'no-store' });
    if (me.ok) { const j = await me.json(); if (j.email) { S.me = j.email; S.owner = j.owner; return start(); } }
  } catch {}
  const cfg = await fetch('/api/admin/config', { cache: 'no-store' }).then(r => r.json()).catch(() => ({}));
  const err = h('p', { class: 'login__err' });
  const g = h('div', { class: 'login__g' });
  app.replaceChildren(h('div', { class: 'login' }, h('div', { class: 'login__card' },
    h('img', { src: '/assets/img/logo.svg', alt: 'Vabo Logistics' }),
    h('h1', null, 'Вхід в адмінку'),
    h('p', null, 'Увійдіть через Google-акаунт, якому надано доступ.'),
    g, err,
    cfg.dev ? h('form', { class: 'login__dev', onsubmit: async e => {
      e.preventDefault();
      try { await api('login', { method: 'POST', body: { dev: true, email: e.target.email.value } }); boot(); } catch (x) { err.textContent = x.message; }
    } }, h('p', null, 'Локальний вхід (лише для розробки)'), h('input', { class: 'in', name: 'email', value: 'owner@example.com' }), h('button', { class: 'b b--ghost' }, 'Увійти')) : null)));
  if (!cfg.clientId) { if (!cfg.dev) err.textContent = 'Вхід через Google ще не налаштовано (немає Client ID).'; return; }
  await new Promise((res, rej) => { if (window.google?.accounts) return res(); const s = h('script', { src: 'https://accounts.google.com/gsi/client', async: true }); s.onload = res; s.onerror = rej; document.head.append(s); })
    .catch(() => { err.textContent = 'Не вдалося завантажити вхід Google. Перевірте інтернет.'; });
  if (!window.google?.accounts) return;
  google.accounts.id.initialize({ client_id: cfg.clientId, ux_mode: 'popup', callback: async r => {
    err.textContent = '';
    try { await api('login', { method: 'POST', body: { credential: r.credential } }); boot(); } catch (x) { err.textContent = x.message; }
  } });
  google.accounts.id.renderButton(g, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', locale: 'uk', width: 300 });
}

/* ================= головний екран адмінки ================= */
let cssText = '';
async function start() {
  const [st, css] = await Promise.all([api('state'), fetch('/styles.css', { cache: 'no-cache' }).then(r => r.text())]);
  cssText = css;
  S.pub = st.published.doc; S.pubAt = st.published.at; S.hist = st.history; S.owner = st.owner;
  S.doc = st.draft ? st.draft.doc : clone(S.pub);
  layout();
  if (st.draft && dirty()) {
    const list = changedSections(S.doc, S.pub);
    modal('Є неопубліковані зміни', h('div', null, h('p', null, `Чернетка від ${when(st.draft.at)}${st.draft.by && st.draft.by !== S.me ? ' (' + st.draft.by + ')' : ''}. Змінено:`), h('ul', null, list.map(x => h('li', null, x)))),
      [['Скасувати зміни', discard], ['Переглянути', () => { const first = SECTIONS.find(s => !same(S.doc[s.id], S.pub[s.id])); go(first ? first.id : 'cities'); }], ['Опублікувати', doPublish, 'b--lime']]);
  }
}

function layout() {
  const app = $('#app');
  app.replaceChildren(h('div', { class: 'app' + (S.showPv ? ' show-pv' : '') },
    h('header', { class: 'top' },
      h('img', { class: 'top__logo', src: '/assets/img/logo.svg', alt: '' }),
      h('div', { class: 'top__title' }, 'Адмінка', h('span', { class: 'st', id: 'st' })),
      h('a', { class: 'b b--ghost b--sm', href: '/', target: '_blank', rel: 'noopener' }, 'Сайт ', ico('ext')),
      h('button', { class: 'b b--ghost b--sm mob-only', onclick: () => { S.showPv = true; $('.app').classList.add('show-pv'); paint(true); } }, 'Перегляд'),
      h('button', { class: 'b b--ghost', id: 'discard', onclick: discard }, 'Скасувати зміни'),
      h('button', { class: 'b b--lime', id: 'publish', onclick: doPublish }, 'Опублікувати'),
      h('span', { class: 'top__user', title: S.me }, S.me),
      h('button', { class: 'b b--ghost b--sm', onclick: logout }, 'Вийти')),
    h('nav', { class: 'side', id: 'side' }),
    h('main', { class: 'ed', id: 'ed' }),
    h('section', { class: 'pv' + (S.device === 'phone' ? ' is-phone' : ''), id: 'pv' },
      h('div', { class: 'pv__bar' },
        h('div', { class: 'seg' }, [['desktop', 'Комп’ютер'], ['phone', 'Телефон']].map(([k, l]) => h('button', { class: S.device === k ? 'is-on' : '', onclick: () => { S.device = k; localStorage.setItem('vt-device', k); $('#pv').classList.toggle('is-phone', k === 'phone'); $$seg(); fit(); } }, l))),
        h('select', { class: 'in', id: 'pvpage', style: 'height:34px;width:auto;flex:1', onchange: e => { S.pvRoute = e.target.value; paint(true); } }),
        h('button', { class: 'b b--ghost b--sm pv__close', onclick: () => { S.showPv = false; $('.app').classList.remove('show-pv'); } }, 'Закрити')),
      h('div', { id: 'pvban' }),
      h('div', { class: 'pv__stage', id: 'stage' }, h('iframe', { class: 'pv__frame', title: 'Перегляд' }), h('iframe', { class: 'pv__frame is-back', title: 'Перегляд' })))));
  side(); editor(); status(); pvPages(); paint(true);
  new ResizeObserver(fit).observe($('#stage'));
}
function $$seg() { document.querySelectorAll('.seg button').forEach((b, i) => b.classList.toggle('is-on', (i === 0) === (S.device === 'desktop'))); }

function side() {
  const nav = $('#side');
  const btn = (id, label, extra) => h('button', { class: S.view === id ? 'is-on' : '', onclick: () => go(id) }, h('span', null, label), extra);
  // блоки пронумеровані в тому порядку, як ідуть на сторінці; натискання прокручує перегляд до блоку
  const nb = (id, n, name, extra, key = id) => h('button', { class: S.view === id && (S.navKey || id) === key ? 'is-on' : '', onclick: () => go(id, key) }, h('span', { class: 'side__n' }, h('b', null, n), h('small', null, name)), extra);
  const mark = id => !same(S.doc[id], S.pub[id]) ? h('i', { class: 'dot', title: 'Є неопубліковані зміни' }) : (S.doc[id]?.show === false ? h('span', { class: 'off' }, 'вимк.') : null);
  nav.replaceChildren(
    h('h4', null, 'Головна сторінка'),
    ...HOME_BLOCKS.map(([id, name], i) => nb(id, 'Блок ' + (i + 1), name, mark(id))),
    h('h4', null, 'Сторінки техніки'),
    nb('equipment', 'Блоки 1–2', 'Головний екран і характеристики', null, 'eq-page'),
    nb('jobs', 'Блок 3', 'Для яких робіт?', mark('jobs')),
    nb('tips', 'Блок 4', 'Що врахувати?', mark('tips')),
    h('h4', null, 'Загальне'),
    btn('site', SECTION_LABEL.site, mark('site')),
    btn('legal', SECTION_LABEL.legal, mark('legal')),
    h('h4', null, 'Сторінки міст'),
    btn('cities', `Міста (${S.doc.cities.length})`, !same(S.doc.cities, S.pub.cities) ? h('i', { class: 'dot' }) : null),
    btn('cityTpl', SECTION_LABEL.cityTpl, mark('cityTpl')),
    h('h4', null, 'Сервіс'),
    btn('media', 'Медіатека'), btn('history', 'Історія публікацій'), btn('admins', 'Адміністратори'));
}
const HOME_BLOCKS = [['header', 'Меню вгорі'], ['hero', 'Головний екран'], ['equipment', 'Техніка'], ['how', 'З нами ви можете бути спокійні'], ['about', 'Про нас'], ['form', 'Форма заявки'], ['footer', 'Низ сайту']];
// куди прокручувати перегляд для кожного блоку
const PV_ANCHOR = { header: '#home', hero: '#home', equipment: '#equipment', how: '#about', about: '#about-us', form: '#contacts', footer: '.ff__mid', jobs: '#jobs', tips: '#tips', site: '.ff__mid' };
function go(id, key) {
  S.view = id; S.navKey = key || id; S.cityEdit = null;
  if (key === 'eq-page' || id === 'jobs' || id === 'tips') S.pvRoute = S.doc.equipment.cards.findIndex(c => c.slug) >= 0 ? 'eq:' + S.doc.equipment.cards.findIndex(c => c.slug) : 'home';
  else if (HOME_BLOCKS.some(b => b[0] === id)) S.pvRoute = 'home';
  side(); editor(); pvPages();
  scrollAnchor = key === 'eq-page' ? '#home' : PV_ANCHOR[id] || null;
  paint(true); $('#ed').scrollTop = 0;
}

function status() {
  const st = $('#st'); if (!st) return;
  const d = dirty();
  st.className = 'st' + (d ? ' is-dirty' : '');
  st.replaceChildren(h('i'), d ? (S.saving ? 'Зберігаю чернетку…' : 'Є неопубліковані зміни, чернетка збережена') : 'Усе опубліковано');
  $('#publish').disabled = !d; $('#discard').disabled = !d;
}

/* ================= збереження чернетки ================= */
let saveT, lastSent;
function changed(opts = {}) {
  status(); clearTimeout(saveT);
  saveT = setTimeout(saveDraft, 900);
  if (!opts.noSide) side();
  paint();
}
async function saveDraft() {
  const snap = JSON.stringify(S.doc);
  if (snap === lastSent) return;
  S.saving = true; status();
  try {
    if (dirty()) await api('draft', { method: 'PUT', body: { doc: S.doc, base: S.pubAt } });
    else await api('draft', { method: 'DELETE' });
    lastSent = snap;
  } catch (e) { toast('Чернетку не збережено: ' + e.message, { err: true }); }
  S.saving = false; status();
}
window.addEventListener('beforeunload', e => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });

async function doPublish() {
  clearTimeout(saveT);
  const btn = $('#publish'); btn.disabled = true; btn.textContent = 'Публікую…';
  try {
    const r = await api('publish', { method: 'POST', body: { doc: S.doc } });
    S.pub = r.published.doc; S.pubAt = r.published.at; S.hist = r.history; S.doc = clone(S.pub); lastSent = JSON.stringify(S.doc);
    toast('Опубліковано. Зміни вже на сайті.');
  } catch (e) { toast('Не опубліковано: ' + e.message, { err: true }); }
  btn.textContent = 'Опублікувати';
  side(); editor(); status(); paint(true);
}
async function discard() {
  const before = clone(S.doc);
  S.doc = clone(S.pub); S.cityEdit = null;
  side(); editor(); status(); paint(true);
  await saveDraft();
  toast('Зміни скасовано', { undo: () => { S.doc = before; side(); editor(); changed(); } });
}
async function logout() {
  const out = async () => { clearTimeout(saveT); await saveDraft(); await api('logout', { method: 'POST' }).catch(() => {}); S.me = null; boot(); };
  if (dirty()) return modal('Є неопубліковані зміни', h('p', null, 'Їх немає на сайті. Вони збережені в чернетці й чекатимуть на вас при наступному вході.'), [['Залишитися'], ['Опублікувати', doPublish, 'b--lime'], ['Вийти', out, 'b--dark']]);
  out();
}

/* ================= редактор ================= */
function editor() {
  const ed = $('#ed');
  if (S.view === 'cities') return cities(ed);
  if (S.view === 'media') return mediaView(ed);
  if (S.view === 'history') return historyView(ed);
  if (S.view === 'admins') return adminsView(ed);
  const sec = SECTIONS.find(s => s.id === S.view);
  const data = S.doc[sec.id];
  const kids = [h('div', { class: 'ed__h' }, h('h2', null, sec.title))];
  if (sec.id === 'cityTpl') kids.push(h('p', { class: 'ed__note' }, 'Ці тексти підставляються на кожну сторінку міста. Решта блоків береться з головної сторінки.'));
  if (sec.toggle) kids.push(h('div', { class: 'blk' + (data.show ? '' : ' is-off') }, h('div', null, h('b', null, 'Показувати блок'), h('div', { class: 'f__h' }, data.show ? 'Блок є на сайті.' : 'Блок прихований і зникне з сайту після «Опублікувати».')),
    toggle(data.show, v => { data.show = v; editor(); changed(); })));
  kids.push(h('div', { class: 'box' }, fields(sec.fields, data, sec)));
  ed.replaceChildren(...kids);
}

function fields(defs, obj, sec, ctx = {}) {
  return defs.map(f => field(f, obj, sec, ctx));
}
const focusSec = sec => () => { if (sec?.anchor) scrollPreview(sec.anchor); };

function field(f, obj, sec, ctx) {
  const set = v => { obj[f.k] = v; changed({ noSide: true }); side(); };
  const label = (extra) => h('div', { class: 'f__l' }, h('span', null, f.label), extra);
  const hint = f.hint ? h('div', { class: 'f__h' }, f.hint) : null;
  if (f.type === 'text' || f.type === 'area' || f.type === 'doc') {
    const cnt = h('span', { class: 'f__c' });
    const upd = v => { cnt.textContent = `${[...v].length}/${f.max}${f.rows ? ` · рядків ${v.split('\n').length}/${f.rows}` : ''}`; cnt.classList.toggle('is-max', [...v].length >= f.max); };
    const el = h(f.type === 'text' ? 'input' : 'textarea', { class: 'in', maxlength: f.max, rows: f.type === 'doc' ? 22 : f.rows, value: obj[f.k] ?? '', onfocus: () => { if (sec?.id === 'legal') { const r = f.k.startsWith('offer') ? 'legal:offer' : 'legal:policy'; if (S.pvRoute !== r) { S.pvRoute = r; pvPages(); paint(true); } } focusSec(sec)(); },
      oninput: e => {
        let v = e.target.value;
        if (f.rows && v.split('\n').length > f.rows) { v = v.split('\n').slice(0, f.rows).join('\n'); e.target.value = v; }
        upd(v); set(v);
      } });
    upd(el.value);
    return h('label', { class: 'f' }, label(cnt), el, hint);
  }
  if (f.type === 'toggle') return h('div', { class: 'f' }, h('div', { class: 'row', style: 'justify-content:space-between' }, h('span', { class: 'f__l', style: 'margin:0' }, f.label), toggle(obj[f.k], v => set(v))), hint);
  if (f.type === 'select') return h('label', { class: 'f' }, label(), h('select', { class: 'in', onchange: e => set(e.target.value), onfocus: focusSec(sec) }, f.options.map(([v, l]) => h('option', { value: v, selected: obj[f.k] === v }, l))), hint);
  if (f.type === 'link') return linkField(f, obj, sec, set, label, hint);
  if (f.type === 'image') return imageField(f, obj, sec, set, label, hint);
  if (f.type === 'list') return listField(f, obj, sec, ctx);
  return null;
}
function toggle(v, fn) {
  return h('label', { class: 'sw' }, h('input', { type: 'checkbox', checked: v, onchange: e => fn(e.target.checked) }), h('i'));
}
function linkField(f, obj, sec, set, label, hint) {
  const warn = h('div', { class: 'f__w' });
  const check = v => { warn.textContent = v && safeUrl(v, true) === '#' && v !== '#' ? 'Таке посилання не спрацює. Почніть із https:// або tel:' : ''; };
  if (f.free) {
    const el = h('input', { class: 'in', value: obj[f.k] ?? '', maxlength: 500, placeholder: 'https://…', onfocus: focusSec(sec), oninput: e => { check(e.target.value); set(e.target.value); } });
    check(el.value);
    return h('label', { class: 'f' }, label(), el, hint, warn);
  }
  const v = obj[f.k] || '#';
  const isAnchor = ANCHORS.some(a => a[0] === v);
  const custom = h('input', { class: 'in', value: isAnchor ? '' : v, placeholder: 'https://… або tel:+380…', maxlength: 500, style: isAnchor ? 'display:none;margin-top:8px' : 'margin-top:8px',
    oninput: e => { check(e.target.value); set(e.target.value); } });
  const sel = h('select', { class: 'in', onfocus: focusSec(sec), onchange: e => {
    if (e.target.value === '*') { custom.style.display = ''; custom.focus(); set(custom.value || '#'); }
    else { custom.style.display = 'none'; warn.textContent = ''; set(e.target.value); }
  } }, ANCHORS.map(([a, l]) => h('option', { value: a, selected: a === v }, l)), h('option', { value: '*', selected: !isAnchor }, 'Інше посилання…'));
  return h('div', { class: 'f' }, label(), sel, custom, hint, warn);
}

/* ---------- фото ---------- */
function imageField(f, obj, sec, set, label, hint) {
  const [W, H] = f.crop;
  const opt = /M$/.test(f.k); // фото для телефону: необов’язкове
  const pic = h('img', { src: obj[f.k] || '', alt: '' }), empty = h('span', { class: 'im__empty' }, 'Те саме фото, що й для комп’ютера');
  const th = h('div', { class: 'im__th', style: `aspect-ratio:${W}/${H}` }, pic, empty);
  const show = url => { pic.src = url || ''; pic.hidden = !url; empty.hidden = !!url; if (clr) clr.style.display = url ? '' : 'none'; };
  const clr = opt ? h('button', { class: 'b b--ghost b--sm', type: 'button', onclick: () => { set(''); show(''); info.textContent = ''; warn.textContent = ''; } }, 'Прибрати') : null;
  const info = h('div', { class: 'im__ok' }), warn = h('div', { class: 'f__w' });
  const file = h('input', { type: 'file', accept: 'image/*,.heic,.heif', style: 'display:none', onchange: e => { if (e.target.files[0]) take(e.target.files[0]); e.target.value = ''; } });
  async function take(fl) {
    const busy = h('div', { class: 'im__busy' }, 'Стискаю…'); th.append(busy); warn.textContent = ''; info.textContent = '';
    try {
      const r = await processImage(fl, W, H);
      busy.textContent = 'Завантажую…';
      const up = await api('upload', { method: 'POST', raw: r.blob, query: '?name=' + encodeURIComponent(fl.name) });
      show(up.url); set(up.url);
      info.textContent = `Стиснуто з ${kb(fl.size)} до ${kb(r.blob.size)}`;
      if (r.small) warn.textContent = `Фото замале для цього блоку (${r.sw}×${r.sh}), на великому екрані може бути розмитим. Бажано від ${W}×${H}.`;
      else if (r.blob.size > 700 * 1024) warn.textContent = 'Фото все ще важке, сторінка вантажитиметься довше. Спробуйте інше фото.';
    } catch (e) { warn.textContent = e.message; }
    busy.remove();
  }
  th.addEventListener('dragover', e => { e.preventDefault(); th.classList.add('is-drop'); });
  th.addEventListener('dragleave', () => th.classList.remove('is-drop'));
  th.addEventListener('drop', e => { e.preventDefault(); th.classList.remove('is-drop'); const fl = e.dataTransfer.files[0]; if (fl) take(fl); });
  show(obj[f.k]);
  return h('div', { class: 'f', onfocusin: focusSec(sec) }, label(), h('div', { class: 'im' }, th, h('div', null,
    h('div', { class: 'im__b' }, h('button', { class: 'b b--ghost b--sm', type: 'button', onclick: () => { focusSec(sec)(); file.click(); } }, 'Замінити фото'),
      h('button', { class: 'b b--ghost b--sm', type: 'button', onclick: () => pickMedia(url => { show(url); set(url); info.textContent = ''; warn.textContent = ''; }) }, 'З медіатеки'), clr),
    h('div', { class: 'f__h' }, `Фото обріжеться так, як на мініатюрі: ${W}×${H} px. Можна перетягнути файл на мініатюру. Підходить будь-який формат: JPG, PNG, HEIC.`),
    hint, info, warn, file)));
}
let heicLoaded;
async function processImage(fl, W, H) {
  let src = fl;
  if (/heic|heif/i.test(fl.type) || /\.(heic|heif)$/i.test(fl.name)) {
    try { src = await createImageBitmap(fl); } catch {
      heicLoaded ||= new Promise((res, rej) => { const s = h('script', { src: '/admin/vendor/heic2any.min.js' }); s.onload = res; s.onerror = rej; document.head.append(s); });
      await heicLoaded; src = await window.heic2any({ blob: fl, toType: 'image/jpeg', quality: .92 });
    }
  }
  const bmp = src instanceof ImageBitmap ? src : await createImageBitmap(src).catch(() => { throw new Error('Не вдалося відкрити фото. Спробуйте JPG або PNG.'); });
  const sw = bmp.width, sh = bmp.height, k = W / H;
  let cw = sw, ch = sw / k; if (ch > sh) { ch = sh; cw = sh * k; }
  const scale = Math.min(1, W / cw);
  const ow = Math.round(cw * scale), oh = Math.round(ch * scale);
  const c = document.createElement('canvas'); c.width = ow; c.height = oh;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.drawImage(bmp, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, ow, oh);
  const blob = await new Promise(r => c.toBlob(r, 'image/webp', .85));
  if (!blob || blob.type !== 'image/webp') throw new Error('Браузер не вміє стискати фото. Оновіть браузер.');
  return { blob, sw, sh, small: cw < W * .75 };
}

/* ---------- списки ---------- */
function listField(f, obj, sec, ctx) {
  const arr = obj[f.k];
  const key = (ctx.path || sec.id) + '.' + f.k;
  const wrap = h('div', { class: 'f' });
  const draw = () => {
    const items = arr.map((it, i) => {
      const id = key + '.' + i;
      const closed = S.open[id] !== true;
      const titleOf = () => { const t = f.itemTitle === 'k' && it.k && f.k === 'socials' ? it.k[0].toUpperCase() + it.k.slice(1) : String(it[f.itemTitle] ?? '').replace(/\[[кт]\]|\n/g, ' ').trim(); return t || '(порожньо)'; };
      const tEl = h('span', { class: 'it__t' }, titleOf());
      const body = h('div', { class: 'it__b' }, fields(f.fields, it, sec, { path: id }));
      body.addEventListener('input', () => { tEl.textContent = titleOf(); });
      const btns = f.fixed ? [] : [
        h('button', { class: 'ib', title: 'Вище', disabled: i === 0, onclick: e => { e.stopPropagation(); [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; draw(); changed(); } }, ico('up')),
        h('button', { class: 'ib', title: 'Нижче', disabled: i === arr.length - 1, onclick: e => { e.stopPropagation(); [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; draw(); changed(); } }, ico('down')),
        h('button', { class: 'ib', title: 'Дублювати', disabled: arr.length >= f.max, onclick: e => { e.stopPropagation(); arr.splice(i + 1, 0, clone(it)); draw(); changed(); } }, ico('copy')),
        h('button', { class: 'ib', title: 'Видалити', onclick: e => {
          e.stopPropagation();
          if (arr.length <= f.min) return modal('Не можна видалити', h('p', null, f.minHint || `Тут має бути щонайменше ${f.min}. Змініть наявний пункт замість видалення.`), [['Зрозуміло', null, 'b--lime']]);
          confirmDel(f.itemName + ' «' + titleOf() + '»', () => { arr.splice(i, 1); draw(); changed(); });
        } }, ico('del'))
      ];
      return h('div', { class: 'it' + (closed ? ' is-closed' : '') },
        h('div', { class: 'it__h', onclick: e => { S.open[id] = closed; draw(); if (closed) focusSec(sec)(); } }, h('span', { class: 'it__n' }, i + 1), tEl, ...btns, h('span', { class: 'ib' }, ico('open'))),
        body);
    });
    wrap.replaceChildren(h('div', { class: 'f__l' }, h('span', null, f.label), h('span', { class: 'f__c' }, f.fixed ? '' : `${arr.length} з ${f.max}`)),
      h('div', { class: 'ls' }, items),
      f.fixed ? null : h('div', { class: 'ls__add' },
        h('button', { class: 'b b--ghost b--sm', disabled: arr.length >= f.max, onclick: () => { arr.push(arr.length ? clone(arr[arr.length - 1]) : Object.fromEntries(f.fields.map(x => [x.k, x.type === 'list' ? [] : x.type === 'toggle' ? true : ''])));  S.open[key + '.' + (arr.length - 1)] = true; draw(); changed(); } }, '+ Додати ' + f.itemName),
        h('span', { class: 'ls__note' }, arr.length >= f.max ? `Більше ${f.max} не вміщується в дизайн.` : 'Новий пункт створюється копією останнього. Видалені пункти зникнуть із сайту після «Опублікувати».')));
  };
  draw();
  return wrap;
}

/* ================= міста ================= */
const SAMPLE = { id: '_sample', name: 'Стрий', loc: 'у Стрию', oblast: 'lvivska-oblast', slug: 'stryi', show: true, district: 'Стрийський район' };
function cities(ed) {
  if (S.cityEdit) return cityForm(ed);
  const all = S.doc.cities;
  const q = S.cityQ.trim().toLowerCase();
  const list = all.filter(c => (!q || c.name.toLowerCase().includes(q)) && (!S.cityObl || c.oblast === S.cityObl));
  const per = 50, pages = Math.max(1, Math.ceil(list.length / per));
  S.cityPage = Math.min(S.cityPage, pages - 1);
  const slice = list.slice(S.cityPage * per, S.cityPage * per + per);
  const gone = S.pub.cities.filter(c => c.show && !all.some(x => x.id === c.id));
  const visible = all.filter(c => c.show).length;
  const tbl = slice.length ? h('table', { class: 'tb' },
    h('thead', null, h('tr', null, h('th', null, 'Назва'), h('th', { class: 'hide-m' }, 'Область'), h('th', null, 'На сайті'), h('th'))),
    h('tbody', null, slice.map(c => h('tr', null,
      h('td', null, h('b', null, c.name), c.featured ? h('span', { class: 'tag tag--lime', style: 'margin-left:6px' }, 'на головній') : null, h('div', { class: 'f__h', style: 'margin:2px 0 0' }, c.loc)),
      h('td', { class: 'hide-m' }, oblastBySlug(c.oblast)?.name || ''),
      h('td', null, toggle(c.show, v => { c.show = v; changed(); })),
      h('td', { class: 'act' },
        h('button', { class: 'b b--ghost b--sm', onclick: () => { S.cityEdit = c.id; S.pvRoute = 'city:' + c.id; editor(); pvPages(); paint(true); } }, 'Редагувати'),
        h('button', { class: 'ib', title: 'Дублювати', onclick: () => { const n = { ...clone(c), id: newId(), name: c.name + ' (копія)', slug: c.slug + '-kopiia', show: false }; all.splice(all.indexOf(c) + 1, 0, n); cities(ed); changed(); } }, ico('copy')),
        h('button', { class: 'ib', title: 'Видалити', onclick: () => confirmDel(`місто «${c.name}»`, () => { all.splice(all.indexOf(c), 1); cities(ed); changed(); }) }, ico('del'))))))) : h('div', { class: 'empty' }, all.length ? 'Нічого не знайдено' : 'Міст поки немає. Додайте перше місто або список.');
  ed.replaceChildren(
    h('div', { class: 'ed__h' }, h('h2', null, 'Міста'), h('div', { class: 'row', style: 'flex:none' },
      h('button', { class: 'b b--ghost b--sm', onclick: bulkAdd }, 'Додати списком'),
      h('button', { class: 'b b--lime b--sm', onclick: () => { const c = cleanCity({ name: '', oblast: S.cityObl || 'lvivska-oblast', show: false }); c.name = ''; all.unshift(c); S.cityEdit = c.id; S.pvRoute = 'city:' + c.id; editor(); changed(); pvPages(); } }, '+ Місто'))),
    h('p', { class: 'ed__note' }, `Усього ${all.length}, на сайті ${visible}. Кожне місто — окрема сторінка за шаблоном «Шаблон сторінок міст». Нове місто приховане, доки ви не ввімкнете «На сайті» й не натиснете «Опублікувати».`),
    gone.length ? h('div', { class: 'box', style: 'background:#fff6d6' }, h('b', null, 'Видалені, але ще є на сайті до публікації: '), gone.map(c => h('button', { class: 'b b--ghost b--sm', style: 'margin:6px 6px 0 0', onclick: () => { all.push(clone(c)); cities(ed); changed(); } }, 'Відновити «' + c.name + '»'))) : null,
    h('div', { class: 'box' },
      h('div', { class: 'tools' },
        h('input', { class: 'in', placeholder: 'Пошук за назвою', value: S.cityQ, oninput: e => { S.cityQ = e.target.value; S.cityPage = 0; const pos = e.target.selectionStart; cities(ed); const i = ed.querySelector('.tools .in'); i.focus(); i.setSelectionRange(pos, pos); } }),
        h('select', { class: 'in', style: 'flex:none;width:auto', onchange: e => { S.cityObl = e.target.value; S.cityPage = 0; cities(ed); } }, h('option', { value: '' }, 'Усі області'), OBLASTS.map(o => h('option', { value: o.slug, selected: S.cityObl === o.slug }, o.name)))),
      tbl,
      pages > 1 ? h('div', { class: 'pg' }, h('button', { class: 'b b--ghost b--sm', disabled: S.cityPage === 0, onclick: () => { S.cityPage--; cities(ed); } }, '←'), `${S.cityPage + 1} з ${pages}`, h('button', { class: 'b b--ghost b--sm', disabled: S.cityPage >= pages - 1, onclick: () => { S.cityPage++; cities(ed); } }, '→')) : null));
}
function cityForm(ed) {
  const c = S.doc.cities.find(x => x.id === S.cityEdit);
  if (!c) { S.cityEdit = null; return cities(ed); }
  const sec = { id: 'city', anchor: '#home' };
  const defs = CITY_FIELDS.map(f => ({ ...f }));
  const box = h('div', { class: 'box' });
  const draw = () => box.replaceChildren(...defs.map(f => {
    const el = field(f, c, sec, {});
    if (f.k === 'name') el.addEventListener('input', e => {
      const autoLoc = !c._locTouched, autoSlug = !c._slugTouched;
      if (autoLoc) c.loc = guessLoc(e.target.value);
      if (autoSlug) c.slug = slugify(e.target.value);
      const l = box.querySelector('[data-k=loc]'), s = box.querySelector('[data-k=slug]');
      if (autoLoc && l) l.value = c.loc; if (autoSlug && s) s.value = c.slug;
      changed({ noSide: true });
    });
    if (f.k === 'loc' || f.k === 'slug') { const i = el.querySelector('.in'); i.dataset.k = f.k; i.addEventListener('input', () => { c['_' + f.k + 'Touched'] = true; }); }
    if (f.k === 'slug') el.append(h('div', { class: 'f__h' }, 'Сторінка: ' + location.origin + cityPath(c)));
    return el;
  }));
  draw();
  ed.replaceChildren(
    h('div', { class: 'ed__h' }, h('h2', null, c.name || 'Нове місто'), h('button', { class: 'b b--ghost b--sm', onclick: () => { S.cityEdit = null; delete c._locTouched; delete c._slugTouched; editor(); side(); } }, '← До списку')),
    h('p', { class: 'ed__note' }, 'Відмінок і адресу підказую сам, але відмінок варто перевірити: українські назви відмінюються по-різному.'),
    box);
}
function bulkAdd() {
  const ta = h('textarea', { class: 'in', rows: 10, placeholder: 'Стрий\nДрогобич; у Дрогобичі; Дрогобицький район\nЗолочів; у Золочеві' });
  const obl = h('select', { class: 'in' }, OBLASTS.map(o => h('option', { value: o.slug, selected: o.slug === (S.cityObl || 'lvivska-oblast') }, o.name)));
  const showChk = h('input', { type: 'checkbox' });
  modal('Додати міста списком', h('div', null,
    h('p', null, 'Кожне місто з нового рядка. Через крапку з комою можна додати, як воно пишеться з «у/в», і район. Якщо відмінок не вказано, я підкажу його сам.'),
    h('label', { class: 'f', style: 'margin-top:14px' }, h('div', { class: 'f__l' }, 'Область'), obl),
    h('label', { class: 'f' }, h('div', { class: 'f__l' }, 'Список'), ta),
    h('label', { class: 'row', style: 'gap:8px;justify-content:flex-start' }, showChk, h('span', null, 'Одразу показувати на сайті (після «Опублікувати»)'))),
  [['Скасувати'], ['Додати', () => {
    const lines = ta.value.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 2000);
    if (!lines.length) return false;
    const added = lines.map(l => { const [name, loc, district] = l.split(/\s*;\s*/); return cleanCity({ name, loc: loc || guessLoc(name), district: district || '', oblast: obl.value, show: showChk.checked }); });
    S.doc.cities.push(...added);
    S.doc = clean(S.doc);
    toast(`Додано ${added.length}. Перевірте відмінки в списку.`);
    editor(); changed();
  }, 'b--lime']]);
}

/* ================= медіатека ================= */
async function mediaView(ed, pick) {
  const grid = h('div', { class: 'media' }, h('div', { class: 'empty' }, 'Завантаження…'));
  const target = pick ? null : ed;
  const body = h('div', null, h('p', { class: 'ed__note' }, pick ? 'Оберіть фото. Воно обріжеться під формат цього блоку.' : 'Усі завантажені фото. Фото, що стоїть на сайті, краще не видаляти: спершу замініть його в блоці.'), grid);
  if (target) target.replaceChildren(h('div', { class: 'ed__h' }, h('h2', null, 'Медіатека')), h('div', { class: 'box' }, body));
  try {
    const { items } = await api('media');
    const used = JSON.stringify(S.doc) + JSON.stringify(S.pub);
    grid.replaceChildren(...(items.length ? items.map(it => h('figure', { onclick: () => pick && pick(it.url) },
      h('img', { src: it.url, alt: '', loading: 'lazy' }),
      h('figcaption', null, h('span', null, kb(it.size) + (used.includes(it.url) ? ' · на сайті' : '')),
        pick ? null : h('button', { onclick: e => { e.stopPropagation(); if (used.includes(it.url)) return modal('Фото використовується', h('p', null, 'Це фото стоїть у блоці сайту або в чернетці. Спершу замініть його там.'), [['Зрозуміло', null, 'b--lime']]); confirmDel('це фото', async () => { await api('media', { method: 'DELETE', body: { url: it.url } }); mediaView(ed); }); } }, 'Видалити'))))
      : [h('div', { class: 'empty' }, 'Тут з’являться фото, які ви завантажите в блоках.')]));
  } catch (e) { grid.replaceChildren(h('div', { class: 'empty' }, e.message)); }
  return body;
}
async function pickMedia(fn) {
  let m;
  const body = await mediaView(null, url => { m.remove(); fn(url); });
  m = modal('Медіатека', body, [['Закрити']], true);
}

/* ================= історія ================= */
function historyView(ed) {
  ed.replaceChildren(h('div', { class: 'ed__h' }, h('h2', null, 'Історія публікацій')),
    h('p', { class: 'ed__note' }, 'Останні 50 публікацій. Будь-яку можна переглянути праворуч і повернути на сайт одним натиском.'),
    h('div', { class: 'box' }, S.hist.length ? h('table', { class: 'tb' }, h('tbody', null, S.hist.map((e, i) => h('tr', null,
      h('td', null, h('b', null, when(e.at)), i === 0 ? h('span', { class: 'tag tag--on', style: 'margin-left:6px' }, 'зараз на сайті') : null, h('div', { class: 'f__h', style: 'margin:2px 0 0' }, e.note, e.by ? ' · ' + e.by : '')),
      h('td', { class: 'act' },
        h('button', { class: 'b b--ghost b--sm', onclick: async () => { const v = await api('version', { query: '?id=' + e.id }); S.pvVersion = { doc: clean(v.doc), at: e.at }; paint(true); S.showPv = true; $('.app').classList.add('show-pv'); } }, 'Переглянути'),
        i === 0 ? null : h('button', { class: 'b b--ghost b--sm', onclick: () => rollback(e.id) }, 'Повернути')))))) : h('div', { class: 'empty' }, 'Публікацій ще не було.')));
}
async function rollback(id) {
  if (dirty()) { const ok = await new Promise(r => modal('Є неопубліковані зміни', h('p', null, 'Повернення версії замінить і чернетку. Ваші неопубліковані зміни зникнуть.'), [['Ні', () => r(false)], ['Продовжити', () => r(true), 'b--dark']])); if (!ok) return; }
  const prevId = S.hist[0]?.id;
  try {
    const r = await api('rollback', { method: 'POST', body: { id } });
    S.pub = r.published.doc; S.pubAt = r.published.at; S.hist = r.history; S.doc = clone(S.pub); S.pvVersion = null; lastSent = JSON.stringify(S.doc);
    side(); editor(); status(); paint(true);
    toast('Версію повернуто на сайт', { undo: prevId ? () => rollback(prevId) : null });
  } catch (e) { toast(e.message, { err: true }); }
}

/* ================= адміністратори ================= */
async function adminsView(ed) {
  const box = h('div', { class: 'box' }, h('div', { class: 'empty' }, 'Завантаження…'));
  ed.replaceChildren(h('div', { class: 'ed__h' }, h('h2', null, 'Адміністратори')),
    h('p', { class: 'ed__note' }, 'Хто може входити в адмінку через Google. Власників видалити не можна.'), box);
  const draw = d => {
    const inp = h('input', { class: 'in', type: 'email', placeholder: 'пошта@gmail.com' });
    box.replaceChildren(
      h('table', { class: 'tb' }, h('tbody', null,
        d.owners.map(e => h('tr', null, h('td', null, e), h('td', { class: 'act' }, h('span', { class: 'tag tag--lime' }, 'власник')))),
        d.admins.map(a => h('tr', null, h('td', null, a.email, h('div', { class: 'f__h', style: 'margin:2px 0 0' }, 'додав ' + (a.by || '') + ', ' + when(a.at))), h('td', { class: 'act' },
          h('button', { class: 'b b--ghost b--sm b--danger', onclick: () => confirmDel('доступ для ' + a.email, async () => draw(await api('admins', { method: 'DELETE', body: { email: a.email } }))) }, 'Видалити')))))),
      h('form', { class: 'row', style: 'margin-top:16px', onsubmit: async e => { e.preventDefault(); try { draw(await api('admins', { method: 'POST', body: { email: inp.value } })); toast('Додано. Якщо вхід Google у режимі тестування, додайте цю пошту ще й у Test users.'); } catch (x) { toast(x.message, { err: true }); } } },
        inp, h('button', { class: 'b b--lime', style: 'flex:none' }, 'Додати')),
      h('p', { class: 'f__h', style: 'margin-top:12px' }, 'Поки застосунок Google у режимі Testing, нового адміна треба додати ще й у Google Cloud → OAuth consent screen → Test users.'));
  };
  try { draw(await api('admins')); } catch (e) { box.replaceChildren(h('div', { class: 'empty' }, e.message)); }
}

/* ================= живий перегляд ================= */
function pvPages() {
  const sel = $('#pvpage'); if (!sel) return;
  const opts = [['home', 'Головна сторінка']];
  if (S.view === 'equipment' || S.view === 'jobs' || S.view === 'tips') S.doc.equipment.cards.forEach((c, i) => { if (c.slug) opts.push(['eq:' + i, 'Сторінка: ' + (c.title || 'техніка')]); });
  const vis = S.doc.cities;
  if (S.view === 'legal') opts.push(['legal:policy', 'Політика конфіденційності'], ['legal:offer', 'Публічна оферта']);
  if (S.view === 'cityTpl' || S.view === 'cities') {
    if (S.doc.cities.some(c => c.show)) opts.push(['cities-list', 'Сторінка «Міста»']);
    if (vis.length) vis.slice(0, 200).forEach(c => opts.push(['city:' + c.id, 'Місто: ' + (c.name || 'нове')]));
    else opts.push(['city:_sample', 'Приклад сторінки міста (Стрий)']);
  }
  if (!opts.some(o => o[0] === S.pvRoute)) S.pvRoute = S.view === 'cityTpl' || S.view === 'legal' || S.view === 'jobs' || S.view === 'tips' ? opts[1]?.[0] || 'home' : 'home';
  sel.replaceChildren(...opts.map(([v, l]) => h('option', { value: v, selected: v === S.pvRoute }, l)));
}
function routeFor(doc) {
  const r = S.pvRoute || 'home';
  if (r.startsWith('eq:')) { const i = +r.slice(3), c = doc.equipment.cards[i]; if (c && c.slug) return { type: 'equipment', path: '/' + c.slug, card: i }; }
  if (r === 'cities-list') return resolve(doc, '/mista') || { type: 'home', path: '/' };
  if (r === 'legal:policy' || r === 'legal:offer') return resolve(doc, r === 'legal:policy' ? '/polityka-konfidentsiinosti' : '/publichna-oferta');
  if (r.startsWith('city:')) {
    const id = r.slice(5);
    const c = id === '_sample' ? SAMPLE : doc.cities.find(x => x.id === id);
    if (c) { const ob = oblastBySlug(c.oblast) || OBLASTS[0]; return { type: 'city', path: cityPath(c), oblast: ob, city: { ...c, loc: c.loc || c.name, name: c.name || 'Нове місто' } }; }
  }
  return { type: 'home', path: '/' };
}
let paintT, lastHtml = '', scrollAnchor = null;
function paint(now) {
  clearTimeout(paintT);
  paintT = setTimeout(doPaint, now ? 0 : 180);
}
function doPaint() {
  const stage = $('#stage'); if (!stage) return;
  const ban = $('#pvban');
  const doc = S.pvVersion ? S.pvVersion.doc : S.doc;
  ban.replaceChildren(...(S.pvVersion ? [h('div', { class: 'pv__ban' }, `Версія від ${when(S.pvVersion.at)}`, h('button', { class: 'b b--ghost b--sm', onclick: () => { S.pvVersion = null; paint(true); } }, 'Закрити'))] : []));
  const html = render(doc, routeFor(doc), { css: cssText, preview: true, imgOpt: !/^(localhost|127\.)/.test(location.hostname), siteUrl: location.origin });
  if (html === lastHtml) { if (scrollAnchor) { const a = scrollAnchor; scrollAnchor = null; scrollPreview(a); } return; }
  lastHtml = html;
  // кадри не переставляються в DOM: переміщення iframe перезавантажує його і запускало б нескінченне перемикання
  const front = stage.querySelector('iframe:not(.is-back)'), back = stage.querySelector('iframe.is-back');
  const y = front.contentWindow?.scrollY || 0;
  back.onload = () => {
    back.onload = null;
    const d = back.contentDocument;
    d.addEventListener('click', e => { const a = e.target.closest('a'); if (a && !(a.getAttribute('href') || '').startsWith('#')) e.preventDefault(); }, true);
    const go = () => {
      if (scrollAnchor) { const el = d.querySelector(scrollAnchor); if (el) back.contentWindow.scrollTo(0, el.getBoundingClientRect().top + back.contentWindow.scrollY - pvTop(d)); scrollAnchor = null; }
      else back.contentWindow.scrollTo(0, y);
      if (!back.classList.contains('is-back')) return;
      back.classList.remove('is-back'); front.classList.add('is-back'); // наступний рендер піде в прихований кадр
    };
    // чекаємо картинки над місцем прокрутки, щоб висота сторінки була точна
    Promise.race([Promise.all([...d.images].filter(i => !i.complete && i.loading !== 'lazy').map(i => new Promise(r => { i.onload = i.onerror = r; }))), new Promise(r => setTimeout(r, 400))])
      .then(() => requestAnimationFrame(go));
  };
  back.srcdoc = html;
  fit();
}
// місце під шапкою сайту, щоб вона не закривала початок блоку
function pvTop(d) { const hd = d && (d.querySelector('.hbar') || d.querySelector('.header')); return hd && getComputedStyle(hd).position !== 'static' ? hd.offsetHeight + 10 : 10; }
function scrollPreview(anchor) {
  const fr = [...document.querySelectorAll('#stage iframe')].find(f => !f.classList.contains('is-back'));
  const d = fr?.contentDocument, el = d?.querySelector(anchor);
  if (el) fr.contentWindow.scrollTo({ top: el.getBoundingClientRect().top + fr.contentWindow.scrollY - pvTop(d), behavior: 'smooth' });
  else scrollAnchor = anchor;
}
function fit() {
  const stage = $('#stage'); if (!stage) return;
  const W = stage.clientWidth, H = stage.clientHeight;
  stage.querySelectorAll('iframe').forEach(fr => {
    if (S.device === 'phone') {
      const pw = 390, ph = 844, k = Math.min(1, (H - 40) / ph, (W - 40) / pw);
      fr.style.width = pw + 'px'; fr.style.height = ph + 'px';
      fr.style.transform = `translate(${(W - pw * k) / 2}px, ${(H - ph * k) / 2}px) scale(${k})`;
    } else {
      const dw = 1440, k = W / dw;
      fr.style.width = dw + 'px'; fr.style.height = H / k + 'px';
      fr.style.transform = `scale(${k})`;
    }
  });
}

boot();
