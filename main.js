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
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ROPE_X = 279;     // rope centre inside .crane (matches CSS)
  const HOOK_X = 0.554;   // centre of the sheave between the hook plates (fraction of image width)
  const ROPE_LEN = 190;   // rope length as hung in the design
  const HOOK_GRIP = 0.62; // part of the hook that stops next to card 04's centre

  let raf = 0;
  function layout() {
    if (mq.matches) { steps.forEach((s, i) => s.classList.toggle('is-active', i === 0)); pin.style.height = ''; return; }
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
    if (mq.matches) return;
    // card 01 is lit from the start; each next card lights up once the hook reaches it
    const hy = hook.getBoundingClientRect().top + hook.offsetHeight * HOOK_GRIP;
    let best = 0;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top + 40 <= hy) best = i; });
    steps.forEach((s, i) => s.classList.toggle('is-active', i === best));
  }
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(highlight); }, { passive: true });
  window.addEventListener('resize', layout);
  mq.addEventListener('change', layout);
  if (hook.complete) layout(); else hook.addEventListener('load', layout);
  document.fonts && document.fonts.ready.then(layout);


  /* ---------- Hero: +105 counts up on load ---------- */
  const heroCount = document.querySelector('[data-hero-count]');
  if (heroCount && !reduce) {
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
  if (about) {
    const counters = [...about.querySelectorAll('[data-count]')];
    if (!reduce) counters.forEach(el => el.textContent = 0);
    const countUp = el => {
      const to = +el.dataset.count, t0 = performance.now();
      const step = t => { const k = Math.min(1, (t - t0) / 1500); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      about.classList.add('is-in'); io.disconnect();
      if (!reduce) setTimeout(() => counters.forEach(countUp), 250);
    }), { threshold: 0.25 });
    io.observe(about);
  }

  /* ---------- Lead form: simple validation + thank-you (no backend yet) ---------- */
  const lf = document.getElementById('lead-form');
  if (lf) lf.addEventListener('submit', ev => {
    ev.preventDefault();
    const name = lf.elements.name, phone = lf.elements.phone;
    const okName = name.value.trim().length > 1, okPhone = phone.value.replace(/\D/g, '').length >= 10;
    name.classList.toggle('is-err', !okName); phone.classList.toggle('is-err', !okPhone);
    if (!okName || !okPhone) return;
    lf.querySelector('.ff__ok').hidden = false; lf.reset();
  });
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
})();
