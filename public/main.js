(() => {
  'use strict';
  const SVGNS = 'http://www.w3.org/2000/svg';

  /* ---------- Chamfered outline frames ---------- */
  // btn: cut top-left + bottom-right corners
  // tab: left part raised by `s` px (card / step shape from the design)
  function shapePath(el, w, h) {
    const t = el.dataset.frame;
    const o = 0.5; // half-pixel so 1px strokes are crisp
    if (t === 'btn') {
      const c = +(el.dataset.cut || 12);
      return `M${c+o} ${o}H${w-o}V${h-c-o}L${w-c-o} ${h-o}H${o}V${c+o}Z`;
    }
    const s = +(el.dataset.s || 21);
    const d = +(el.dataset.d || 42);
    const a = Math.round(w * +(el.dataset.a || 0.384));
    const b = Math.round(w * +(el.dataset.b || 0.6));
    return `M${o} ${o}H${a}L${a+d} ${s+o}H${w-o}V${h-o}H${b+d}L${b} ${h-s-o}H${o}Z`;
  }
  function draw(el) {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    let svg = el.querySelector(':scope > svg.frame');
    if (!svg) {
      svg = document.createElementNS(SVGNS, 'svg');
      svg.setAttribute('class', 'frame');
      svg.setAttribute('aria-hidden', 'true');
      svg.appendChild(document.createElementNS(SVGNS, 'path'));
      el.prepend(svg);
    }
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.firstChild.setAttribute('d', shapePath(el, w, h));
  }
  const frames = [...document.querySelectorAll('[data-frame]')];
  const ro = new ResizeObserver(entries => entries.forEach(e => draw(e.target)));
  frames.forEach(el => { draw(el); ro.observe(el); });

  /* ---------- Mobile menu ---------- */
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', open);
  });
  nav.addEventListener('click', e => {
    if (e.target.closest('a')) { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', false); }
  });
  /* шапка закріплена: фон (колір сайту) з'являється, коли сторінку прокрутили */
  // після оновлення сторінка відкривається з початку (браузер не відновлює прокрутку під закріпленою шапкою)
  if ('scrollRestoration' in history && !location.hash) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
  const hbar = document.getElementById('hbar');
  if (hbar) { const st = () => hbar.classList.toggle('is-stuck', scrollY > 4); st(); addEventListener('scroll', st, { passive: true }); }

  /* ---------- Crane hook ----------
     The pin (rope + hook, hung exactly as drawn) is position:sticky: once it reaches
     the top of the screen it simply stays there and rides down with the scroll, with
     the rope at a fixed length. Pure CSS, so it is as smooth as the page itself.
     The script only sizes the pin so it lets go when the hook is next to card 04,
     and highlights the card the hook is passing. */
  const crane = document.querySelector('.crane');
  const pin = document.querySelector('.crane__pin');
  const rope = document.querySelector('.crane__rope');
  const hook = document.querySelector('.crane__hook');
  const steps = [...document.querySelectorAll('.step')];
  const mq = window.matchMedia('(max-width: 900px)');
  // в адмінці (живий перегляд) числа не рахуються наново при кожній правці
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-preview');

  const ROPE_X = 279;     // rope centre inside .crane (matches CSS)
  const HOOK_X = 0.554;   // centre of the sheave between the hook plates (fraction of image width)
  const ROPE_LEN = 190;   // rope length as hung in the design
  const HOOK_GRIP = 0.62; // part of the hook that stops next to card 04's centre

  let raf = 0;
  function layout() {
    if (mq.matches) { pin.style.height = ''; highlight(); return; }
    hook.style.left = (ROPE_X - hook.offsetWidth * HOOK_X) + 'px';
    rope.style.transform = `scaleY(${(ROPE_LEN + 8) / 100})`;
    hook.style.transform = `translate3d(0, ${ROPE_LEN}px, 0)`;
    pin.style.height = '';
    const S = window.scrollY, hh = hook.offsetHeight;
    const cr = crane.getBoundingClientRect();
    const craneBottom = cr.bottom + S;
    const last = steps[steps.length - 1].getBoundingClientRect();
    const pinTopAtEnd = last.top + S + last.height / 2 - hh * HOOK_GRIP - ROPE_LEN;
    pin.style.height = Math.max(ROPE_LEN + hh, craneBottom - pinTopAtEnd) + 'px';
    highlight();
  }
  function highlight() {
    raf = 0;
    if (mq.matches) {
      // mobile: no hook, the card that has crossed 60% of the screen is lit
      const line = innerHeight * 0.6;
      let cur = -1;
      steps.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) cur = i; });
      steps.forEach((s, i) => s.classList.toggle('is-active', i === cur));
      return;
    }
    // card 01 is lit from the start; each next card lights up once the hook reaches it
    const hy = hook.getBoundingClientRect().top + hook.offsetHeight * HOOK_GRIP;
    let best = 0;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top + 40 <= hy) best = i; });
    steps.forEach((s, i) => s.classList.toggle('is-active', i === best));
  }
  if (crane && hook && pin && rope && steps.length) { // на сторінках техніки блоку з краном немає
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(highlight); }, { passive: true });
    window.addEventListener('resize', layout);
    mq.addEventListener('change', layout);
    if (hook.complete) layout(); else hook.addEventListener('load', layout);
    document.fonts && document.fonts.ready.then(layout);
  }



  /* ---------- Hero: +105 counts up on load ---------- */
  const heroCount = document.querySelector('[data-hero-count]');
  // лічильник анімується лише одразу після появи сторінки; на повільному інтернеті число просто стоїть (без стрибка 105 → 0)
  if (heroCount && !reduce && performance.now() < 1200) {
    const to = +heroCount.dataset.heroCount, t0 = performance.now() + 300;
    heroCount.textContent = 0;
    const step = t => {
      const k = Math.max(0, Math.min(1, (t - t0) / 1600));
      heroCount.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- About: reveal + counters when the block scrolls into view ---------- */
  const about = document.querySelector('.about-b');
  // блок ховається для анімації лише тоді, коли він ще нижче екрана; без JS або без IntersectionObserver усе видно одразу
  const aboutBelow = about && 'IntersectionObserver' in window && about.getBoundingClientRect().top > innerHeight;
  if (about && !aboutBelow) about.classList.add('is-in');
  if (aboutBelow) {
    about.classList.add('rv');
    const counters = reduce ? [] : [...about.querySelectorAll('[data-count]')];
    counters.forEach(el => el.textContent = 0);
    const countUp = el => {
      const to = +el.dataset.count, t0 = performance.now();
      const step = t => { const k = Math.min(1, (t - t0) / 1500); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      about.classList.add('is-in'); io.disconnect();
      if (!reduce) setTimeout(() => counters.forEach(countUp), 250);
    }), { threshold: 0, rootMargin: '0px 0px -15% 0px' });
    io.observe(about);
  }

  /* ---------- «Для яких робіт?»: лінії малюнків малюються, коли блок з'являється ---------- */
  const jb = document.querySelector('.jb');
  if (jb && !reduce && 'IntersectionObserver' in window && jb.getBoundingClientRect().top > innerHeight) {
    jb.classList.add('rv');
    // кожна колонка малюється, коли сама з'являється (на телефоні — по черзі під час прокрутки)
    let batch = 0;
    const jio = new IntersectionObserver(es => {
      es.filter(e => e.isIntersecting).forEach(e => { e.target.style.setProperty('--d', (batch++ * 0.15) + 's'); e.target.classList.add('is-in'); jio.unobserve(e.target); });
      batch = 0;
    }, { rootMargin: '0px 0px -15% 0px' });
    jb.querySelectorAll('.jb__i').forEach(el => jio.observe(el));
  }

  /* ---------- «Що врахувати?»: акордеон, відкритий завжди один пункт ---------- */
  document.querySelectorAll('.tp__l').forEach(list => list.addEventListener('click', e => {
    const h = e.target.closest('.tp__h'); if (!h) return;
    const it = h.parentElement, open = !it.classList.contains('is-open');
    list.querySelectorAll('.tp__i').forEach(x => { const on = open && x === it; x.classList.toggle('is-open', on); x.querySelector('.tp__h').setAttribute('aria-expanded', on); });
  }));

  /* ---------- Lead form: validation → /api/lead (сервер шле заявку в Telegram) ---------- */
  const lf = document.getElementById('lead-form');
  const lfT0 = Date.now();
  if (lf) lf.addEventListener('submit', async ev => {
    ev.preventDefault();
    const name = lf.elements.name, phone = lf.elements.phone, go = lf.querySelector('.ff__go');
    const ok = lf.querySelector('.ff__ok'), err = lf.querySelector('.ff__err');
    const okName = name.value.trim().length > 1, okPhone = phone.value.replace(/\D/g, '').length === 12;
    name.classList.toggle('is-err', !okName); phone.classList.toggle('is-err', !okPhone);
    if (!okName || !okPhone || go.disabled) return;
    if (ok) ok.hidden = true; if (err) err.hidden = true; go.disabled = true;
    try {
      const r = await fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.value, phone: phone.value, website: lf.elements.website ? lf.elements.website.value : '', page: location.href, t: Date.now() - lfT0 }) });
      if (!r.ok) throw new Error(r.status);
      lf.reset(); location.href = '/dyakuyemo'; return; // сторінка подяки
    } catch { if (err) err.hidden = false; }
    go.disabled = false;
  });
  /* ---------- Phone mask: Ukrainian numbers only, +380 (XX) XXX-XX-XX ----------
     Any pasted or autofilled form lands correctly: 0671234567, 380671234567,
     +38 (067) 123 45 67, 8 067 123-45-67, 67 123 45 67 … */
  const tel = lf && lf.elements.phone;
  if (tel) {
    const PREFIX = '+380 (';
    // national 9 digits (operator code + number) from any string
    const national = (raw, hasPrefix) => {
      let d = raw.replace(/\D/g, '');
      if (hasPrefix) d = d.slice(3);                 // the field's own +380
      else if (d.startsWith('380')) d = d.slice(3);  // 380 67…
      else if (d.startsWith('80') && d.length >= 11) d = d.slice(2); // 8 067…
      if (d.length > 9 && d.startsWith('380')) d = d.slice(3);
      d = d.replace(/^0+/, '');                      // 067… → 67… (no UA code starts with 0)
      return d.slice(0, 9);
    };
    const format = d => {
      let v = PREFIX + d.slice(0, 2);
      if (d.length > 2) v += ') ' + d.slice(2, 5);
      if (d.length > 5) v += '-' + d.slice(5, 7);
      if (d.length > 7) v += '-' + d.slice(7, 9);
      return v;
    };
    // caret goes after the same count of digits it was after before formatting
    const caretAt = (v, n) => { let c = 0; for (let i = 0; i < v.length; i++) { if (/\d/.test(v[i]) && ++c === n) { let j = i + 1; while (j < v.length && !/\d/.test(v[j])) j++; return j; } } return v.length; };
    const apply = (d, digitsBefore) => {
      const v = format(d);
      tel.value = v;
      if (document.activeElement === tel) { const pos = digitsBefore == null ? v.length : Math.max(PREFIX.length, caretAt(v, digitsBefore)); tel.setSelectionRange(pos, pos); }
    };
    tel.addEventListener('focus', () => { if (!tel.value) { tel.value = PREFIX; requestAnimationFrame(() => tel.setSelectionRange(PREFIX.length, PREFIX.length)); } });
    tel.addEventListener('blur', () => { if (national(tel.value, tel.value.startsWith('+380')) === '') tel.value = ''; });
    tel.addEventListener('paste', e => {
      const text = (e.clipboardData || window.clipboardData).getData('text');
      if (!text || !/\d/.test(text)) return;
      e.preventDefault();
      const start = tel.selectionStart, end = tel.selectionEnd, cur = tel.value;
      const cleanAll = start <= PREFIX.length && end >= cur.length;
      // a whole number pasted (or pasted over everything) replaces the field
      const pasted = national(text, false);
      if (cleanAll || text.replace(/\D/g, '').length >= 9) { apply(pasted); tel.classList.remove('is-err'); return; }
      const before = national(cur.slice(0, start), true), after = national(cur.slice(end), false);
      const d = (before + text.replace(/\D/g, '') + cur.slice(end).replace(/\D/g, '')).slice(0, 9);
      apply(d, before.length + 3 + text.replace(/\D/g, '').length);
    });
    tel.addEventListener('input', e => {
      const raw = tel.value, hasPrefix = raw.startsWith('+380');
      let d = national(raw, hasPrefix);
      let before = hasPrefix ? raw.slice(0, tel.selectionStart).replace(/\D/g, '').length : null;
      // backspace over a bracket/dash: remove the digit in front of it
      if (e.inputType === 'deleteContentBackward' && tel._last && national(tel._last, true) === d && d.length) {
        const k = Math.max(0, (before || 3) - 3);
        if (k > 0) { d = d.slice(0, k - 1) + d.slice(k); before = before - 1; }
      }
      if (!d && e.inputType && e.inputType.startsWith('delete')) { tel.value = PREFIX; tel._last = tel.value; return; }
      apply(d, before);
      tel._last = tel.value;
      tel.classList.remove('is-err');
    });
  }

  /* ---------- Footer: contacts row spans exactly the nav («Головна» … «Контакти») ---------- */
  const ffNav = document.querySelector('.ff__nav'), ff = document.querySelector('.ff');
  const alignRow = () => { if (!ffNav || !ff) return;
    const a = ffNav.firstElementChild.getBoundingClientRect(), b = ffNav.lastElementChild.getBoundingClientRect();
    ff.style.setProperty('--navw', (Math.abs(b.top - a.top) < 2 ? b.right - a.left : ffNav.getBoundingClientRect().width) + 'px'); };
  const ffPh = document.querySelector('.ff__phone'), ffName = document.querySelector('#lead-form input');
  const fitPhone = () => { if (!ffPh || !ffName) return; ffPh.style.fontSize = '';
    if (innerWidth <= 1000) return;
    const fs = parseFloat(getComputedStyle(ffPh).fontSize), r = ffPh.getBoundingClientRect(), t = ffName.getBoundingClientRect().right - r.left;
    if (r.width > 0) ffPh.style.fontSize = (fs * t / r.width).toFixed(2) + 'px'; };
  const alignAll = () => { fitPhone(); };
  alignAll(); window.addEventListener('resize', alignAll); document.fonts && document.fonts.ready.then(alignAll);

  /* ---------- Головні фото інших сторінок наперед (переходи без затримки) ---------- */
  (() => {
    const box = document.querySelector('.hero__photo[data-pf]');
    if (!box) return;
    const c = navigator.connection;
    if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return;
    const list = (matchMedia('(max-width:640px)').matches && box.dataset.pfM) || box.dataset.pf;
    const run = () => list.split('|').forEach((set, i) => setTimeout(() => {
      const im = new Image();
      im.decoding = 'async';
      im.sizes = box.dataset.pfSizes;
      im.srcset = set;
    }, i * 150));
    const idle = window.requestIdleCallback || (f => setTimeout(f, 800));
    if (document.readyState === 'complete') idle(run); else window.addEventListener('load', () => idle(run), { once: true });
  })();
})();
document.addEventListener('touchstart', () => {}, { passive: true });
